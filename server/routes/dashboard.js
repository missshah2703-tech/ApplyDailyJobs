import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth } from '../services/middleware.js';

export const router = express.Router();

// User dashboard: applications + profile + stats
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const profileResult = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);
    const appsResult = await pool.query('SELECT * FROM applications WHERE user_id = $1 ORDER BY sent_at DESC LIMIT 500', [userId]);

    const statsResult = await pool.query(
      `SELECT
        COUNT(*) AS total_applications,
        COUNT(*) FILTER (WHERE mode = 'free') AS free_applications,
        COUNT(*) FILTER (WHERE mode = 'paid') AS paid_applications
      FROM applications
      WHERE user_id = $1`,
      [userId]
    );

    const stats = statsResult.rows[0];

    // Free plan: how many distinct days of WhatsApp alerts have been used
    const freeDaysResult = await pool.query(
      `SELECT COUNT(DISTINCT sent_at::date) AS days
       FROM applications
       WHERE user_id = $1
         AND mode = 'free'
         AND channel = 'whatsapp'`,
      [userId]
    );

    const freeDaysUsed = Number(freeDaysResult.rows[0]?.days || 0);
    const freeMaxDays = Number(process.env.FREE_MAX_DAYS || 10);
    const freeDaysRemaining = freeMaxDays > 0 ? Math.max(0, freeMaxDays - freeDaysUsed) : null;

    // Active subscription + today usage (for plan visibility on dashboard)
    let subscription = null;
    try {
      const subRes = await pool.query(
        `SELECT s.id,
                s.start_date,
                s.end_date,
                s.status,
                p.name,
                p.jobs_per_day,
                p.duration_days
         FROM subscriptions s
         JOIN packages p ON p.id = s.package_id
         WHERE s.user_id = $1
           AND s.status = 'active'
           AND CURRENT_DATE BETWEEN s.start_date AND s.end_date
         ORDER BY s.start_date DESC
         LIMIT 1`,
        [userId]
      );

      if (subRes.rows.length > 0) {
        const row = subRes.rows[0];

        const todayPaidRes = await pool.query(
          `SELECT COUNT(*) AS count
           FROM applications
           WHERE user_id = $1
             AND mode = 'paid'
             AND sent_at::date = CURRENT_DATE`,
          [userId]
        );

        const todayUsed = Number(todayPaidRes.rows[0]?.count || 0);
        const jobsPerDay = Number(row.jobs_per_day || 0);
        const todayRemaining = jobsPerDay > 0 ? Math.max(0, jobsPerDay - todayUsed) : null;

        // Total paid applications sent during this subscription window
        const totalPlanRes = await pool.query(
          `SELECT COUNT(*) AS count
           FROM applications
           WHERE user_id = $1
             AND mode = 'paid'
             AND sent_at::date BETWEEN $2 AND $3`,
          [userId, row.start_date, row.end_date]
        );
        const totalSent = Number(totalPlanRes.rows[0]?.count || 0);

        // Days remaining until plan end (inclusive of today)
        const durationDays = Number(row.duration_days || 0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const end = new Date(row.end_date);
        end.setHours(0, 0, 0, 0);
        const diffMs = end.getTime() - today.getTime();
        const rawDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const daysRemaining = rawDays >= 0 ? rawDays + 1 : 0;

        subscription = {
          id: row.id,
          name: row.name,
          jobsPerDay,
          startDate: row.start_date,
          endDate: row.end_date,
          durationDays: Number.isFinite(durationDays) ? durationDays : null,
          daysRemaining,
          todayUsed,
          todayRemaining,
          totalSent,
        };
      }
    } catch (subErr) {
      console.error('Dashboard subscription lookup error:', subErr);
      // Non-fatal; dashboard should still load
    }

    res.json({
      profile: profileResult.rows[0] || null,
      applications: appsResult.rows,
      stats: {
        totalApplications: Number(stats.total_applications || 0),
        freeApplications: Number(stats.free_applications || 0),
        paidApplications: Number(stats.paid_applications || 0),
        freeDaysUsed,
        freeMaxDays,
        freeDaysRemaining,
      },
      subscription,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Failed to load dashboard' });
  }
});
