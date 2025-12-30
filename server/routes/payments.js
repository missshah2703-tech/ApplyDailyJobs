import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth } from '../services/middleware.js';

export const router = express.Router();

// Record a successful payment and activate a subscription
router.post('/record', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      gateway,
      paymentId,
      orderId,
      amount,
      currency = 'AED',
      subscription,
      ...rest
    } = req.body || {};

    if (!subscription || !amount) {
      return res.status(400).json({ message: 'subscription and amount are required' });
    }

    const [billingPeriodRaw, dailyLimitRaw] = String(subscription).split('-');
    const billingPeriod = (billingPeriodRaw || '').toLowerCase();
    const jobsPerDay = parseInt(dailyLimitRaw || '0', 10);

    if (!['weekly', 'monthly'].includes(billingPeriod) || !jobsPerDay || jobsPerDay <= 0) {
      return res.status(400).json({ message: 'Invalid subscription format' });
    }

    const durationDays = billingPeriod === 'weekly' ? 7 : 30;
    const packageName = `AutoApply ${jobsPerDay}/day (${billingPeriod})`;

    // Ensure a matching package record exists (idempotent)
    let packageId;
    const existingPkg = await pool.query(
      `SELECT id FROM packages
       WHERE name = $1 AND jobs_per_day = $2 AND duration_days = $3 AND mode = 'paid'
       LIMIT 1`,
      [packageName, jobsPerDay, durationDays]
    );

    if (existingPkg.rows.length > 0) {
      packageId = existingPkg.rows[0].id;
    } else {
      const insertPkg = await pool.query(
        `INSERT INTO packages (name, description, jobs_per_day, duration_days, mode, price_cents, currency, is_active)
         VALUES ($1, $2, $3, $4, 'paid', $5, $6, TRUE)
         RETURNING id`,
        [
          packageName,
          `Auto-apply ${jobsPerDay} jobs per day, ${billingPeriod} billing`,
          jobsPerDay,
          durationDays,
          Math.round(Number(amount) * 100),
          currency,
        ]
      );
      packageId = insertPkg.rows[0].id;
    }

    // Record payment for audit/logs (best-effort)
    try {
      await pool.query(
        `INSERT INTO payments (user_id, provider, amount_cents, currency, status, transaction_id, raw_payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          userId,
          gateway || 'unknown',
          Math.round(Number(amount) * 100),
          currency,
          'paid',
          paymentId || orderId || null,
          rest || null,
        ]
      );
    } catch (payErr) {
      console.error('Failed to log payment:', payErr);
      // Do not fail the main flow if payment logging fails
    }

    // Expire any existing active subscriptions
    await pool.query(
      `UPDATE subscriptions
       SET status = 'expired', updated_at = NOW()
       WHERE user_id = $1 AND status = 'active'`,
      [userId]
    );

    // Create new active subscription
    const subResult = await pool.query(
      `INSERT INTO subscriptions (user_id, package_id, start_date, end_date, status)
       VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + ($3::int - 1) * INTERVAL '1 day', 'active')
       RETURNING id, start_date, end_date`,
      [userId, packageId, durationDays]
    );

    // Keep profile mode in sync: a successful payment activates Paid mode
    try {
      await pool.query(
        `UPDATE profiles
         SET package_type = 'paid', updated_at = NOW()
         WHERE user_id = $1`,
        [userId],
      );
    } catch (profileErr) {
      console.error('Failed to update profile package_type to paid after payment:', profileErr);
      // Do not fail the main flow if this best-effort sync fails
    }

    res.json({
      message: 'Subscription activated',
      subscriptionId: subResult.rows[0].id,
      startDate: subResult.rows[0].start_date,
      endDate: subResult.rows[0].end_date,
    });
  } catch (err) {
    console.error('Record payment/subscription error:', err);
    res.status(500).json({ message: 'Failed to activate subscription' });
  }
});
