import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth } from '../services/middleware.js';
import { revokeGmailToken, decryptToken } from '../services/gmail.js';
import { sendWhatsAppText } from '../services/whatsapp.js';

export const router = express.Router();

// Get current user profile
router.get('/me', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const userResult = await pool.query('SELECT id, email, first_name, last_name, role, status FROM users WHERE id = $1', [userId]);
    const profileResult = await pool.query('SELECT * FROM profiles WHERE user_id = $1', [userId]);

    res.json({
      user: userResult.rows[0],
      profile: profileResult.rows[0] || null,
    });
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ message: 'Failed to load profile' });
  }
});

// Update profile fields
router.put('/me/profile', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      whatsappNo,
      currentLocation,
      preferredLocation,
      designation,
      expectedSalary,
      jobType,
      resumeUrl,
      packageType,
      automationPaused,
    } = req.body;

    // Only allow switching to the Free mode from this public endpoint.
    // Paid mode is controlled by successful payments and admin tools.
    let normalizedPackageType = null;
    if (typeof packageType === 'string') {
      const lower = packageType.toLowerCase();
      if (lower === 'free') {
        normalizedPackageType = 'free';
      }
    }

    const existing = await pool.query('SELECT id FROM profiles WHERE user_id = $1', [userId]);

    if (existing.rows.length === 0) {
      await pool.query(
        'INSERT INTO profiles (user_id, whatsapp_no, current_location, preferred_location, designation, expected_salary, job_type, resume_url, package_type, automation_paused) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
        [
          userId,
          whatsappNo || null,
          currentLocation || null,
          preferredLocation || null,
          designation || null,
          expectedSalary || null,
          jobType || null,
          resumeUrl || null,
          normalizedPackageType || 'none',
          typeof automationPaused === 'boolean' ? automationPaused : false,
        ]
      );
    } else {
      await pool.query(
        'UPDATE profiles SET whatsapp_no = COALESCE($1, whatsapp_no), current_location = COALESCE($2, current_location), preferred_location = COALESCE($3, preferred_location), designation = COALESCE($4, designation), expected_salary = COALESCE($5, expected_salary), job_type = COALESCE($6, job_type), resume_url = COALESCE($7, resume_url), package_type = COALESCE($8, package_type), automation_paused = COALESCE($9, automation_paused), updated_at = NOW() WHERE user_id = $10',
        [
          whatsappNo || null,
          currentLocation || null,
          preferredLocation || null,
          designation || null,
          expectedSalary || null,
          jobType || null,
          resumeUrl || null,
          normalizedPackageType,
          typeof automationPaused === 'boolean' ? automationPaused : null,
          userId,
        ]
      );
    }

    res.json({ message: 'Profile updated' });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

// Downgrade from paid to free: cancel active subscriptions and keep only free alerts
router.post('/me/downgrade', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Cancel any active subscriptions (paid packages)
    await pool.query(
      `UPDATE subscriptions
       SET status = 'cancelled', updated_at = NOW()
       WHERE user_id = $1 AND status = 'active'`,
      [userId],
    );

    // Switch profile to free mode (alerts only)
    await pool.query(
      `UPDATE profiles
       SET package_type = 'free', updated_at = NOW()
       WHERE user_id = $1`,
      [userId],
    );

    // Optional WhatsApp notice
    try {
      const profileRes = await pool.query('SELECT whatsapp_no FROM profiles WHERE user_id = $1', [userId]);
      const profile = profileRes.rows[0];
      if (profile?.whatsapp_no) {
        const cleaned = profile.whatsapp_no.replace(/[^0-9]/g, '');
        const body = [
          'You have downgraded to Free mode on ApplyDailyJobs.',
          'Auto-apply from Gmail has been stopped.',
          'You will continue to receive WhatsApp job alerts (subject to free trial limits).',
        ].join('\n');
        await sendWhatsAppText({ to: cleaned, body });
      }
    } catch (waErr) {
      console.error('Failed to send downgrade WhatsApp notice:', waErr);
    }

    // Log downgrade for admin audit
    try {
      await pool.query(
        `INSERT INTO admin_events (admin_id, event_type, details)
         VALUES (NULL, $1, $2::jsonb)`,
        ['user_downgraded_to_free', JSON.stringify({ userId })],
      );
    } catch (logErr) {
      console.error('Failed to log downgrade event:', logErr);
    }

    res.json({ message: 'Downgraded to Free mode. Paid auto-apply has been stopped.' });
  } catch (err) {
    console.error('Downgrade error:', err);
    res.status(500).json({ message: 'Failed to downgrade to Free mode' });
  }
});

