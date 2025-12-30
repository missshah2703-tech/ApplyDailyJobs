import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { pool } from '../services/db.js';
import { sendMail } from '../services/mailer.js';

export const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getClientOrigin() {
  return process.env.CLIENT_ORIGIN || 'http://localhost:5173';
}

// Signup via email form (manual, not Google)
// Creates a pending user and sends a magic-link email to complete signup.
router.post('/signup', async (req, res) => {
  try {
    console.log('Signup request received', { body: req.body });
    const { email, firstName, lastName } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const existing = await pool.query('SELECT id, status, first_name, last_name FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      const user = existing.rows[0];
      if (user.status === 'active') {
        return res.status(409).json({ message: 'Email already registered. Please login instead.' });
      }
      // User exists but is not active yet (e.g. pending). Regenerate a magic link
      // and resend the email instead of treating it as an error.

      const magicToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

      // Invalidate any previous tokens for this user
      await pool.query(
        'DELETE FROM email_verification_tokens WHERE user_id = $1',
        [user.id]
      );

      await pool.query(
        'INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [user.id, magicToken, expiresAt]
      );

      const magicLink = `${getClientOrigin()}/magic-login?token=${magicToken}`;

      try {
          console.log('About to resend signup magic-link email', { to: email, magicLink });
        await sendMail({
          to: email,
          subject: 'Complete your ApplyDailyJobs.com signup',
          html: `
            <p>Hi ${user.first_name || firstName || ''},</p>
            <p>Thanks for signing up with <strong>ApplyDailyJobs.com</strong>.</p>
            <p>Click the button below to verify your email, create your password, and log in:</p>
            <p style="margin: 24px 0;">
              <a href="${magicLink}" style="display:inline-block;padding:10px 18px;background:#0ea5e9;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:600;">Complete Signup</a>
            </p>
            <p>Or copy and paste this link in your browser:</p>
            <p style="font-size:12px;color:#64748b;word-break:break-all;">${magicLink}</p>
            <p style="font-size:12px;color:#64748b;">If you did not request this, you can safely ignore this email.</p>
          `,
        });
      } catch (mailErr) {
        console.error('Failed to resend signup magic-link email:', mailErr);
      }

      return res.status(200).json({
        success: true,
        message: 'Signup already started earlier. We\'ve sent you a fresh link to complete your registration.',
      });
    }

    // Generate a random internal password; user will set their own after clicking
    // the magic link and completing signup.
    const randomPassword = crypto.randomBytes(16).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, 10);

    const userResult = await pool.query(
      'INSERT INTO users (email, password_hash, first_name, last_name, role, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, first_name, last_name, role',
      [email, passwordHash, firstName || null, lastName || null, 'user', 'pending']
    );

    const user = userResult.rows[0];

    // Create an empty profile with neutral package_type ('none').
    // Actual selection happens later on Choose Mode / profile forms.
    await pool.query(
      'INSERT INTO profiles (user_id, package_type) VALUES ($1, $2)',
      [user.id, 'none']
    );

    // Create a one-time verification / magic-link token
    const magicToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

    await pool.query(
      'INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
      [user.id, magicToken, expiresAt]
    );

    const magicLink = `${getClientOrigin()}/magic-login?token=${magicToken}`;

    try {
        console.log('About to send initial signup magic-link email', { to: email, magicLink });
      await sendMail({
        to: email,
        subject: 'Complete your ApplyDailyJobs.com signup',
        html: `
          <p>Hi ${firstName || ''},</p>
          <p>Thanks for signing up with <strong>ApplyDailyJobs.com</strong>.</p>
          <p>Click the button below to verify your email, create your password, and log in:</p>
          <p style="margin: 24px 0;">
            <a href="${magicLink}" style="display:inline-block;padding:10px 18px;background:#0ea5e9;color:#ffffff;text-decoration:none;border-radius:999px;font-weight:600;">Complete Signup</a>
          </p>
          <p>Or copy and paste this link in your browser:</p>
          <p style="font-size:12px;color:#64748b;word-break:break-all;">${magicLink}</p>
          <p style="font-size:12px;color:#64748b;">If you did not request this, you can safely ignore this email.</p>
        `,
      });
    } catch (mailErr) {
      console.error('Failed to send signup magic-link email:', mailErr);
      // Do not leak internal error details to the client.
    }

    res.status(201).json({
      success: true,
      message: 'Signup started. Please check your email to complete registration.',
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Signup failed', detail: err.message || String(err) });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('Login attempt for', email);

    // Fixed admin login: always allow this credential and ensure
    // there is an active admin user + profile for it.
    if (email === 'admin@applydailyjobs.com' && password === 'Admin123!') {
      try {
        console.log('Fixed admin login branch hit');

        const passwordHash = await bcrypt.hash('Admin123!', 10);

        let userRow;
        const existing = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

        if (existing.rows.length === 0) {
          const insertRes = await pool.query(
            'INSERT INTO users (email, password_hash, first_name, last_name, role, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [email, passwordHash, 'Admin', 'User', 'admin', 'active']
          );
          userRow = insertRes.rows[0];
        } else {
          userRow = existing.rows[0];

          if (userRow.role !== 'admin' || userRow.status !== 'active' || !userRow.password_hash) {
            const updateRes = await pool.query(
              'UPDATE users SET role = $1, status = $2, password_hash = $3, updated_at = NOW() WHERE id = $4 RETURNING *',
              ['admin', 'active', passwordHash, userRow.id]
            );
            userRow = updateRes.rows[0];
          }
        }

        // Ensure a profile exists for this admin user
        await pool.query(
          'INSERT INTO profiles (user_id, package_type) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING',
          [userRow.id, 'none']
        );

        const token = jwt.sign({ userId: userRow.id, role: userRow.role }, JWT_SECRET, { expiresIn: '7d' });

        return res.json({
          success: true,
          token,
          user: {
            id: userRow.id,
            email: userRow.email,
            firstName: userRow.first_name,
            lastName: userRow.last_name,
            role: userRow.role,
          },
        });
      } catch (adminErr) {
        console.error('Fixed admin login error:', adminErr);
        return res.status(500).json({ message: 'Login failed' });
      }
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
      console.log('No user found for email', email);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.password_hash) {
      console.log('User has no password hash (likely Google-only account)', email);
      return res.status(401).json({ message: 'Please sign in with Google for this account' });
    }

    // Normal users: use bcrypt comparison
    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      console.log('Password mismatch for', email);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status !== 'active') {
      console.log('User not active', email, 'status:', user.status);
      return res.status(403).json({ message: 'Account is not active' });
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    // Frontend expects a `success: true` flag on successful login
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Login failed' });
  }
});

// Google login / signup (upsert by email)
// For brand new Google users we also create a one-time password setup token
// so they can immediately set a manual password via the existing magic-link
// flow (no email needed, frontend redirects them directly).
router.post('/google', async (req, res) => {
  try {
    const { email, firstName, lastName } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    let userRow;
    let isNewUser = false;
    let passwordSetupToken = null;

    const existing = await pool.query(
      'SELECT id, email, first_name, last_name, role, status FROM users WHERE email = $1',
      [email]
    );

    if (existing.rows.length > 0) {
      userRow = existing.rows[0];

      if (userRow.status !== 'active') {
        console.log('Google auth blocked for non-active user', email, 'status:', userRow.status);
        return res.status(403).json({ message: 'Account is not active' });
      }
    } else {
      const randomPassword = crypto.randomBytes(16).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 10);

      const insertUser = await pool.query(
        'INSERT INTO users (email, password_hash, first_name, last_name, role, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, first_name, last_name, role, status',
        [email, passwordHash, firstName || null, lastName || null, 'user', 'active']
      );

      userRow = insertUser.rows[0];
      isNewUser = true;

      await pool.query(
        'INSERT INTO profiles (user_id, package_type) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING',
        [userRow.id, 'none']
      );

      // Create a short-lived password setup token reusing the same table
      // as email magic links, but without sending any email. Frontend will
      // redirect the user to /magic-login?token=...
      const magicToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

      await pool.query(
        'INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [userRow.id, magicToken, expiresAt]
      );

      passwordSetupToken = magicToken;
    }

    const token = jwt.sign({ userId: userRow.id, role: userRow.role }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: userRow.id,
        email: userRow.email,
        firstName: userRow.first_name,
        lastName: userRow.last_name,
        role: userRow.role,
      },
      isNewUser,
      passwordSetupToken,
    });
  } catch (err) {
    console.error('Google auth error:', err);
    res.status(500).json({ message: 'Google auth failed' });
  }
});

