import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth } from '../services/middleware.js';
import { getGmailClient, decryptToken } from '../services/gmail.js';
import { generateCoverLetter } from '../services/coverletter.js';
import { sendWhatsAppText, sendWhatsAppJobSummary } from '../services/whatsapp.js';
import { fetchJobsFromSheet, filterJobsByPreference, dedupeJobs } from '../services/jobsSheet.js';
import { shortenJobUrl } from '../services/urlUtils.js';

export const router = express.Router();

// Helper: build a raw Gmail MIME message, optionally attaching the
// candidate's resume from a URL stored in profile.resume_url.
async function buildRawEmailWithOptionalResume({ to, subject, html, resumeUrl }) {
  // For paid auto-apply, resume is mandatory. If it is missing, treat it
  // as an error instead of silently sending email without attachment.
  if (!resumeUrl) {
    throw new Error('Resume URL is missing for paid auto-apply email.');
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
      // Treat stored value as bare base64 string (from fileToBase64)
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

    // Closing boundary
    mimeParts.push(`--${boundary}--`);
    mimeParts.push('');

    const message = mimeParts.join('\n');

    return Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  } catch (err) {
    console.error('Failed to attach resume to Gmail message (paid auto-apply):', err);
    throw err;
  }
}

// Test route: send a single DEMO auto-apply email to the user only (no real company)
router.post('/test-auto-apply', requireAuth, async (req, res) => {
  let profile;
  let job;

  try {
    const userId = req.user.userId;

    const profileRes = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
    profile = profileRes.rows[0];

    if (!profile) {
      return res.status(400).json({ message: 'Profile not found. Please complete your details first.' });
    }

    if (!profile.resume_url) {
      return res.status(400).json({ message: 'Resume is missing in your profile. Please upload your resume on the Edit Profile page before running paid auto-apply.' });
    }

    if ((profile.package_type || '').toLowerCase() !== 'paid') {
      return res.status(403).json({ message: 'Paid mode is required to run auto-apply test.' });
    }

    const tokenResult = await pool.query('SELECT * FROM gmail_tokens WHERE user_id = $1', [userId]);
    const tokenRow = tokenResult.rows[0];

    if (!tokenRow) {
      return res.status(400).json({ message: 'Gmail is not connected for this user.' });
    }

    const title = profile.designation || '';
    const location = profile.preferred_location || profile.current_location || '';

    if (!title) {
      return res.status(400).json({ message: 'Designation is missing in profile.' });
    }

    const gmail = getGmailClient({
      access_token: decryptToken(tokenRow.access_token),
      refresh_token: decryptToken(tokenRow.refresh_token),
      scope: tokenRow.scope,
      token_type: tokenRow.token_type,
      expiry_date: tokenRow.expiry_date,
    });

    // Build a DEMO job object – no real company email is used
    job = {
      title,
      companyName: 'DemoCompany',
      location: location || 'United Arab Emirates',
      jobUrl: 'https://democompany.com/demo-job',
    };

    // Subject and body should look like a real company application,
    // but the email is sent only to the user's own inbox.
    const subject = `Application for ${job.title} at DemoCompany`;

    const jobWithDescription = {
      ...job,
      description:
        'This is a DEMO job from DemoCompany (democompany.com) used only for testing your paid auto-apply setup. No real company will receive this email.',
    };

    const coverLetterHtml = await generateCoverLetter({ profile, job: jobWithDescription });

    // Send TEST email only to the user (not to any HR/company),
    // using the same style of cover letter that real companies get.
    const userRes = await pool.query('SELECT email FROM users WHERE id = $1', [userId]);
    const userEmail = userRes.rows[0]?.email;

    if (!userEmail) {
      throw new Error('User email not found for paid test.');
    }

    const encodedMessage = await buildRawEmailWithOptionalResume({
      to: userEmail,
      subject,
      html: coverLetterHtml,
      resumeUrl: profile.resume_url,
    });

    await gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw: encodedMessage },
    });

    // WhatsApp status update (TEST only) in summary format
    try {
      if (profile.whatsapp_no) {
        const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');

        const lines = [
          'ApplyDailyJobs.com – Paid TEST Auto-Apply Summary',
          '',
          'We sent 1 TEST auto-apply email using your Gmail.',
          '',
          `1) ${job.title} at DemoCompany – ${job.location}`,
          '   Status: Applied ✅ (TEST only)',
          '   HR: demo@democompany.com',
          `   Link: ${job.jobUrl}`,
          '',
          'No real company has been contacted. This is only a demo.',
        ];

        const waBody = lines.join('\n');

        // For paid TEST, keep behavior simple and reliable: send a
        // plain text WhatsApp message (no template), same as free test.
        await sendWhatsAppText({ to: cleanedNumber, body: waBody });
      }
    } catch (waErr) {
      console.error('Failed to send WhatsApp status for paid test:', waErr);
    }

    // Note: we intentionally do NOT insert this test into the applications table,
    // so it does not appear in the user's dashboard history.

    res.json({
      message: 'Paid TEST auto-apply email sent to your own Gmail only (DemoCompany).',
      job,
      demo: true,
    });
  } catch (err) {
    console.error('Paid test auto-apply error:', err);

    // WhatsApp failure notification for unexpected errors
    try {
      if (profile && profile.whatsapp_no) {
        const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
          const title = job ? job.title : 'your job';
          const companyName = job ? job.companyName : '';
          const location = job ? job.location : '';

        const waBody = [
          `Job: ${title || 'Unknown role'}`,
          companyName ? `Company: ${companyName}` : null,
          location ? `Location: ${location}` : null,
          'Status: Failed ❌',
          `Reason: ${err.message?.slice(0, 120) || 'Unexpected error during auto-apply test.'}`,
        ]
          .filter(Boolean)
          .join('\n');

        await sendWhatsAppText({ to: cleanedNumber, body: waBody });
      }
    } catch (waErr) {
      console.error('Failed to send WhatsApp status for paid test error:', waErr);
    }

    res.status(500).json({ message: 'Failed to run paid test auto-apply', error: err.message });
  }
});

