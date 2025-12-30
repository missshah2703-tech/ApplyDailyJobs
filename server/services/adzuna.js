import dotenv from 'dotenv';

dotenv.config();

const BASE_URL = 'https://api.adzuna.com/v1/api/jobs';

const appId = process.env.ADZUNA_APP_ID;
const appKey = process.env.ADZUNA_APP_KEY;
const defaultCountry = (process.env.ADZUNA_COUNTRY || 'ae').toLowerCase();

// Adzuna currently supports only a fixed list of ISO-3166 country codes.
// If we receive an unsupported code (e.g. "ae" for UAE), we fall back to
// a nearby/similar market so that test jobs still work.
const SUPPORTED_COUNTRIES = new Set([
  'at','au','be','br','ca','ch','de','es','fr','gb','in','it','mx','nl','nz','pl','sg','us','za',
]);

if (!appId || !appKey) {
  console.warn('Adzuna API credentials are not fully configured.');
}

export async function searchJobs({
  title,
  location,
  country,
  page = 1,
  resultsPerPage = 20,
}) {
  if (!appId || !appKey) {
    throw new Error('Adzuna API credentials missing');
  }

  let countryCode = (country || defaultCountry || 'gb').toLowerCase();

  if (!SUPPORTED_COUNTRIES.has(countryCode)) {
    console.warn(`Adzuna unsupported country "${countryCode}", falling back to "sg"`);
    countryCode = 'sg';
  }
  const url = new URL(`${BASE_URL}/${countryCode}/search/${page}`);

  url.searchParams.set('app_id', appId);
  url.searchParams.set('app_key', appKey);
  url.searchParams.set('results_per_page', String(resultsPerPage));

  if (title) url.searchParams.set('what', title);
  if (location) url.searchParams.set('where', location);

  const controller = new AbortController();
  const timeoutMs = Number(process.env.JOBS_API_TIMEOUT_MS || 15000);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Adzuna error ${res.status}: ${text}`);
    }

    const data = await res.json();
    const ads = Array.isArray(data.results) ? data.results : [];

    return ads.map((ad) => ({
      title: ad.title || '',
      companyName: ad.company?.display_name || '',
      location: ad.location?.display_name || '',
      jobUrl: ad.redirect_url || ad.url || '',
      raw: ad,
    }));
  } finally {
    clearTimeout(timeout);
  }
}
