import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { runFreeDailyJobs } from './run-free-daily.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath, override: true });

function getTodayNinePmDelayMs() {
  const now = new Date();
  const target = new Date();
  target.setHours(21, 0, 0, 0); // 9:00 PM local time

  if (now >= target) {
    // If it's already past 9 PM, run immediately
    return 0;
  }

  return target.getTime() - now.getTime();
}

async function main() {
  const delayMs = getTodayNinePmDelayMs();
  const minutes = Math.round(delayMs / 60000);

  if (delayMs <= 0) {
    console.log('[free-9pm] It is already past 9 PM, running daily jobs immediately.');
    await runFreeDailyJobs();
    return;
  }

  console.log('[free-9pm] Daily free jobs will run at 9 PM today. Waiting ~', minutes, 'minutes.');

  setTimeout(async () => {
    try {
      console.log('[free-9pm] 9 PM reached, starting daily free WhatsApp job run...');
      await runFreeDailyJobs();
      console.log('[free-9pm] Daily free jobs completed.');
      process.exit(0);
    } catch (err) {
      console.error('[free-9pm] Daily free jobs failed:', err);
      process.exit(1);
    }
  }, delayMs);
}

main().catch((err) => {
  console.error('[free-9pm] Scheduler failed before start:', err);
  process.exit(1);
});
