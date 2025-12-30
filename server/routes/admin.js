import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth, requireAdmin } from '../services/middleware.js';

export const router = express.Router();

// All admin routes require an authenticated admin user. In local development
// you can use the special dev-admin-token together with the /api/auth/admin-login
// flow to access these endpoints.
router.use(requireAuth, requireAdmin);

async function logAdminEvent(adminId, eventType, details) {
  try {
    await pool.query(
      `INSERT INTO admin_events (admin_id, event_type, details)
       VALUES ($1, $2, $3)`,
      [adminId, eventType, details || null]
    );
  } catch (err) {
    console.error('Failed to log admin event', eventType, err);
  }
}

// Admin: list all users with status + mode + basic stats + subscription snapshot
router.get('/users', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        u.id,
        u.email,
        u.first_name,
        u.last_name,
        u.role,
        u.status,
        p.package_type,
        p.current_location,
        p.preferred_location,
        p.designation,
        p.automation_paused,
        COALESCE(a.total_applications, 0) AS total_applications,
        COALESCE(a.free_applications, 0) AS free_applications,
        COALESCE(a.paid_applications, 0) AS paid_applications,
        s.plan_name AS active_plan_name,
        s.start_date AS active_plan_start_date,
        s.end_date AS active_plan_end_date,
        s.jobs_per_day AS active_plan_jobs_per_day,
        COALESCE(s.today_paid_used, 0) AS today_paid_used
      FROM users u
      LEFT JOIN profiles p ON p.user_id = u.id
      LEFT JOIN (
        SELECT
          user_id,
          COUNT(*) AS total_applications,
          COUNT(*) FILTER (WHERE mode = 'free') AS free_applications,
          COUNT(*) FILTER (WHERE mode = 'paid') AS paid_applications
        FROM applications
        GROUP BY user_id
      ) a ON a.user_id = u.id
      LEFT JOIN (
        SELECT DISTINCT ON (s.user_id)
          s.user_id,
          p.name AS plan_name,
          s.start_date,
          s.end_date,
          p.jobs_per_day,
          COALESCE(t.count, 0) AS today_paid_used
        FROM subscriptions s
        JOIN packages p ON p.id = s.package_id
        LEFT JOIN (
          SELECT user_id, COUNT(*) AS count
          FROM applications
          WHERE mode = 'paid' AND sent_at::date = CURRENT_DATE
          GROUP BY user_id
        ) t ON t.user_id = s.user_id
        WHERE s.status = 'active'
          AND CURRENT_DATE BETWEEN s.start_date AND s.end_date
        ORDER BY s.user_id, s.start_date DESC
      ) s ON s.user_id = u.id
      WHERE u.role <> 'admin'
      ORDER BY u.created_at DESC`
    );

    res.json({ users: result.rows });
  } catch (err) {
    console.error('Admin users list error:', err);
    res.status(500).json({ message: 'Failed to load users' });
  }
});

// Admin: list available packages (for assigning plans)
router.get('/packages', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, description, jobs_per_day, duration_days, mode, price_cents, currency, is_active
       FROM packages
       WHERE is_active = TRUE
       ORDER BY mode, jobs_per_day, duration_days`
    );

    res.json({ packages: result.rows });
  } catch (err) {
    console.error('Admin list packages error:', err);
    res.status(500).json({ message: 'Failed to load packages' });
  }
});

