import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth } from '../services/middleware.js';
import { createOAuthClient, getGmailClient, encryptToken, decryptToken } from '../services/gmail.js';

export const router = express.Router();

// Helper: build a raw Gmail MIME message, optionally attaching the
// candidate's resume from a URL stored in profile.resume_url. This is used
// for generic /api/gmail/send so that even manual sends can include the
// resume when available.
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
      // Treat stored value as a bare base64 string produced by fileToBase64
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
    console.error('Failed to attach resume to Gmail message in /send, sending without attachment:', err);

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

// 0) Check if Gmail is connected for current user
router.get('/status', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const result = await pool.query('SELECT 1 FROM gmail_tokens WHERE user_id = $1 LIMIT 1', [userId]);
    const connected = result.rowCount > 0;
    res.json({ connected });
  } catch (err) {
    console.error('Gmail status error:', err);
    res.status(500).json({ connected: false, message: 'Failed to check Gmail status' });
  }
});

// 1) Get Gmail OAuth URL
router.get('/auth-url', requireAuth, async (req, res) => {
  try {
    console.log('GMAIL ENV CHECK', !!process.env.GOOGLE_CLIENT_ID, !!process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI);

    const oAuth2Client = createOAuthClient();
    const scopes = [
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/userinfo.email',
      'openid',
      'email',
      'profile',
    ];

    const state = String(req.user.userId);

    const authUrl = oAuth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: scopes,
      state,
    });

    res.json({ url: authUrl });
  } catch (err) {
    console.error('Gmail auth-url error:', err);
    res.status(500).json({
      message: 'Failed to create Gmail auth URL',
      error: err?.message || String(err),
    });
  }
});

// 2) OAuth callback from Google
router.get('/oauth2callback', async (req, res) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.status(400).send('Missing code or state');
    }

    const userId = Number(state);
    const oAuth2Client = createOAuthClient();

    const { tokens } = await oAuth2Client.getToken(String(code));

    await pool.query(
      `INSERT INTO gmail_tokens (user_id, access_token, refresh_token, scope, token_type, expiry_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id)
       DO UPDATE SET access_token = EXCLUDED.access_token,
                     refresh_token = COALESCE(EXCLUDED.refresh_token, gmail_tokens.refresh_token),
                     scope = EXCLUDED.scope,
                     token_type = EXCLUDED.token_type,
                     expiry_date = EXCLUDED.expiry_date,
                     updated_at = NOW()`,
      [
        userId,
        encryptToken(tokens.access_token || null),
        encryptToken(tokens.refresh_token || null),
        tokens.scope || null,
        tokens.token_type || null,
        tokens.expiry_date || null,
      ],
    );

    const redirectUrl = process.env.CLIENT_ORIGIN
      ? `${process.env.CLIENT_ORIGIN}/dashboard?gmailConnected=1`
      : 'http://localhost:8081/dashboard?gmailConnected=1';

    return res.redirect(302, redirectUrl);
  } catch (err) {
    console.error('Gmail oauth2callback error:', err);
    res.status(500).send('Failed to connect Gmail');
  }
});

// 3) Send a single email using stored Gmail tokens
router.post('/send', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { to, subject, body } = req.body;

    if (!to || !subject || !body) {
      return res.status(400).json({ message: 'to, subject, and body are required' });
    }

    // Enforce free quota (first 10 paid auto-applies) and then subscription daily limits
    try {
      const totalPaidRes = await pool.query(
        `SELECT COUNT(*) AS count
         FROM applications
         WHERE user_id = $1 AND mode = 'paid'`,
        [userId]
      );

      const totalPaid = Number(totalPaidRes.rows[0]?.count || 0);

      if (totalPaid >= 10) {
        // Require an active subscription once free 10 paid auto-applies are used
        const subRes = await pool.query(
          `SELECT s.id, s.start_date, s.end_date, p.jobs_per_day
           FROM subscriptions s
           JOIN packages p ON p.id = s.package_id
           WHERE s.user_id = $1
             AND s.status = 'active'
             AND CURRENT_DATE BETWEEN s.start_date AND s.end_date
           LIMIT 1`,
          [userId]
        );

        if (subRes.rows.length === 0) {
          return res.status(403).json({
            message: 'Your first 10 auto-applies are used. Please activate a subscription to continue.',
            code: 'NO_ACTIVE_SUBSCRIPTION',
          });
        }

        const jobsPerDay = Number(subRes.rows[0].jobs_per_day || 0);

        if (jobsPerDay > 0) {
          const todayCountRes = await pool.query(
            `SELECT COUNT(*) AS count
             FROM applications
             WHERE user_id = $1
               AND mode = 'paid'
               AND sent_at::date = CURRENT_DATE`,
            [userId]
          );

          const todayCount = Number(todayCountRes.rows[0]?.count || 0);

          if (todayCount >= jobsPerDay) {
            return res.status(429).json({
              message: 'Daily auto-apply limit reached for your current plan. Please try again tomorrow.',
              code: 'DAILY_LIMIT_REACHED',
            });
          }
        }
      }
    } catch (quotaErr) {
      console.error('Auto-apply quota check error:', quotaErr);
      // If quota check fails, we still attempt sending but log the issue
    }

    const tokenResult = await pool.query('SELECT * FROM gmail_tokens WHERE user_id = $1', [userId]);
    const tokenRow = tokenResult.rows[0];

    if (!tokenRow) {
      return res.status(400).json({ message: 'Gmail is not connected for this user' });
    }

    const gmail = getGmailClient({
      access_token: decryptToken(tokenRow.access_token),
      refresh_token: decryptToken(tokenRow.refresh_token),
      scope: tokenRow.scope,
      token_type: tokenRow.token_type,
      expiry_date: tokenRow.expiry_date,
    });

    // Load profile to get resume_url (if set) so that even
    // manually triggered emails can include the candidate's resume.
    let resumeUrl = null;
    try {
      const profileRes = await pool.query('SELECT resume_url FROM profiles WHERE user_id = $1', [userId]);
      resumeUrl = profileRes.rows[0]?.resume_url || null;
    } catch (profileErr) {
      console.error('Failed to load profile in /gmail/send for resume attachment:', profileErr);
    }

    const encodedMessage = await buildRawEmailWithOptionalResume({
      to,
      subject,
      html: body,
      resumeUrl,
    });

    await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedMessage,
      },
    });

    // Log this application/email in the applications table for dashboard/stats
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
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          userId,
          'paid',
          'email',
          subject || 'Application via ApplyDailyJobs.com',
          null,
          null,
          null,
          to,
          'sent',
          body,
        ],
      );
    } catch (logErr) {
      console.error('Failed to log Gmail application:', logErr);
      // Do not fail the request if logging fails
    }

    res.json({ message: 'Email sent via Gmail' });
  } catch (err) {
    console.error('Gmail send error:', err);
    res.status(500).json({ message: 'Failed to send Gmail email' });
  }
});

// 4) Disconnect Gmail for current user
router.delete('/disconnect', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    await pool.query('DELETE FROM gmail_tokens WHERE user_id = $1', [userId]);

    return res.json({ message: 'Gmail disconnected' });
  } catch (err) {
    console.error('Gmail disconnect error:', err);
    res.status(500).json({ message: 'Failed to disconnect Gmail' });
  }
});
