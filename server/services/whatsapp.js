import dotenv from 'dotenv';

dotenv.config();

const token = process.env.WHATSAPP_ACCESS_TOKEN;
const phoneId = process.env.WHATSAPP_PHONE_ID;
// Single-job alert template (4 variables: title, company, location, link)
const jobAlertTemplateName =
  process.env.WHATSAPP_JOB_ALERT_TEMPLATE_NAME ||
  process.env.WHATSAPP_JOB_TEMPLATE_NAME ||
  'job_alert';
const jobAlertTemplateLang =
  process.env.WHATSAPP_JOB_ALERT_TEMPLATE_LANG ||
  process.env.WHATSAPP_JOB_TEMPLATE_LANG ||
  'en_US';

// Daily summary template (3 variables: name, count, list)
// Your approved template name is typically "job_summary".
const jobSummaryTemplateName =
  process.env.WHATSAPP_JOB_SUMMARY_TEMPLATE_NAME || 'job_summary';
const jobSummaryTemplateLang =
  process.env.WHATSAPP_JOB_SUMMARY_TEMPLATE_LANG || 'en';

if (!token || !phoneId) {
  console.warn('WhatsApp Cloud API credentials are not fully configured.');
}

export async function sendWhatsAppText({ to, body }) {
  if (!token || !phoneId) {
    throw new Error('WhatsApp API credentials missing');
  }

	// Use the same API version as shown in Meta dashboard examples
	const url = `https://graph.facebook.com/v22.0/${phoneId}/messages`;

  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    console.error('WhatsApp API error response:', res.status, text);
    throw new Error(`WhatsApp API error ${res.status}: ${text}`);
  }

  const json = await res.json().catch(() => ({}));
  console.log('WhatsApp API success response:', JSON.stringify(json));
  return json;
}

// Send a job alert using a WhatsApp template
// Expected template body example:
// "New job for {{1}} at {{2}} in {{3}}. Apply: {{4}}"
export async function sendWhatsAppJobAlert({ to, title, companyName, location, jobUrl }) {
  if (!token || !phoneId) {
    throw new Error('WhatsApp API credentials missing');
  }

	const url = `https://graph.facebook.com/v22.0/${phoneId}/messages`;

  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: jobAlertTemplateName,
      language: { code: jobAlertTemplateLang },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: title || '' },
            { type: 'text', text: companyName || '' },
            { type: 'text', text: location || '' },
            { type: 'text', text: jobUrl || '' },
          ],
        },
      ],
    },
  };

	// Debug: log payload shape to help align with template variables.
	console.log('sendWhatsAppJobSummary payload:', JSON.stringify(payload));

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    console.error('WhatsApp job template API error:', res.status, text);
    throw new Error(`WhatsApp job template API error ${res.status}: ${text}`);
  }

  const json = await res.json().catch(() => ({}));
  console.log('WhatsApp job template API success:', JSON.stringify(json));
  return json;
}

// Send a daily job summary using the "job_summary" style template
// Template variables (body):
//  {{1}} -> User first name
//  {{2}} -> Number of jobs processed (e.g. 2)
//  {{3}} -> Formatted jobs list text (multi-line)
//
// Example rendered text:
//  Hello Juned,
//  Here are your latest job updates from ApplyDailyJobs.com.
//  We processed up to 2 job(s) for you.
//
//  1. Web Developer at ABC Ltd – Dubai Status: Applied ✅ HR: hr@abc.com Link: https://example.com/job1
//  2. Graphic Designer at XYZ – Sharjah Status: Suggested HR: hr@xyz.com Link: https://example.com/job2
//
//  Thanks for using ApplyDailyJobs.com.
export async function sendWhatsAppJobSummary({ to, name, jobsCount, jobsList }) {
  if (!token || !phoneId) {
    throw new Error('WhatsApp API credentials missing');
  }

  const url = `https://graph.facebook.com/v22.0/${phoneId}/messages`;

  // WhatsApp template variables cannot be empty and must not contain
  // newlines / tabs or long runs of spaces. Sanitize values before send.
  const sanitize = (value, fallback) => {
    const raw = (value != null ? String(value) : '').trim();
    const base = raw || fallback;
    return base
      .replace(/[\r\n\t]+/g, ' ') // no newlines / tabs
      .replace(/ {2,}/g, ' '); // collapse multiple spaces
  };

  const safeName = sanitize(name, 'Friend');
  const safeCount = sanitize(
    jobsCount != null && String(jobsCount).trim() !== '' ? String(jobsCount) : '',
    '0',
  );
  const safeJobsList = sanitize(jobsList, '-');

  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: jobSummaryTemplateName,
      language: { code: jobSummaryTemplateLang },
      components: [
        {
          type: 'body',
          parameters: [
					{ type: 'text', text: safeName },
					{ type: 'text', text: safeCount },
					{ type: 'text', text: safeJobsList },
          ],
        },
      ],
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    console.error('WhatsApp job summary template API error:', res.status, text);
    throw new Error(`WhatsApp job summary template API error ${res.status}: ${text}`);
  }

  const json = await res.json().catch(() => ({}));
  console.log('WhatsApp job summary template API success:', JSON.stringify(json));
  return json;
}
