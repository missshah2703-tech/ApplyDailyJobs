import express from 'express';
import { pool } from '../services/db.js';
import { requireAuth } from '../services/middleware.js';
import { findCompanyEmails } from '../services/anymailfinder.js';

export const router = express.Router();

// List recent discovered jobs for the current user
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      `SELECT id, source, external_id, title, company_name, location, job_url, status, created_at
       FROM jobs
       WHERE user_id = $1 OR user_id IS NULL
       ORDER BY created_at DESC
       LIMIT 200`,
      [userId]
    );

    res.json({ jobs: result.rows });
  } catch (err) {
    console.error('Jobs list error:', err);
    res.status(500).json({ message: 'Failed to load jobs' });
  }
});

// Import jobs discovered by an external tool or manual process
router.post('/import', requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { jobs } = req.body || {};

    if (!Array.isArray(jobs) || jobs.length === 0) {
      return res.status(400).json({ message: 'jobs array is required' });
    }

    const values = [];
    const params = [];
    let paramIndex = 1;

    for (const job of jobs) {
      const source = job.source || 'custom';
      const title = job.title;

      if (!title) continue;

      const externalId = job.externalId || null;
      const companyName = job.companyName || null;
      const location = job.location || null;
      const jobUrl = job.jobUrl || null;
      const rawPayload = job.rawPayload || null;

      // (user_id, source, external_id, title, company_name, location, job_url, raw_payload)
      params.push(userId, source, externalId, title, companyName, location, jobUrl, rawPayload);
      values.push(
        `($${paramIndex}, $${paramIndex + 1}, $${paramIndex + 2}, $${paramIndex + 3}, $${paramIndex + 4}, $${paramIndex + 5}, $${paramIndex + 6}, $${paramIndex + 7})`
      );
      paramIndex += 8;
    }

    if (values.length === 0) {
      return res.status(400).json({ message: 'No valid jobs to import' });
    }

    await pool.query(
      `INSERT INTO jobs (user_id, source, external_id, title, company_name, location, job_url, raw_payload)
       VALUES ${values.join(',')}`,
      params
    );

    res.json({ message: 'Jobs imported', count: values.length });
  } catch (err) {
    console.error('Jobs import error:', err);
    res.status(500).json({ message: 'Failed to import jobs' });
  }
});

// Find HR/decision maker email for a company using Anymail Finder
router.post('/hr-email', requireAuth, async (req, res) => {
  try {
    const { companyName, domain, jobUrl } = req.body || {};

    let finalDomain = domain || null;

    if (!finalDomain && jobUrl) {
      try {
        const url = new URL(jobUrl);
        finalDomain = url.hostname.replace(/^www\./, '');
      } catch {
        // ignore invalid URL, we'll rely on companyName if present
      }
    }

    if (!finalDomain && !companyName) {
      return res.status(400).json({ message: 'Either domain, jobUrl, or companyName is required' });
    }

    const result = await findCompanyEmails({
      domain: finalDomain || undefined,
      companyName: companyName || undefined,
    });

    if (!result.primaryEmail) {
      return res.status(200).json({
        message: 'No primary email found for this company.',
        emailStatus: result.emailStatus,
        emails: result.emails,
        validEmails: result.validEmails,
      });
    }

    res.json({
      primaryEmail: result.primaryEmail,
      emailStatus: result.emailStatus,
      emails: result.emails,
      validEmails: result.validEmails,
    });
  } catch (err) {
    console.error('HR email lookup error:', err);
    res.status(500).json({ message: 'Failed to find HR email', error: err.message });
  }
});
