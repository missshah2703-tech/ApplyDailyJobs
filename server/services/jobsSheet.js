import dotenv from 'dotenv';
import { shortenJobUrl } from './urlUtils.js';

// Allow this module to be used from scripts that don't already load .env
dotenv.config();

const DEFAULT_RANGE = 'Free!A1:Z1000';

function normalizeHeader(name) {
  return name
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// mode: 'free' | 'paid' | undefined
// If mode is provided, prefer tab-specific ranges from env
export async function fetchJobsFromSheet({ mode } = {}) {
  const sheetId = process.env.JOBS_SHEET_ID;
  const apiKey = process.env.JOBS_SHEET_API_KEY;

  let sheetRange = process.env.JOBS_SHEET_RANGE || DEFAULT_RANGE;
  if (mode === 'free' && process.env.JOBS_SHEET_FREE_RANGE) {
    sheetRange = process.env.JOBS_SHEET_FREE_RANGE;
  } else if (mode === 'paid' && process.env.JOBS_SHEET_PAID_RANGE) {
    sheetRange = process.env.JOBS_SHEET_PAID_RANGE;
  }

  console.log('[jobsSheet] Env debug at fetchJobsFromSheet:', {
    cwd: process.cwd(),
    hasSheetId: !!sheetId,
    hasApiKey: !!apiKey,
    sheetRange,
  });

  if (!sheetId || !apiKey) {
    console.log('[jobsSheet] Skipping fetch: JOBS_SHEET_ID or JOBS_SHEET_API_KEY not set', {
      sheetIdPresent: !!sheetId,
      apiKeyPresent: !!apiKey,
    });
    return [];
  }

  const range = encodeURIComponent(sheetRange);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}?key=${apiKey}`;

  try {
    console.log('[jobsSheet] Fetching jobs from Google Sheet', { range: sheetRange });
    const res = await fetch(url);

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.error('[jobsSheet] Google Sheets API error:', res.status, text);
      return [];
    }

    const data = await res.json().catch(() => ({}));
    const rows = Array.isArray(data.values) ? data.values : [];

    if (rows.length < 2) {
      console.log('[jobsSheet] No data rows found in sheet');
      return [];
    }

    const rawHeaders = rows[0];
    const headers = rawHeaders.map((h) => normalizeHeader(h));

    const jobs = rows.slice(1).map((row) => {
      const record = {};
      headers.forEach((key, idx) => {
        record[key] = row[idx] ?? '';
      });

      const title =
        record.job_title || record.title || record.role || record.position || '';
      const companyName =
        record.company || record.company_name || record.employer || '';
      const location =
        record.location || record.city || record.city_emirate || '';
      const country =
        record.country || record.country_region || record.region || '';
      const jobUrl =
        record.apply_url || record.job_url || record.link || record.url || '';
      const postedAtRaw =
        record.posted_at || record.posted_date || record.date || record.created_at || '';

      // Optional fields that some sheets provide explicitly
      const description =
        record.description ||
        record.job_description ||
        record.jd ||
        record.desc ||
        '';

      // HR email is taken directly from sheet when available. For the Paid
      // sheet, headers such as "Hr Email Id" will normalize to
      // `hr_email_id`, which we read here. No external email finder is used.
      const hrEmail =
        record.hr_email ||
        record.hr_email_id ||
        record.hr_email_address ||
        record.email ||
        record.contact_email ||
        record.recruiter_email ||
        '';

      return {
        title: title || '',
        companyName: companyName || '',
        location: location || '',
        country: country || '',
        jobUrl: jobUrl || '',
        postedAt: parseDate(postedAtRaw),
        description: description || '',
        hrEmail: hrEmail || '',
        raw: record,
      };
    });

    console.log('[jobsSheet] Normalized jobs from sheet:', jobs.length);
    return jobs;
  } catch (err) {
    console.error('[jobsSheet] Failed to fetch jobs from sheet:', err);
    return [];
  }
}

export function filterJobsByPreference(jobs, { title, location, country = 'ae', limit = 10 }) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000); // last 24 hours

  const rawTitle = (title || '').toString().trim();
  const searchTitle = rawTitle.toLowerCase();
  const titleTokens = searchTitle
    .split(/\s+/)
    .filter(Boolean);

  const preferredLocation = (location || '').toString().toLowerCase();
  const preferredCountry = (country || '').toString().toLowerCase();

  const source = Array.isArray(jobs) ? jobs.slice() : [];

  function baseFilter(job, { enforceLocation }) {
    // Country filter if country present in job
    if (preferredCountry && job.country) {
      const jobCountry = job.country.toString().toLowerCase();

      const matchesDirect = jobCountry.includes(preferredCountry);

      // Handle common UAE variants when preferredCountry is "ae" (our default)
      const isUaePreferred = preferredCountry === 'ae' || preferredCountry === 'uae';
      const matchesUaeVariant =
        isUaePreferred &&
        (jobCountry.includes('united arab emirates') ||
          jobCountry.includes('uae') ||
          jobCountry === 'ae');

      if (!matchesDirect && !matchesUaeVariant) {
        return false;
      }
    }

    // Location filter: job.location should contain preferred location when provided
    if (enforceLocation && preferredLocation) {
      const jobLoc = (job.location || '').toString().toLowerCase();
      if (!jobLoc || !jobLoc.includes(preferredLocation)) {
        return false;
      }
    }

    // Posted in last 24 hours when we have a date
    if (job.postedAt instanceof Date) {
      if (job.postedAt < cutoff) {
        return false;
      }
    }

    // Title keyword filter: at least one token should appear in job.title
    if (titleTokens.length) {
      const jobTitle = (job.title || '').toString().toLowerCase();
      const hasAnyToken = titleTokens.some((token) => jobTitle.includes(token));
      if (!hasAnyToken) {
        return false;
      }
    }

    return true;
  }

  // Pass 1: strict location + title + time + country
  let filtered = source.filter((job) => baseFilter(job, { enforceLocation: true }));

  // Pass 2: relax location, keep title (same field, any location in country)
  if (!filtered.length && preferredLocation) {
    filtered = source.filter((job) => baseFilter(job, { enforceLocation: false }));
  }

  // Score by how closely the job title matches the user's designation.
  // Exact phrase match and more tokens matched get higher scores, so
  // "Web Designer" will come before "Graphic Designer" when both match.
  const scored = filtered.map((job) => {
    const jobTitle = (job.title || '').toString().toLowerCase();
    let score = 0;

    if (searchTitle && jobTitle.includes(searchTitle)) {
      score += 10; // full phrase match
    }

    if (titleTokens.length) {
      let matchedTokens = 0;
      for (const token of titleTokens) {
        if (jobTitle.includes(token)) matchedTokens += 1;
      }
      score += matchedTokens; // more tokens matched => higher score
    }

    const time = job.postedAt instanceof Date ? job.postedAt.getTime() : 0;
    return { job, score, time };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.time - a.time; // tie-breaker: newer first
  });

  const ordered = scored.map((entry) => entry.job);

  if (limit && limit > 0) {
    return ordered.slice(0, limit);
  }

  return ordered;
}

// Remove duplicate jobs based on a combination of title, company, location and
// a canonical URL (using the same LinkedIn shortener that we show to users).
// This avoids cases where the sheet has the same job with slightly different
// tracking query strings in the URL – they will still be treated as duplicates.
export function dedupeJobs(jobs = []) {
  const seen = new Set();
  const result = [];

  for (const job of jobs) {
    const canonicalUrl = job.jobUrl ? shortenJobUrl(job.jobUrl) : '';
    const key = [job.title || '', job.companyName || '', job.location || '', canonicalUrl]
      .join('|')
      .toLowerCase();

    if (seen.has(key)) continue;
    seen.add(key);
    result.push(job);
  }

  return result;
}
