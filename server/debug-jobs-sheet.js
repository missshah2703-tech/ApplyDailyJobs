import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { fetchJobsFromSheet, filterJobsByPreference } from './services/jobsSheet.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath, override: true });

async function main() {
  try {
    console.log('[debug-jobs-sheet] Using .env from:', envPath);

    const freeJobs = await fetchJobsFromSheet({ mode: 'free' });
    const paidJobs = await fetchJobsFromSheet({ mode: 'paid' });

    console.log('[debug-jobs-sheet] Jobs loaded from Google Sheet:');
    console.log('  Free tab jobs count :', Array.isArray(freeJobs) ? freeJobs.length : 0);
    console.log('  Paid tab jobs count :', Array.isArray(paidJobs) ? paidJobs.length : 0);

    if (Array.isArray(freeJobs) && freeJobs.length) {
      console.log('\n  Sample Free job:', {
        title: freeJobs[0].title,
        location: freeJobs[0].location,
        country: freeJobs[0].country,
        postedAt: freeJobs[0].postedAt,
      });

      // Debug: how many jobs match a Web Designer in Abu Dhabi profile
      const sampleMatches = filterJobsByPreference(freeJobs, {
        title: 'Web Designer',
        location: 'Abu Dhabi',
        country: 'ae',
        limit: 10,
      });

      console.log('\n  Matches for Web Designer / Abu Dhabi in Free tab:', sampleMatches.length);
      if (sampleMatches.length) {
        console.log('    First match:', {
          title: sampleMatches[0].title,
          location: sampleMatches[0].location,
          country: sampleMatches[0].country,
        });
      }
    }

    if (Array.isArray(paidJobs) && paidJobs.length) {
      console.log('\n  Sample Paid job:', {
        title: paidJobs[0].title,
        location: paidJobs[0].location,
        country: paidJobs[0].country,
        postedAt: paidJobs[0].postedAt,
      });
    }

    process.exit(0);
  } catch (err) {
    console.error('[debug-jobs-sheet] Error while fetching jobs from sheet:', err);
    process.exit(1);
  }
}

main();
