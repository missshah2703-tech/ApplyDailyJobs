import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { sendWhatsAppText } from './services/whatsapp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath, override: true });

async function main() {
  try {
    const rawTo = process.argv[2];
    const to = rawTo ? rawTo.replace(/[^0-9]/g, '') : '';

    if (!to) {
      console.error('Usage: node server/send-test-whatsapp-text.js 971505527343');
      process.exit(1);
    }

    const body = 'Test message from ApplyDailyJobs.com - your WhatsApp integration is working! ✅';

    console.log('Sending plain text WhatsApp message to', to);

    const result = await sendWhatsAppText({ to, body });

    console.log('WhatsApp text test success:', JSON.stringify(result));
    process.exit(0);
  } catch (err) {
    console.error('WhatsApp text test failed:', err);
    process.exit(1);
  }
}

main();
