import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { pool } from './services/db.js';
import { sendWhatsAppText, sendWhatsAppJobSummary } from './services/whatsapp.js';
import { fetchJobsFromSheet, filterJobsByPreference, dedupeJobs } from './services/jobsSheet.js';
import { shortenJobUrl } from './services/urlUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath, override: true });

// Free trial limits.
// FREE_FIRST_DAY_JOBS: how many jobs to send on the first free WhatsApp day.
// FREE_DAILY_JOBS_PER_USER: per-day cap from the second day onwards.
// FREE_MAX_DAYS: how many distinct days (with free WhatsApp alerts) are allowed.
// FREE_MAX_TOTAL_JOBS: safety cap on total free WhatsApp jobs; if not set,
// it is derived from FIRST_DAY + (MAX_DAYS - 1) * DAILY.
const FREE_FIRST_DAY_JOBS = Number(process.env.FREE_FIRST_DAY_JOBS || 8);
const FREE_DAILY_JOBS_PER_USER = Number(process.env.FREE_DAILY_JOBS_PER_USER || 10);
const MAX_FREE_DAYS = Number(process.env.FREE_MAX_DAYS || 10);
const MAX_TOTAL_FREE_JOBS = Number(
  process.env.FREE_MAX_TOTAL_JOBS ||
  (FREE_FIRST_DAY_JOBS + Math.max(0, MAX_FREE_DAILY_DAYS_HELPER(MAX_FREE_DAYS)) * FREE_DAILY_JOBS_PER_USER)
);

// Helper to avoid negative multipliers if MAX_FREE_DAYS is misconfigured.
function MAX_FREE_DAILY_DAYS_HELPER(maxDays) {
  if (!Number.isFinite(maxDays) || maxDays <= 1) return 0;
  return maxDays - 1;
}
const FORCE_FREE_DAILY_RUN = process.env.FORCE_FREE_DAILY_RUN === 'true';

