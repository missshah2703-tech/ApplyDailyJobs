import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth } from '../services/middleware.js';
import { sendWhatsAppText, sendWhatsAppJobSummary } from '../services/whatsapp.js';
import { fetchJobsFromSheet, filterJobsByPreference, dedupeJobs } from '../services/jobsSheet.js';
import { shortenJobUrl } from '../services/urlUtils.js';

export const router = express.Router();

// Test route: find a few jobs from Adzuna for current user and send 1 WhatsApp message
router.post('/test-send', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    console.log('[/api/free/test-send] Free test route hit for user', userId, 'at', new Date().toISOString());

    const profileRes = await pool.query(
      `SELECT p.*, u.status AS user_status, u.first_name AS user_first_name
       FROM profiles p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = $1`,
      [userId],
    );
    const profile = profileRes.rows[0];

    if (!profile) {
      return res.status(400).json({ message: 'Profile not found. Please complete the Free mode form first.' });
    }

    if (profile.user_status !== 'active') {
      return res.status(403).json({ message: 'Account is not active.' });
    }

    if (profile.automation_paused) {
      return res.status(400).json({ message: 'Automation is paused for your profile. Please resume automation from your dashboard.' });
    }

    if (profile.package_type !== 'free') {
      return res.status(400).json({ message: 'Free test is only available in Free mode.' });
    }

    if (profile.automation_paused) {
      return res.status(400).json({ message: 'Automation is paused for your profile. Please resume automation from your dashboard.' });
    }

    if (!profile.whatsapp_no) {
      return res.status(400).json({ message: 'WhatsApp number missing in profile.' });
    }

    const MAX_FREE_DAYS = Number(process.env.FREE_MAX_DAYS || 10);

    if (MAX_FREE_DAYS > 0) {
      const daysRes = await pool.query(
        `SELECT COUNT(DISTINCT sent_at::date) AS days
         FROM applications
         WHERE user_id = $1
           AND mode = 'free'
           AND channel = 'whatsapp'`,
        [userId],
      );

      const usedDays = Number(daysRes.rows[0]?.days || 0);
      if (usedDays >= MAX_FREE_DAYS) {
        return res.status(400).json({
          code: 'FREE_TRIAL_ENDED',
          message: 'Your free WhatsApp trial is over. Please choose a paid plan to continue receiving job alerts.',
        });
      }
    }

    const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
    // Always send a fixed dummy sample job for the "Send Test Job" button
    const sampleJob = {
      title: 'abcd (Sample Job Title)',
      companyName: 'Sample Company',
      location: profile.preferred_location || profile.current_location || 'Sample Location',
      jobUrl: 'https://applydailyjobs.com',
    };

    const text = `Test job alert from ApplyDailyJobs.com\n\n` +
      `Title: ${sampleJob.title}\n` +
      `Company: ${sampleJob.companyName}\n` +
      `Location: ${sampleJob.location}\n` +
      `Apply: ${sampleJob.jobUrl}\n\n` +
      `(This is only a demo message. Real jobs will be sent to you around 9 PM every day.)`;

    // For testing 24-hour session messaging, send a plain text message
    // instead of using the approved WhatsApp template.
    await sendWhatsAppText({
      to: cleanedNumber,
      body: text,
    });

    // Test job ko applications table me log nahi kar rahe,
    // taki free trial days / stats par koi asar na pade.

    res.json({ message: 'Test job (sample) sent via WhatsApp', job: sampleJob });
  } catch (err) {
    console.error('Free test send error:', err);
    res.status(500).json({ message: 'Failed to send test job', error: err.message });
  }
});

// Instant welcome: send up to 2 real jobs on WhatsApp
// This is triggered after the user completes the Free mode form.
router.post('/instant-two', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    console.log('[/api/free/instant-two] Instant free jobs route hit for user', userId, 'at', new Date().toISOString());

    const profileRes = await pool.query(
      `SELECT p.*, u.status AS user_status
       FROM profiles p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = $1`,
      [userId],
    );
    const profile = profileRes.rows[0];

    if (!profile) {
      return res.status(400).json({ message: 'Profile not found. Please complete the Free mode form first.' });
    }

    if (profile.user_status !== 'active') {
      return res.status(403).json({ message: 'Account is not active.' });
    }

    if (profile.automation_paused) {
      return res.status(400).json({ message: 'Automation is paused for your profile. Please resume automation from your dashboard.' });
    }

    if (!profile.whatsapp_no) {
      return res.status(400).json({ message: 'WhatsApp number missing in profile.' });
    }

    let title = profile.designation || '';
    const location = profile.preferred_location || profile.current_location || '';

    if (!title) {
      console.warn('Instant free jobs: missing designation in profile for user', userId);
      title = 'Job';
    }

    // Instant welcome message: send up to 2 jobs by default
    // (configurable via FREE_INSTANT_JOBS env).
    const MAX_INSTANT_JOBS = Number(process.env.FREE_INSTANT_JOBS || 2);
    const country = (process.env.ADZUNA_COUNTRY || 'ae').toLowerCase();

    const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');

    // Primary source: Google Sheets jobs feed (Free tab)
    const allJobs = await fetchJobsFromSheet({ mode: 'free' });
    let jobs = filterJobsByPreference(allJobs, {
      title,
      location,
      country,
      limit: MAX_INSTANT_JOBS * 3,
    });

    // Avoid sending duplicate rows for the same job
    jobs = dedupeJobs(jobs);

    console.log('[/api/free/instant-two] Jobs from sheet after filtering:', jobs.length);

    if (!jobs.length) {
      const noJobsText = `ApplyDailyJobs.com update\n\n` +
        `Right now we could not find any matching jobs for your profile ("${title}" - ${location || 'United Arab Emirates'}).\n` +
        `As soon as suitable roles appear in our jobs feed, we will send them to you on WhatsApp around 9 PM.`;

      await sendWhatsAppText({
        to: cleanedNumber,
        body: noJobsText,
      });

      return res.json({
        message: 'No matching jobs found right now in jobs sheet. Sent no-jobs WhatsApp update instead.',
        jobs: [],
      });
    }

    const jobsToSend = jobs.slice(0, MAX_INSTANT_JOBS);

    const preferredLocation = (location || '').toString().toLowerCase();
    const hasLocationMismatch =
      !!preferredLocation &&
      jobsToSend.some((job) => {
        const jobLoc = (job.location || '').toString().toLowerCase();
        return !jobLoc || !jobLoc.includes(preferredLocation);
      });

    let text = 'Welcome to ApplyDailyJobs.com Free Mode!\n\n';
    text += 'Here are your first job suggestions:\n\n';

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

    text += 'From today you will receive matching jobs every day around 9 PM on WhatsApp (within free trial limits).';

    await sendWhatsAppText({
      to: cleanedNumber,
      body: text.trim(),
    });

    // Instant free jobs ko applications table me log karein
    // taaki dashboard me "real jobs sent" clearly dikhe.
    try {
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
          [
            userId,
            job.title || title,
            job.companyName || null,
            job.location || null,
            job.jobUrl || null,
          ],
        );
      }
    } catch (logErr) {
      console.error('Failed to log instant free applications:', logErr);
    }

    res.json({
      message: `Sent ${jobsToSend.length} instant free jobs via WhatsApp`,
      jobs: jobsToSend,
    });
  } catch (err) {
    console.error('Instant free jobs error:', err);
    res.status(500).json({ message: 'Failed to send instant free jobs', error: err.message });
  }
});