// Complete signup via magic link: set password and activate account
router.post('/complete-magic-link', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: 'Token and password are required' });
    }

    const tokenRes = await pool.query(
      'SELECT * FROM email_verification_tokens WHERE token = $1 LIMIT 1',
      [token]
    );

    const tokenRow = tokenRes.rows[0];

    if (!tokenRow) {
      return res.status(400).json({ message: 'Invalid or expired link' });
    }

    if (tokenRow.used) {
      return res.status(400).json({ message: 'This link has already been used' });
    }

    if (new Date(tokenRow.expires_at) < new Date()) {
      return res.status(400).json({ message: 'This link has expired' });
    }

    const userRes = await pool.query(
      'SELECT id, email, first_name, last_name, role, status FROM users WHERE id = $1',
      [tokenRow.user_id]
    );

    const user = userRes.rows[0];

    if (!user) {
      return res.status(400).json({ message: 'User account not found' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await pool.query(
      'UPDATE users SET password_hash = $1, status = $2, updated_at = NOW() WHERE id = $3',
      [passwordHash, 'active', user.id]
    );

    await pool.query(
      'UPDATE email_verification_tokens SET used = TRUE, used_at = NOW() WHERE id = $1',
      [tokenRow.id]
    );

    const jwtToken = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({
      success: true,
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Complete magic-link error:', err);
    res.status(500).json({ message: 'Failed to complete signup' });
  }
});
