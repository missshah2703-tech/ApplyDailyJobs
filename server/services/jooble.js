import dotenv from 'dotenv';

dotenv.config();

const JOOBLE_API_KEY = process.env.JOOBLE_API_KEY;
const JOOBLE_BASE_URL = 'https://jooble.org/api';

if (!JOOBLE_API_KEY) {
  console.warn('Jooble API key (JOOBLE_API_KEY) is not configured. Jooble search will be disabled.');
}

/**
 * Search jobs via Jooble API (focused on UAE usage for now).
 * Returns the same normalized shape as Adzuna's searchJobs service.
 */
export async function searchJobsFromJooble({
  title,
  location,
  country = 'ae',
  resultsPerPage = 20,
}) {
  if (!JOOBLE_API_KEY) {
    console.log('Jooble search skipped: JOOBLE_API_KEY not set');
    return [];
  }

  const url = `${JOOBLE_BASE_URL}/${JOOBLE_API_KEY}`;

  // Jooble expects a JSON body with at least keywords + location.
  const body = {
    keywords: title || '',
    location:
      location ||
      (country && country.toLowerCase() === 'ae'
        ? 'United Arab Emirates'
        : ''),
  };

  try {
    console.log('Jooble search start', { title, location: body.location, country, resultsPerPage });
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.error('Jooble API error:', res.status, text);
      return [];
    }

    const data = await res.json().catch(() => ({}));

    const list = Array.isArray(data.jobs)
      ? data.jobs
      : Array.isArray(data) // fallback in case API returns array directly
      ? data
      : [];
    console.log('Jooble search success, raw jobs count:', Array.isArray(list) ? list.length : 0);

    return list.slice(0, resultsPerPage).map((job) => ({
      title: job.title || '',
      companyName: job.company || job.companyName || '',
      location: job.location || job.city || '',
      jobUrl: job.link || job.url || '',
      raw: job,
    }));
  } catch (err) {
    console.error('Jooble API request failed:', err);
    return [];
  }
}
