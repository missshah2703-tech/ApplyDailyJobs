import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { pool } from './services/db.js';
import { fetchJobsFromSheet, filterJobsByPreference } from './services/jobsSheet.js';
import { getGmailClient, decryptToken } from './services/gmail.js';
import { generateCoverLetter } from './services/coverletter.js';
import { sendWhatsAppText } from './services/whatsapp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath, override: true });

// Helper: build a raw Gmail MIME message, optionally attaching the
// candidate's resume from a URL stored in profile.resume_url.
async function buildRawEmailWithOptionalResume({ to, subject, html, resumeUrl }) {
  if (!resumeUrl) {
    const message = [
      `To: ${to}`,
      'Content-Type: text/html; charset=utf-8',
      'MIME-Version: 1.0',
      `Subject: ${subject}`,
      '',
      html,
    ].join('\n');

    return Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  try {
    const isUrl = /^https?:\/\//i.test(resumeUrl) || resumeUrl.startsWith('data:');

    let attachmentBase64;
    let contentType = 'application/octet-stream';
    let filename = 'resume.pdf';

    if (isUrl) {
      const resp = await fetch(resumeUrl);
      if (!resp.ok) {
        throw new Error(`Failed to download resume: HTTP ${resp.status}`);
      }

      const arrayBuf = await resp.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      contentType = resp.headers.get('content-type') || 'application/octet-stream';

      try {
        const urlObj = new URL(resumeUrl);
        const lastSegment = urlObj.pathname.split('/').filter(Boolean).pop();
        if (lastSegment) {
          filename = decodeURIComponent(lastSegment);
        }
      } catch {
        // ignore URL parsing errors and keep default filename
      }

      attachmentBase64 = buffer.toString('base64');
    } else {
      // Treat stored value as a bare base64 string from fileToBase64
      attachmentBase64 = String(resumeUrl).replace(/\s+/g, '');
      contentType = 'application/pdf';
      filename = 'resume.pdf';
    }
    const boundary = '===ADJ_RESUME_BOUNDARY_' + Date.now().toString(36);

    const mimeParts = [];
    mimeParts.push(`To: ${to}`);
    mimeParts.push('MIME-Version: 1.0');
    mimeParts.push(`Subject: ${subject}`);
    mimeParts.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
    mimeParts.push('');

    // HTML body part
    mimeParts.push(`--${boundary}`);
    mimeParts.push('Content-Type: text/html; charset=utf-8');
    mimeParts.push('MIME-Version: 1.0');
    mimeParts.push('');
    mimeParts.push(html);
    mimeParts.push('');

    // Attachment part
    mimeParts.push(`--${boundary}`);
    mimeParts.push(`Content-Type: ${contentType}; name="${filename}"`);
    mimeParts.push('MIME-Version: 1.0');
    mimeParts.push('Content-Transfer-Encoding: base64');
    mimeParts.push(`Content-Disposition: attachment; filename="${filename}"`);
    mimeParts.push('');
    mimeParts.push(attachmentBase64);
    mimeParts.push('');

    mimeParts.push(`--${boundary}--`);
    mimeParts.push('');

    const message = mimeParts.join('\n');

    return Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  } catch (err) {
    console.error('Failed to attach resume to Gmail message in daily run, sending without attachment:', err);

    const message = [
      `To: ${to}`,
      'Content-Type: text/html; charset=utf-8',
      'MIME-Version: 1.0',
      `Subject: ${subject}`,
      '',
      html,
    ].join('\n');

    return Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
}

async function runPaidDailyJobs() {
  console.log('Starting daily paid auto-apply run...');

  try {
    // Find all active paid subscriptions with their package limits
    const { rows: subs } = await pool.query(
      `SELECT s.id,
              s.user_id,
              s.start_date,
              s.end_date,
              s.status,
              p.jobs_per_day
       FROM subscriptions s
       JOIN packages p ON p.id = s.package_id
       WHERE s.status = 'active'
         AND CURRENT_DATE BETWEEN s.start_date AND s.end_date
         AND p.mode = 'paid'`
    );

    console.log(`Found ${subs.length} active paid subscriptions.`);

    const summary = {
      totalSubs: subs.length,
      processedUsers: 0,
      skippedNoGmail: 0,
      skippedNoProfile: 0,
      skippedNoQuota: 0,
      sentEmails: 0,
      errors: 0,
      details: [],
    };

    for (const sub of subs) {
      const userId = sub.user_id;

      try {
        // Check Gmail connected
        const tokenResult = await pool.query('SELECT * FROM gmail_tokens WHERE user_id = $1', [userId]);
        const tokenRow = tokenResult.rows[0];

        if (!tokenRow) {
          console.log(`User ${userId}: skipping (no Gmail connection).`);
          summary.skippedNoGmail += 1;
          summary.details.push({ userId, status: 'no-gmail' });
          continue;
        }

        // Load profile for job search params
        const profileRes = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
        const profile = profileRes.rows[0];

        if (!profile) {
          console.log(`User ${userId}: skipping (no profile).`);
          summary.skippedNoProfile += 1;
          summary.details.push({ userId, status: 'no-profile' });
          continue;
        }

        if (profile.automation_paused) {
          console.log(`User ${userId}: skipping (automation paused).`);
          summary.details.push({ userId, status: 'automation-paused' });
          continue;
        }

        const title = profile.designation || '';
        const location = profile.preferred_location || profile.current_location || '';

        if (!title) {
          console.log(`User ${userId}: skipping (no designation).`);
          summary.skippedNoProfile += 1;
          summary.details.push({ userId, status: 'no-designation' });
          continue;
        }

        const jobsPerDay = Number(sub.jobs_per_day || 0) || 5; // default safety fallback

        const todayCountRes = await pool.query(
          `SELECT COUNT(*) AS count
           FROM applications
           WHERE user_id = $1
             AND mode = 'paid'
             AND sent_at::date = CURRENT_DATE`,
          [userId]
        );

        const todayCount = Number(todayCountRes.rows[0]?.count || 0);
        const remaining = Math.max(0, jobsPerDay - todayCount);

        if (remaining <= 0) {
          console.log(`User ${userId}: skipping (no remaining daily quota, used ${todayCount}/${jobsPerDay}).`);
          summary.skippedNoQuota += 1;
          summary.details.push({ userId, status: 'no-quota', todayCount, jobsPerDay });
          continue;
        }

        // Fetch paid jobs from Google Sheet (Paid tab) and filter for this user
        const allJobs = await fetchJobsFromSheet({ mode: 'paid' });

        const jobs = filterJobsByPreference(allJobs, {
          title,
          location,
          country: process.env.ADZUNA_COUNTRY || 'ae',
          limit: remaining * 2, // fetch a bit more to account for jobs with no HR email
        });

        if (!jobs.length) {
          console.log(`User ${userId}: no jobs found for ${title} / ${location}.`);
          summary.details.push({ userId, status: 'no-jobs' });
          continue;
        }

        const gmail = getGmailClient({
          access_token: decryptToken(tokenRow.access_token),
          refresh_token: decryptToken(tokenRow.refresh_token),
          scope: tokenRow.scope,
          token_type: tokenRow.token_type,
          expiry_date: tokenRow.expiry_date,
        });

        let sentForUser = 0;

        for (const job of jobs) {
          if (sentForUser >= remaining) break;

          try {
            const hrEmail = job.hrEmail;

            if (!hrEmail) {
              // No HR email in sheet – skip this job and try next
              continue;
            }
            const subject = job.title || `Application for ${title}`;

            const jobWithDescription = {
              ...job,
              description: job.description || job.raw?.description || '',
            };

            const coverLetterHtml = await generateCoverLetter({
              profile,
              job: jobWithDescription,
            }).catch(() => '') || `
              <p>Dear Hiring Team,</p>
              <p>I would like to express my interest in the <strong>${job.title || title}</strong> position${job.companyName ? ` at <strong>${job.companyName}</strong>` : ''}.</p>
              ${job.jobUrl ? `<p>You can find the job posting here: <a href="${job.jobUrl}">${job.jobUrl}</a></p>` : ''}
              <p>Please find my profile and resume attached in the ApplyDailyJobs.com system.</p>
              <p>Regards,<br/>${profile.first_name || ''} ${profile.last_name || ''}</p>
            `;

            const encodedMessage = await buildRawEmailWithOptionalResume({
              to: hrEmail,
              subject,
              html: coverLetterHtml,
              resumeUrl: profile.resume_url || null,
            });

            await gmail.users.messages.send({
              userId: 'me',
              requestBody: { raw: encodedMessage },
            });

            await pool.query(
              `INSERT INTO applications (
                 user_id,
                 mode,
                 channel,
                 job_title,
                 company_name,
                 location,
                 job_url,
                 hr_email,
                 status,
                 cover_letter
               ) VALUES ($1, 'paid', 'email', $2, $3, $4, $5, $6, 'sent', $7)`,
              [
                userId,
                job.title || title,
                job.companyName || null,
                job.location || null,
                job.jobUrl || null,
                hrEmail,
                coverLetterHtml,
              ],
            );

            // Proof email to user
            try {
              const userRes = await pool.query('SELECT email FROM users WHERE id = $1', [userId]);
              const userEmail = userRes.rows[0]?.email;
              if (userEmail) {
                const proofSubject = `Applied on your behalf: ${job.title || title}${job.companyName ? ` at ${job.companyName}` : ''}`;
                const proofBody = `
                  <p>Hi ${profile.first_name || ''},</p>
                  <p>We have just applied on your behalf to the role <strong>${job.title || title}</strong>${job.companyName ? ` at <strong>${job.companyName}</strong>` : ''}.</p>
                  ${job.jobUrl ? `<p>Job posting: <a href="${job.jobUrl}">${job.jobUrl}</a></p>` : ''}
                  <p>HR email used: <strong>${hrEmail}</strong></p>
                  <p>Application time: ${new Date().toISOString()}</p>
                  <p>Cover letter preview:</p>
                  ${coverLetterHtml}
                  <p>Regards,<br/>ApplyDailyJobs.com</p>
                `;

                const proofEncoded = await buildRawEmailWithOptionalResume({
                  to: userEmail,
                  subject: proofSubject,
                  html: proofBody,
                  resumeUrl: profile.resume_url || null,
                });

                await gmail.users.messages.send({
                  userId: 'me',
                  requestBody: { raw: proofEncoded },
                });
              }
            } catch (proofErr) {
              console.error(`User ${userId}: failed to send proof email`, proofErr);
            }

            // WhatsApp status update
            try {
              if (profile.whatsapp_no) {
                const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
                const waBody = [
                  `Job: ${job.title || title}`,
                  job.companyName ? `Company: ${job.companyName}` : null,
                  job.location ? `Location: ${job.location}` : null,
                  `Status: Applied ✅`,
                ]
                  .filter(Boolean)
                  .join('\n');

                await sendWhatsAppText({ to: cleanedNumber, body: waBody });
              }
            } catch (waErr) {
              console.error(`User ${userId}: failed to send WhatsApp status`, waErr);
            }

            sentForUser += 1;
            summary.sentEmails += 1;
          } catch (jobErr) {
            console.error(`User ${userId}: error sending for job`, jobErr);
            summary.errors += 1;

            // Log failed application
            try {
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
                 ) VALUES ($1, 'paid', 'email', $2, $3, $4, $5, 'failed')`,
                [
                  userId,
                  job.title || title,
                  job.companyName || null,
                  job.location || null,
                  job.jobUrl || null,
                ],
              );
            } catch (logErr) {
              console.error(`User ${userId}: failed to log failed application`, logErr);
            }

            // WhatsApp failure status
            try {
              if (profile.whatsapp_no) {
                const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
                const reason = jobErr?.message || 'Unknown error while applying';
                const waBody = [
                  `Job: ${job.title || title}`,
                  job.companyName ? `Company: ${job.companyName}` : null,
                  job.location ? `Location: ${job.location}` : null,
                  `Status: Failed ❌`,
                  `Reason: ${reason.slice(0, 120)}`,
                ]
                  .filter(Boolean)
                  .join('\n');

                await sendWhatsAppText({ to: cleanedNumber, body: waBody });
              }
            } catch (waErr) {
              console.error(`User ${userId}: failed to send WhatsApp failure status`, waErr);
            }
          }
        }

        summary.processedUsers += 1;
        summary.details.push({ userId, status: 'processed', sent: sentForUser });
        console.log(`User ${userId}: sent ${sentForUser} paid auto-apply emails.`);
      } catch (err) {
        console.error(`User ${userId}: error in paid daily run:`, err);
        summary.errors += 1;
        summary.details.push({ userId, status: 'error', error: err?.message || String(err) });
      }
    }

    console.log('Daily paid auto-apply run complete:', JSON.stringify(summary, null, 2));
  } catch (err) {
    console.error('Failed to run daily paid auto-apply jobs:', err);
    throw err;
  } finally {
    await pool.end().catch(() => {});
  }
}

runPaidDailyJobs()
  .then(() => {
    console.log('Paid daily job script finished successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Paid daily job script failed:', err);
    process.exit(1);
  });
