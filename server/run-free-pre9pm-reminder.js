import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { pool } from './services/db.js';
import { sendWhatsAppText } from './services/whatsapp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath, override: true });

async function runPreNinePmReminder() {
  console.log('Starting pre-9 PM reminder broadcast for free users...');

  try {
    const { rows: profiles } = await pool.query(
      `SELECT u.id AS user_id,
              u.status AS user_status,
              p.whatsapp_no,
              p.package_type
       FROM users u
       JOIN profiles p ON p.user_id = u.id
       WHERE u.status = 'active'
         AND p.whatsapp_no IS NOT NULL
         AND p.package_type = 'free'`
    );

    console.log(`Found ${profiles.length} active free users with WhatsApp numbers.`);

    const text = [
      'ApplyDailyJobs.com update',
      '',
      'Hello! This is a short test reminder from ApplyDailyJobs.com.',
      'Today at 9 PM we will send you matching job opportunities on WhatsApp.',
      'Please be ready to apply quickly when you receive them.',
      '',
      '(This is only a testing reminder message.)',
    ].join('\n');

    let sent = 0;
    for (const profile of profiles) {
      try {
        const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
        await sendWhatsAppText({
          to: cleanedNumber,
          body: text,
        });
        sent += 1;
      } catch (err) {
        console.error('Failed to send reminder to user', profile.user_id, err);
      }
    }

    console.log(`Pre-9 PM reminder broadcast complete. Sent to ${sent}/${profiles.length} users.`);
  } catch (err) {
    console.error('Failed to run pre-9 PM reminder broadcast:', err);
    throw err;
  } finally {
    await pool.end().catch(() => {});
  }
}

runPreNinePmReminder()
  .then(() => {
    console.log('Pre-9 PM reminder script finished successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Pre-9 PM reminder script failed:', err);
    process.exit(1);
  });
