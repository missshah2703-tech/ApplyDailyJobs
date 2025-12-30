import nodemailer from 'nodemailer';

let cachedTransporter = null;

function getSmtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER; // e.g. noreply@applydailyjobs.com
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || 'ApplyDailyJobs.com <noreply@applydailyjobs.com>';

  if (!host || !user || !pass) {
    console.warn('[mailer] SMTP env vars missing. Outbound email will fail until they are set.');
    throw new Error('SMTP is not configured. Please set SMTP_HOST, SMTP_USER, SMTP_PASS.');
  }

  return { host, port, user, pass, from };
}

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const { host, port, user, pass } = getSmtpConfig();

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for SMTPS, false for STARTTLS
    auth: {
      user,
      pass,
    },
  });

  return cachedTransporter;
}

/**
 * Send an email using the shared SMTP transporter.
 *
 * @param {Object} params
 * @param {string} params.to - Recipient email address
 * @param {string} params.subject - Email subject
 * @param {string} [params.html] - HTML body
 * @param {string} [params.text] - Plain text body (fallback)
 */
export async function sendMail({ to, subject, html, text }) {
  console.log('[mailer] Preparing to send email', { to, subject });
  const { from } = getSmtpConfig();
  const transporter = getTransporter();

  const mailOptions = {
    from,
    to,
    subject,
    text: text || undefined,
    html: html || undefined,
  };

  const info = await transporter.sendMail(mailOptions);

  console.log('[mailer] Email sent', {
    messageId: info.messageId,
    to,
    subject,
  });

  return info;
}