// Admin: high-level platform stats (today + totals)
router.get('/stats', async (_req, res) => {
  try {
    const [
      { rows: appsTodayRows },
      { rows: appsTotalRows },
      { rows: jobsTodayRows },
      { rows: paymentsRows },
      { rows: usersRows },
      { rows: activePlansRows },
    ] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*) AS total,
           COUNT(*) FILTER (WHERE mode = 'free' AND channel = 'whatsapp') AS free_whatsapp,
           COUNT(*) FILTER (WHERE mode = 'paid' AND channel = 'email') AS paid_email,
           COUNT(*) FILTER (WHERE status = 'failed') AS failed
         FROM applications
         WHERE sent_at::date = CURRENT_DATE`
      ),
      pool.query(
        `SELECT
           COUNT(*) AS total,
           COUNT(*) FILTER (WHERE mode = 'free' AND channel = 'whatsapp') AS free_whatsapp,
           COUNT(*) FILTER (WHERE mode = 'paid' AND channel = 'email') AS paid_email,
           COUNT(*) FILTER (WHERE status = 'failed') AS failed
         FROM applications`
      ),
      pool.query(
        `SELECT
           COUNT(*) AS jobs_today
         FROM jobs
         WHERE created_at::date = CURRENT_DATE`
      ),
      pool.query(
        `SELECT
           COUNT(*) AS payments_count,
           COALESCE(SUM(amount_cents), 0) AS total_amount_cents
         FROM payments
         WHERE status = 'paid'`
      ),
      pool.query(
        `SELECT
           (SELECT COUNT(*) FROM users) AS total_users,
           (SELECT COUNT(*) FROM users WHERE created_at::date = CURRENT_DATE) AS new_users_today,
           (SELECT COUNT(*) FROM profiles WHERE package_type = 'paid') AS paid_mode_users,
           (SELECT COUNT(DISTINCT user_id) FROM payments WHERE status = 'paid') AS ever_paid_users`
      ),
      pool.query(
        `SELECT
           p.id,
           p.name,
           p.jobs_per_day,
           p.duration_days,
           p.price_cents,
           p.currency,
           COUNT(DISTINCT s.user_id) AS active_users
         FROM subscriptions s
         JOIN packages p ON p.id = s.package_id
         WHERE s.status = 'active'
           AND CURRENT_DATE BETWEEN s.start_date AND s.end_date
         GROUP BY p.id, p.name, p.jobs_per_day, p.duration_days, p.price_cents, p.currency
         ORDER BY p.jobs_per_day, p.duration_days`
      ),
    ]);

    const appsToday = appsTodayRows[0] || {};
    const appsTotal = appsTotalRows[0] || {};
    const jobsToday = jobsTodayRows[0] || {};
    const payments = paymentsRows[0] || {};
    const users = usersRows[0] || {};

    let activePlansTotalUsers = 0;
    let activePlansTotalAmountCents = 0;
    const activePlans = activePlansRows.map((row) => {
      const userCount = Number(row.active_users || 0);
      const priceCents = Number(row.price_cents || 0);
      activePlansTotalUsers += userCount;
      activePlansTotalAmountCents += userCount * priceCents;

      return {
        id: row.id,
        name: row.name,
        jobsPerDay: Number(row.jobs_per_day || 0),
        durationDays: Number(row.duration_days || 0),
        price: priceCents / 100,
        currency: row.currency,
        users: userCount,
      };
    });

    res.json({
      today: {
        totalApplications: Number(appsToday.total || 0),
        freeWhatsapp: Number(appsToday.free_whatsapp || 0),
        paidEmail: Number(appsToday.paid_email || 0),
        failed: Number(appsToday.failed || 0),
        jobsScraped: Number(jobsToday.jobs_today || 0),
      },
      totals: {
        totalApplications: Number(appsTotal.total || 0),
        freeWhatsapp: Number(appsTotal.free_whatsapp || 0),
        paidEmail: Number(appsTotal.paid_email || 0),
        failed: Number(appsTotal.failed || 0),
      },
      users: {
        total: Number(users.total_users || 0),
        newToday: Number(users.new_users_today || 0),
        paidMode: Number(users.paid_mode_users || 0),
        everPaid: Number(users.ever_paid_users || 0),
      },
      payments: {
        count: Number(payments.payments_count || 0),
        totalAmount: Number(payments.total_amount_cents || 0) / 100,
      },
      plans: {
        activeUsers: activePlansTotalUsers,
        activeAmount: activePlansTotalAmountCents / 100,
        breakdown: activePlans,
      },
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ message: 'Failed to load stats' });
  }
});

// Admin: daily activity timeline with configurable range (default last 30 days)
router.get('/activity', async (req, res) => {
  try {
    const { days } = req.query;
    const maxDays = Math.min(Math.max(Number(days) || 30, 1), 365);

    const [usersRes, appsRes, paymentsRes] = await Promise.all([
      pool.query(
        `SELECT created_at::date AS day, COUNT(*) AS new_users
         FROM users
         GROUP BY day
         ORDER BY day DESC
         LIMIT $1`,
        [maxDays]
      ),
      pool.query(
        `SELECT
           sent_at::date AS day,
           COUNT(*) AS total_apps,
           COUNT(*) FILTER (WHERE mode = 'free') AS free_apps,
           COUNT(*) FILTER (WHERE mode = 'paid') AS paid_apps
         FROM applications
         GROUP BY day
         ORDER BY day DESC
         LIMIT $1`,
        [maxDays]
      ),
      pool.query(
        `SELECT
           created_at::date AS day,
           COUNT(*) AS payments_count,
           COALESCE(SUM(amount_cents), 0) AS amount_cents
         FROM payments
         WHERE status = 'paid'
         GROUP BY day
         ORDER BY day DESC
         LIMIT $1`,
        [maxDays]
      ),
    ]);

    const map = new Map();

    for (const row of usersRes.rows) {
      const day = row.day.toISOString().slice(0, 10);
      const existing = map.get(day) || {};
      map.set(day, { ...existing, date: day, newUsers: Number(row.new_users || 0) });
    }

    for (const row of appsRes.rows) {
      const day = row.day.toISOString().slice(0, 10);
      const existing = map.get(day) || {};
      map.set(day, {
        ...existing,
        date: day,
        totalApps: Number(row.total_apps || 0),
        freeApps: Number(row.free_apps || 0),
        paidApps: Number(row.paid_apps || 0),
      });
    }

    for (const row of paymentsRes.rows) {
      const day = row.day.toISOString().slice(0, 10);
      const existing = map.get(day) || {};
      map.set(day, {
        ...existing,
        date: day,
        paymentsCount: Number(row.payments_count || 0),
        paymentsAmount: Number(row.amount_cents || 0) / 100,
      });
    }

    // Build a continuous timeline for the selected range, filling gaps with zeros
    const today = new Date();
    const daysArray = [];

    for (let i = maxDays - 1; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const existing = map.get(key) || {};

      daysArray.push({
        date: key,
        newUsers: Number(existing.newUsers || 0),
        totalApps: Number(existing.totalApps || 0),
        freeApps: Number(existing.freeApps || 0),
        paidApps: Number(existing.paidApps || 0),
        paymentsCount: Number(existing.paymentsCount || 0),
        paymentsAmount: Number(existing.paymentsAmount || 0),
      });
    }

    res.json({ days: daysArray });
  } catch (err) {
    console.error('Admin activity error:', err);
    res.status(500).json({ message: 'Failed to load activity' });
  }
});

// Admin: recent system/admin events
router.get('/events', async (req, res) => {
  try {
    const { limit = 50, eventType } = req.query;

    const params = [];
    const where = [];

    if (eventType && typeof eventType === 'string') {
      params.push(eventType);
      where.push(`event_type = $${params.length}`);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const sql = `SELECT id, admin_id, event_type, details, created_at
                 FROM admin_events
                 ${whereSql}
                 ORDER BY created_at DESC
                 LIMIT $${params.length + 1}`;

    params.push(Number(limit) || 50);

    const { rows } = await pool.query(sql, params);

    res.json({ events: rows });
  } catch (err) {
    console.error('Admin events error:', err);
    res.status(500).json({ message: 'Failed to load events' });
  }
});

// Admin: reset today's quota counters by deleting today's application logs
router.post('/users/:id/reset-quota', async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.userId || null;
    const { scope } = req.body || {}; // 'paid' | 'free' | 'all'

    const doPaid = !scope || scope === 'paid' || scope === 'all';
    const doFree = !scope || scope === 'free' || scope === 'all';

    let deletedPaid = 0;
    let deletedFree = 0;

    if (doPaid) {
      const paidRes = await pool.query(
        `DELETE FROM applications
         WHERE user_id = $1
           AND mode = 'paid'
           AND sent_at::date = CURRENT_DATE
         RETURNING id`,
        [id]
      );
      deletedPaid = paidRes.rowCount || 0;
    }

    if (doFree) {
      const freeRes = await pool.query(
        `DELETE FROM applications
         WHERE user_id = $1
           AND mode = 'free'
           AND channel = 'whatsapp'
           AND sent_at::date = CURRENT_DATE
         RETURNING id`,
        [id]
      );
      deletedFree = freeRes.rowCount || 0;
    }

    await logAdminEvent(adminId, 'reset_quota', {
      userId: Number(id),
      scope: scope || 'all',
      deletedPaid,
      deletedFree,
    });

    res.json({
      message: 'Today\'s quota reset',
      deletedPaid,
      deletedFree,
    });
  } catch (err) {
    console.error('Admin reset quota error:', err);
    res.status(500).json({ message: 'Failed to reset quota' });
  }
});

// Admin: assign or change a user's subscription plan
router.post('/users/:id/plan', async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.userId || null;
    const { packageId, startDate } = req.body || {};

    if (!packageId) {
      return res.status(400).json({ message: 'packageId is required' });
    }

    const pkgRes = await pool.query(
      `SELECT id, name, jobs_per_day, duration_days, mode
       FROM packages
       WHERE id = $1 AND is_active = TRUE`,
      [packageId]
    );

    if (pkgRes.rows.length === 0) {
      return res.status(404).json({ message: 'Package not found or inactive' });
    }

    const pkg = pkgRes.rows[0];

    // Expire existing active subscriptions
    await pool.query(
      `UPDATE subscriptions
       SET status = 'expired', updated_at = NOW()
       WHERE user_id = $1 AND status = 'active'`,
      [id]
    );

    // Determine start and end dates
    const start = startDate ? new Date(startDate) : new Date();
    if (Number.isNaN(start.getTime())) {
      return res.status(400).json({ message: 'Invalid startDate' });
    }

    const durationDays = Number(pkg.duration_days || 0) || 1;

    const subRes = await pool.query(
      `INSERT INTO subscriptions (user_id, package_id, start_date, end_date, status)
       VALUES ($1, $2, $3::date, ($3::date + ($4::int - 1) * INTERVAL '1 day'), 'active')
       RETURNING id, start_date, end_date`,
      [id, pkg.id, start.toISOString().slice(0, 10), durationDays]
    );

    // Keep profile mode in sync with package mode
    await pool.query(
      `UPDATE profiles
       SET package_type = $1, updated_at = NOW()
       WHERE user_id = $2`,
      [pkg.mode, id]
    );

    const subscription = {
      id: subRes.rows[0].id,
      name: pkg.name,
      jobsPerDay: pkg.jobs_per_day,
      mode: pkg.mode,
      startDate: subRes.rows[0].start_date,
      endDate: subRes.rows[0].end_date,
    };

    await logAdminEvent(adminId, 'assign_plan', {
      userId: Number(id),
      packageId: pkg.id,
      packageName: pkg.name,
      mode: pkg.mode,
      startDate: subscription.startDate,
      endDate: subscription.endDate,
    });

    res.json({ message: 'Plan updated', subscription });
  } catch (err) {
    console.error('Admin assign plan error:', err);
    res.status(500).json({ message: 'Failed to update plan' });
  }
});

// Admin: update user status (active/blocked)
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.userId || null;
    const { status } = req.body; // 'active' | 'blocked'

    if (!['active', 'blocked'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    await pool.query('UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2', [status, id]);

    await logAdminEvent(adminId, 'update_status', {
      userId: Number(id),
      status,
    });
    res.json({ message: 'Status updated' });
  } catch (err) {
    console.error('Admin update user status error:', err);
    res.status(500).json({ message: 'Failed to update status' });
  }
});

// Admin: pause or resume automation for a user (affects daily engines only)
router.patch('/users/:id/automation', async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.userId || null;
    const { paused } = req.body; // boolean

    if (typeof paused !== 'boolean') {
      return res.status(400).json({ message: 'Invalid paused flag' });
    }

    const result = await pool.query('UPDATE profiles SET automation_paused = $1, updated_at = NOW() WHERE user_id = $2 RETURNING automation_paused', [paused, id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Profile not found for user' });
    }

    const automationPaused = result.rows[0].automation_paused;

    await logAdminEvent(adminId, 'update_automation', {
      userId: Number(id),
      automation_paused: automationPaused,
    });

    res.json({ message: 'Automation updated', automation_paused: automationPaused });
  } catch (err) {
    console.error('Admin update automation error:', err);
    res.status(500).json({ message: 'Failed to update automation' });
  }
});

// Admin: delete a user (move to "trash" + hard delete account)
// Stores a snapshot in user_trash, then fully removes the user row so
// that if they sign up again later they start as a fresh user.
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.userId || null;

    // Load current user + profile snapshot for trash table
    const [userRes, profileRes] = await Promise.all([
      pool.query(
        'SELECT id, email, first_name, last_name, role, status FROM users WHERE id = $1',
        [id]
      ),
      pool.query('SELECT * FROM profiles WHERE user_id = $1', [id]),
    ]);

    const userRow = userRes.rows[0] || null;
    const profileRow = profileRes.rows[0] || null;

    // Safety guard: never allow deleting admin accounts via dashboard
    if (userRow && userRow.role === 'admin') {
      return res.status(400).json({
        message: 'Admin users cannot be deleted. Please demote or handle this account manually.',
      });
    }

    if (userRow) {
      try {
        await pool.query(
          `INSERT INTO user_trash (
             user_id,
             email,
             first_name,
             last_name,
             role,
             status,
             profile_snapshot,
             deleted_by_admin_id
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [
            userRow.id,
            userRow.email,
            userRow.first_name,
            userRow.last_name,
            userRow.role,
            userRow.status,
            profileRow ? JSON.stringify(profileRow) : null,
            adminId,
          ]
        );
      } catch (trashErr) {
        console.error('Failed to insert into user_trash:', trashErr);
      }
    }

    // Cancel any active subscriptions so billing/automation engines ignore this user
    await pool.query(
      `UPDATE subscriptions
       SET status = 'cancelled', updated_at = NOW()
       WHERE user_id = $1 AND status = 'active'`,
      [id]
    );

    // Pause automation flag on profile if it exists
    await pool.query(
      `UPDATE profiles
       SET automation_paused = TRUE, updated_at = NOW()
       WHERE user_id = $1`,
      [id]
    );

    await logAdminEvent(adminId, 'user_deleted', {
      userId: Number(id),
      byAdmin: true,
    });

    // Finally, hard delete the user record. Due to ON DELETE CASCADE
    // constraints in schema.sql, this will also remove profiles,
    // subscriptions, applications, gmail_tokens, and verification tokens.
    await pool.query('DELETE FROM users WHERE id = $1', [id]);

    res.json({ message: 'User deleted and moved to trash' });
  } catch (err) {
    console.error('Admin delete user error:', err);
    res.status(500).json({ message: 'Failed to delete user' });
  }
});