export async function runFreeDailyJobs() {
  console.log('Starting daily free WhatsApp job run...');

  try {
    // Fetch all free jobs from sheet once per run (Free tab)
    const allJobs = await fetchJobsFromSheet({ mode: 'free' });

    const { rows: profiles } = await pool.query(
      `SELECT u.id AS user_id,
              u.status AS user_status,
              u.first_name AS user_first_name,
              p.whatsapp_no,
              p.current_location,
              p.preferred_location,
              p.designation,
              p.package_type,
              p.automation_paused
       FROM users u
       JOIN profiles p ON p.user_id = u.id
       WHERE u.status = 'active'
         AND p.package_type = 'free'
         AND p.whatsapp_no IS NOT NULL`
    );

    console.log(`Found ${profiles.length} active free users with WhatsApp numbers.`);

    const summary = {
      totalUsers: profiles.length,
      processed: 0,
      withJobs: 0,
      noJobs: 0,
      errors: 0,
      skippedToday: 0,
      limitReached: 0,
      details: [],
    };

    for (const profile of profiles) {
      const userId = profile.user_id;

      try {
        if (profile.automation_paused) {
          console.log(`User ${userId}: skipping (automation paused).`);
          summary.details.push({ userId, status: 'automation-paused' });
          continue;
        }

        // Skip if user has already received free WhatsApp jobs today
        const todayRes = await pool.query(
          `SELECT COUNT(*) AS count
           FROM applications
           WHERE user_id = $1
             AND mode = 'free'
             AND channel = 'whatsapp'
             AND sent_at::date = CURRENT_DATE`,
          [userId]
        );

        const todayCount = Number(todayRes.rows[0]?.count || 0);
        if (todayCount > 0 && !FORCE_FREE_DAILY_RUN) {
          console.log(`User ${userId}: skipping (already sent free WhatsApp jobs today).`);
          summary.skippedToday += 1;
          summary.details.push({ userId, status: 'skipped-today' });
          continue;
        }

        // Enforce max free days (distinct days with free WhatsApp applications
        // strictly before today). This way, the "first" day logic is based on
        // completed days, and today can still be treated as day 1 even if
        // instant jobs were already sent earlier today.
        const daysRes = await pool.query(
          `SELECT COUNT(DISTINCT sent_at::date) AS days
           FROM applications
           WHERE user_id = $1
             AND mode = 'free'
             AND channel = 'whatsapp'
             AND sent_at::date < CURRENT_DATE`,
          [userId]
        );

        const usedDays = Number(daysRes.rows[0]?.days || 0);
        if (usedDays >= MAX_FREE_DAYS) {
          console.log(`User ${userId}: skipping (free WhatsApp days limit reached: ${usedDays}/${MAX_FREE_DAYS}).`);
          summary.limitReached += 1;
          summary.details.push({ userId, status: 'limit-reached', usedDays });
          continue;
        }

        // Per-day job limit: first free day gets FREE_FIRST_DAY_JOBS,
        // subsequent free days get FREE_DAILY_JOBS_PER_USER.
        const isFirstFreeDay = usedDays === 0;
        const maxJobsToday = isFirstFreeDay ? FREE_FIRST_DAY_JOBS : FREE_DAILY_JOBS_PER_USER;

        // Enforce overall 100-job cap for free trial (or configured max)
        const totalRes = await pool.query(
          `SELECT COUNT(*) AS count
           FROM applications
           WHERE user_id = $1
             AND mode = 'free'
             AND channel = 'whatsapp'`,
          [userId]
        );

        const totalFreeJobs = Number(totalRes.rows[0]?.count || 0);
        if (totalFreeJobs >= MAX_TOTAL_FREE_JOBS) {
          console.log(
            `User ${userId}: skipping (free WhatsApp total jobs limit reached: ${totalFreeJobs}/${MAX_TOTAL_FREE_JOBS}).`
          );
          summary.limitReached += 1;
          summary.details.push({ userId, status: 'limit-reached-total', totalFreeJobs });
          continue;
        }

        const title = profile.designation || '';
        const location = profile.preferred_location || profile.current_location || '';

        if (!title) {
          console.log(`User ${userId}: skipping (no designation in profile).`);
          summary.details.push({ userId, status: 'skipped', reason: 'missing designation' });
          continue;
        }

        const country = (process.env.ADZUNA_COUNTRY || 'ae').toLowerCase();

        let jobs = filterJobsByPreference(allJobs, {
          title,
          location,
          country,
          limit: maxJobsToday,
        });

        // Remove duplicates, just in case the sheet has repeated rows
        jobs = dedupeJobs(jobs);

        const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');

        if (!jobs.length) {
          console.log(`User ${userId}: no jobs found for ${title} / ${location}. Sending no-jobs WhatsApp update.`);

          const noJobsText = `ApplyDailyJobs.com update\n\n` +
            `Today we could not find any matching jobs for your profile ("${title}" - ${location || 'Any location'}).\n` +
            `As soon as we have suitable roles, we will inform you here on WhatsApp.`;

          await sendWhatsAppText({
            to: cleanedNumber,
            body: noJobsText,
          });

          summary.noJobs += 1;
          summary.details.push({ userId, status: 'no-jobs-notified' });
          continue;
        }

        const jobsToSend = jobs.slice(0, maxJobsToday);
        summary.withJobs += 1;

        const preferredLocation = (location || '').toString().toLowerCase();
        const hasLocationMismatch =
          !!preferredLocation &&
          jobsToSend.some((job) => {
            const jobLoc = (job.location || '').toString().toLowerCase();
            return !jobLoc || !jobLoc.includes(preferredLocation);
          });

        let text = 'Your daily job matches from ApplyDailyJobs.com\n\n';
        jobsToSend.forEach((job, index) => {
          text += `${index + 1}) ${job.title}\n`;
          if (job.companyName) text += `   Company: ${job.companyName}\n`;
          if (job.location) text += `   Location: ${job.location}\n`;
          if (job.jobUrl) {
            const cleanUrl = shortenJobUrl(job.jobUrl);
            text += `   Apply: ${cleanUrl}\n`;
          }
          text += '\n';
        });

        if (hasLocationMismatch && location) {
          text += `Note: You chose "${location}" as preferred location. Some of these matching roles are in other locations where you can also apply if you want.\n\n`;
        }

        const jobsList = jobsToSend
          .map((job, index) => {
            const lines = [];
            lines.push(`${index + 1}) ${job.title}`);
            if (job.companyName) lines.push(`   Company: ${job.companyName}`);
            if (job.location) lines.push(`   Location: ${job.location}`);
            if (job.jobUrl) {
              const cleanUrl = shortenJobUrl(job.jobUrl);
              lines.push(`   Apply: ${cleanUrl}`);
            }
            return lines.join('\n');
          })
          .join('\n');

        const firstName = profile.user_first_name || '';

        try {
          await sendWhatsAppJobSummary({
            to: cleanedNumber,
            name: firstName,
            jobsCount: jobsToSend.length,
            jobsList,
          });
        } catch (waTemplateErr) {
          console.error('Failed to send WhatsApp job summary template in free daily run, falling back to text:', waTemplateErr);
          await sendWhatsAppText({
            to: cleanedNumber,
            body: text.trim(),
          });
        }

        for (const job of jobsToSend) {
          await pool.query(
            `INSERT INTO applications (
               user_id,
               mode,
               channel,
               job_title,
               company_name,
               location,
               job_url,
               status
             ) VALUES ($1, 'free', 'whatsapp', $2, $3, $4, $5, 'sent')`,
            [userId, job.title, job.companyName, job.location, job.jobUrl]
          );
        }

        summary.processed += 1;
        summary.details.push({ userId, status: 'sent', jobs: jobsToSend.length });
        console.log(`User ${userId}: sent ${jobsToSend.length} jobs via WhatsApp.`);
      } catch (err) {
        console.error(`User ${userId}: error during daily free run:`, err);
        summary.errors += 1;
        summary.details.push({
          userId,
          status: 'error',
          error: err?.message || String(err),
        });
      }
    }

    console.log('Daily free WhatsApp job run complete:', JSON.stringify(summary, null, 2));
  } catch (err) {
    console.error('Failed to run daily free WhatsApp jobs:', err);
    throw err;
  } finally {
    await pool.end().catch(() => {});
  }
}

// Allow this module to be used both as a script (npm run free:run-daily)
// and as a reusable function from other schedulers.
if (process.argv[1] && process.argv[1].endsWith('run-free-daily.js')) {
  runFreeDailyJobs()
    .then(() => {
      console.log('Free daily job script finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Free daily job script failed:', err);
      process.exit(1);
    });
}