// Instant welcome for paid mode: try to auto-apply to up to 2 jobs
// from the Paid Google Sheet feed and send WhatsApp status updates.
router.post('/instant-two', requireAuth, async (req, res) => {
  let profile;
  let jobs = [];

  try {
    const userId = req.user.userId;

    const profileRes = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
    profile = profileRes.rows[0];

    if (!profile) {
      return res.status(400).json({ message: 'Profile not found. Please complete your details first.' });
    }

    if (!profile.resume_url) {
      return res.status(400).json({ message: 'Resume is missing in your profile. Please upload your resume on the Edit Profile page before running paid auto-apply.' });
    }

    if ((profile.package_type || '').toLowerCase() !== 'paid') {
      return res.status(403).json({ message: 'Paid mode is required to run instant auto-apply.' });
    }

    const tokenResult = await pool.query('SELECT * FROM gmail_tokens WHERE user_id = $1', [userId]);
    const tokenRow = tokenResult.rows[0];

    if (!tokenRow) {
      return res.status(400).json({ message: 'Gmail is not connected for this user.' });
    }

    const title = profile.designation || '';
    const location = profile.preferred_location || profile.current_location || '';

    if (!title) {
      return res.status(400).json({ message: 'Designation is missing in profile.' });
    }

    const country = process.env.ADZUNA_COUNTRY || 'ae';
    const maxInstant = Number(process.env.PAID_INSTANT_JOBS || 2);

    // Use the Paid sheet feed instead of Adzuna for instant jobs
    const allJobs = await fetchJobsFromSheet({ mode: 'paid' });
    let filtered = filterJobsByPreference(allJobs, {
      title,
      location,
      country,
      limit: maxInstant * 3,
    });

    jobs = dedupeJobs(filtered);

    if (!jobs.length) {
      // No matching jobs right now – send a WhatsApp update instead of failing silently
      try {
        if (profile.whatsapp_no) {
          const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
          const noJobsText = `ApplyDailyJobs.com update (Paid Mode)\n\n` +
            `Right now we could not find any matching jobs for your profile ("${title}" - ${location || 'United Arab Emirates'}).\n` +
            `As soon as suitable roles appear in our jobs feed, we will auto-apply from your Gmail and send you WhatsApp updates.`;

          await sendWhatsAppText({
            to: cleanedNumber,
            body: noJobsText,
          });
        }
      } catch (waErr) {
        console.error('Failed to send WhatsApp no-jobs update for paid instant:', waErr);
      }

      return res.status(200).json({
        message: 'No matching jobs found for paid instant auto-apply right now. Sent WhatsApp no-jobs update instead.',
        jobs: [],
      });
    }

    const gmail = getGmailClient({
      access_token: decryptToken(tokenRow.access_token),
      refresh_token: decryptToken(tokenRow.refresh_token),
      scope: tokenRow.scope,
      token_type: tokenRow.token_type,
      expiry_date: tokenRow.expiry_date,
    });

    const applied = [];
    const skipped = [];

    for (const job of jobs) {
      if (applied.length >= maxInstant) break;

      // HR email is taken directly from the Paid sheet;
      // no external email finder is used.
      const hrEmail = job.hrEmail;

      if (!hrEmail) {
        skipped.push({ job, reason: 'NO_HR_EMAIL_IN_SHEET' });

        // WhatsApp update for missing HR email in sheet
        try {
          if (profile.whatsapp_no) {
            const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
            const waBody = [
              `Job: ${job.title || title}`,
              job.companyName ? `Company: ${job.companyName}` : null,
              job.location ? `Location: ${job.location}` : null,
              'Status: Failed ❌',
              'Reason: No HR email present in Paid sheet for this job.',
            ]
              .filter(Boolean)
              .join('\n');

            await sendWhatsAppText({ to: cleanedNumber, body: waBody });
          }
        } catch (waErr) {
          console.error('Failed to send WhatsApp status for missing HR email in paid instant:', waErr);
        }

        continue;
      }

      const subject = job.title || `Application for ${title}`;

      // Ensure job description from sheet is available for the cover letter
      const jobWithDescription = {
        ...job,
        description: job.description || job.raw?.description || '',
      };

      const coverLetterHtml = await generateCoverLetter({ profile, job: jobWithDescription });

      const encodedMessage = await buildRawEmailWithOptionalResume({
        to: hrEmail,
        subject,
        html: coverLetterHtml,
        resumeUrl: profile.resume_url,
      });

      await gmail.users.messages.send({
        userId: 'me',
        requestBody: { raw: encodedMessage },
      });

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
      } catch (logErr) {
        console.error('Failed to log paid instant application:', logErr);
      }

      applied.push({ job, hrEmail });
    }

    // Send a single WhatsApp summary message for this instant-two run
    try {
      if (profile.whatsapp_no) {
        const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');

        const lines = [];
        lines.push('ApplyDailyJobs.com – Paid Instant Auto-Apply Summary');
        lines.push('');
        lines.push(`We tried to auto-apply for up to ${maxInstant} job(s) using your Gmail.`);
        lines.push('');

        if (!applied.length && !skipped.length) {
          lines.push('No jobs were processed in this run.');
        } else {
          let idx = 1;
          for (const entry of applied) {
            const j = entry.job;
            lines.push(`${idx}) ${j.title || title}` +
              (j.companyName ? ` at ${j.companyName}` : '') +
              (j.location ? ` – ${j.location}` : ''));
            lines.push('   Status: Applied ✅');
            lines.push(`   HR: ${entry.hrEmail}`);
            if (j.jobUrl) {
              const cleanUrl = shortenJobUrl(j.jobUrl);
              lines.push(`   Link: ${cleanUrl}`);
            }
            lines.push('');
            idx += 1;
          }

          for (const entry of skipped) {
            const j = entry.job;
            lines.push(`${idx}) ${j.title || title}` +
              (j.companyName ? ` at ${j.companyName}` : '') +
              (j.location ? ` – ${j.location}` : ''));
            lines.push('   Status: Failed ❌');
            const reasonText = entry.reason === 'NO_HR_EMAIL_IN_SHEET'
              ? 'No HR email present in Paid sheet for this job.'
              : 'Skipped.';
            lines.push(`   Reason: ${reasonText}`);
            if (j.jobUrl) {
              const cleanUrl = shortenJobUrl(j.jobUrl);
              lines.push(`   Link: ${cleanUrl}`);
            }
            lines.push('');
            idx += 1;
          }
        }

        const waBody = lines.join('\n');
        await sendWhatsAppText({ to: cleanedNumber, body: waBody });
      }
    } catch (waErr) {
      console.error('Failed to send WhatsApp summary for paid instant auto-apply:', waErr);
    }

    res.json({
      message: `Paid instant auto-apply finished. Applied to ${applied.length} job(s).`,
      applied,
      skipped,
    });
  } catch (err) {
    console.error('Paid instant auto-apply error:', err);

    try {
      if (profile && profile.whatsapp_no) {
        const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
        const waBody = [
          'Paid instant auto-apply failed ❌',
          `Reason: ${err.message?.slice(0, 120) || 'Unexpected error.'}`,
        ].join('\n');

        await sendWhatsAppText({ to: cleanedNumber, body: waBody });
      }
    } catch (waErr) {
      console.error('Failed to send WhatsApp status for paid instant error:', waErr);
    }

    res.status(500).json({ message: 'Failed to run paid instant auto-apply', error: err.message });
  }
});
