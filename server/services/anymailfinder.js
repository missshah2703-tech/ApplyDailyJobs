import dotenv from 'dotenv';

dotenv.config();

const API_BASE = 'https://api.anymailfinder.com';
const apiKey = process.env.ANYMAILFINDER_API_KEY;

if (!apiKey) {
  console.warn('Anymail Finder API key is not configured.');
}

export async function findCompanyEmails({ domain, companyName }) {
  if (!apiKey) {
    throw new Error('Anymail Finder API key missing');
  }

  if (!domain && !companyName) {
    throw new Error('Either domain or companyName is required');
  }

  const url = `${API_BASE}/v5.1/find-email/company`;

  const body = {};
  if (domain) body.domain = domain;
  if (companyName) body.company_name = companyName;

  const controller = new AbortController();
  const timeoutMs = Number(process.env.ANYMAILFINDER_TIMEOUT_MS || 180000);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Anymail Finder error ${res.status}: ${text}`);
    }

    const data = await res.json();

    const validEmails = Array.isArray(data.valid_emails) ? data.valid_emails : [];
    const emails = Array.isArray(data.emails) ? data.emails : [];

    let primaryEmail = null;
    if (validEmails.length > 0 && data.email_status === 'valid') {
      primaryEmail = validEmails[0];
    } else if (emails.length > 0) {
      primaryEmail = emails[0];
    }

    return {
      emailStatus: data.email_status || null,
      emails,
      validEmails,
      primaryEmail,
      raw: data,
    };
  } finally {
    clearTimeout(timeout);
  }
}
