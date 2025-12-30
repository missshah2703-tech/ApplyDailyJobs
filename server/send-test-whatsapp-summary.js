import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { sendWhatsAppJobSummary } from './services/whatsapp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath, override: true });

async function main() {
  try {
  console.log('Loaded TEST_WHATSAPP_TO from env as:', process.env.TEST_WHATSAPP_TO);
  const rawTo = process.env.TEST_WHATSAPP_TO || process.argv[2];
  const to = rawTo ? rawTo.replace(/[^0-9]/g, '') : '';

  if (!to) {
    console.error('Please set TEST_WHATSAPP_TO in your .env file (e.g. 91XXXXXXXXXX) or pass the number as an argument: node server/send-test-whatsapp-summary.js 91XXXXXXXXXX');
    process.exit(1);
  }

    const name = 'Juned';
    const jobsCount = 2;
    const jobsList = [
      '1. Web Developer at ABC Ltd – Dubai Status: Applied ✅ HR: hr@abc.com Link: https://example.com/job1',
      '2. Graphic Designer at XYZ – Sharjah Status: Suggested HR: hr@xyz.com Link: https://example.com/job2',
    ].join('\n');

    console.log('Sending test WhatsApp job_summary to', to);

    const result = await sendWhatsAppJobSummary({
      to,
      name,
      jobsCount,
      jobsList,
    });

    console.log('WhatsApp job_summary test success:', JSON.stringify(result));
    process.exit(0);
  } catch (err) {
    console.error('WhatsApp job_summary test failed:', err);
    process.exit(1);
  }
}

main();
