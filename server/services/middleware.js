import jwt from 'jsonwebtoken';
import { pool } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('requireAuth: missing token for', req.method, req.originalUrl);
    return res.status(401).json({ message: 'Missing auth token' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Local dev shortcut: allow the special admin token used by the
    // frontend-only admin login to access admin APIs without a real JWT.
    // This must never be accepted in production.
    if (!IS_PRODUCTION && (token === 'dev-admin-token' || authHeader.includes('dev-admin-token'))) {
      req.user = { userId: null, role: 'admin', dev: true };
      return next();
    }

    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;

    // Extra safety: ensure the user account is still active.
    // This prevents deleted/blocked users from continuing to use old tokens.
    if (payload.userId != null) {
      try {
        const result = await pool.query('SELECT status FROM users WHERE id = $1', [payload.userId]);
        if (result.rows.length === 0) {
          console.log('requireAuth: user not found for id', payload.userId);
          return res.status(401).json({ message: 'Invalid or expired token' });
        }

        const status = result.rows[0].status;
        if (status !== 'active') {
          console.log('requireAuth: user not active', payload.userId, 'status:', status);
          return res.status(403).json({ message: 'Account is not active' });
        }
      } catch (dbErr) {
        console.error('requireAuth: failed to load user status', dbErr);
        return res.status(500).json({ message: 'Auth check failed' });
      }
    }

    next();
  } catch (err) {
    console.error('Auth error:', err);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}