// Delete current user account and related data
router.delete('/me', requireAuth, async (req, res) => {
  const userId = req.user.userId;

  let profile = null;
  try {
    const profileRes = await pool.query('SELECT whatsapp_no FROM profiles WHERE user_id = $1', [userId]);
    profile = profileRes.rows[0] || null;
  } catch (err) {
    console.error('Error loading profile during account deletion:', err);
  }

  // Revoke Gmail OAuth token if present, but do not fail deletion on errors
  try {
    const gmailRes = await pool.query('SELECT refresh_token FROM gmail_tokens WHERE user_id = $1', [userId]);
    const stored = gmailRes.rows[0]?.refresh_token;
    const refreshToken = decryptToken(stored);
    if (refreshToken) {
      await revokeGmailToken(refreshToken);
    }
  } catch (revokeErr) {
    console.error('Error while revoking Gmail token during account deletion:', revokeErr);
  }

  // Send a final WhatsApp confirmation if we still have the number
  if (profile?.whatsapp_no) {
    try {
      const cleanedNumber = profile.whatsapp_no.replace(/[^0-9]/g, '');
      const body = [
        'Your ApplyDailyJobs account has been deleted successfully.',
        'You will no longer receive job alerts or auto-applies.',
        'If this was not you, please contact support immediately.',
      ].join('\n');

      await sendWhatsAppText({ to: cleanedNumber, body });
    } catch (waErr) {
      console.error('Failed to send account deletion WhatsApp confirmation:', waErr);
    }
  }

  // Remove dependent data first to keep things clean. Wrap each operation in
  // its own try/catch so that a missing optional table or a minor failure
  // does not block account deletion entirely.
  try {
    await pool.query('DELETE FROM applications WHERE user_id = $1', [userId]);
  } catch (err) {
    console.error('Error deleting user applications during account deletion:', err);
  }

  try {
    await pool.query('DELETE FROM gmail_tokens WHERE user_id = $1', [userId]);
  } catch (err) {
    console.error('Error deleting gmail_tokens during account deletion:', err);
  }

  try {
    await pool.query('DELETE FROM contacts WHERE user_id = $1', [userId]);
  } catch (err) {
    console.error('Error deleting contacts during account deletion:', err);
  }

  try {
    await pool.query('DELETE FROM profiles WHERE user_id = $1', [userId]);
  } catch (err) {
    console.error('Error deleting profile during account deletion:', err);
  }

  // Cancel any active subscriptions for this user
  try {
    await pool.query(
      `UPDATE subscriptions
       SET status = 'cancelled', updated_at = NOW()
       WHERE user_id = $1 AND status = 'active'`,
      [userId],
    );
  } catch (err) {
    console.error('Error cancelling subscriptions during account deletion:', err);
  }

  // Detach historical jobs from this user but keep rows for analytics
  try {
    await pool.query('UPDATE jobs SET user_id = NULL WHERE user_id = $1', [userId]);
  } catch (err) {
    console.error('Error detaching jobs during account deletion:', err);
  }

  // Finally, mark user as deleted (keeps audit history while disabling login)
  try {
    await pool.query('UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2', ['deleted', userId]);
  } catch (err) {
    console.error('Error marking user as deleted during account deletion:', err);
  }

  // Log into admin_events for audit (no admin_id for self-deletion)
  try {
    await pool.query(
      `INSERT INTO admin_events (admin_id, event_type, details)
       VALUES (NULL, $1, $2::jsonb)`,
      ['user_deleted', JSON.stringify({ userId })],
    );
  } catch (logErr) {
    console.error('Failed to log user deletion event:', logErr);
  }

  // Always respond success to the client; any internal cleanup failures are
  // logged above but should not block the user from proceeding.
  res.json({ message: 'Account deleted' });
});
