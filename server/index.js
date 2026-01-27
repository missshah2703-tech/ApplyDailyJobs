import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { router as authRouter } from './routes/auth.js';
import { router as userRouter } from './routes/users.js';
import { router as adminRouter } from './routes/admin.js';
import { router as dashboardRouter } from './routes/dashboard.js';
import { router as contactRouter } from './routes/contacts.js';
import { router as gmailRouter } from './routes/gmail.js';
import { router as paymentsRouter } from './routes/payments.js';
import { router as jobsRouter } from './routes/jobs.js';
import { router as freeTestRouter } from './routes/free-test.js';
import { router as paidTestRouter } from './routes/paid-test.js';
import { router as chatRouter } from './routes/chat.js';

// Resolve project root (one level up from /server) and load .env from there,
// regardless of the directory where `node` is started.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');
dotenv.config({ path: envPath, override: true });

// Extra debug: confirm which .env file is being read and
// whether it contains the Google Sheets keys.
try {
  const dotenvFile = fs.readFileSync(envPath, 'utf8');
  console.log('[server] Using .env at:', envPath);
  console.log('[server] .env contains JOBS_SHEET_ID key:', /JOBS_SHEET_ID\s*=/.test(dotenvFile));
  console.log('[server] .env contains JOBS_SHEET_API_KEY key:', /JOBS_SHEET_API_KEY\s*=/.test(dotenvFile));
} catch (e) {
  console.log('[server] Failed to read .env at', envPath, e?.message);
}

const app = express();
const PORT = process.env.PORT || 5000;

// Debug: log presence of Google Sheets and OpenAI env variables
console.log('[server] JOBS_SHEET_ID present:', !!process.env.JOBS_SHEET_ID);
console.log('[server] JOBS_SHEET_API_KEY present:', !!process.env.JOBS_SHEET_API_KEY);
console.log('[server] JOBS_SHEET_RANGE:', process.env.JOBS_SHEET_RANGE);
console.log('[server] OPENAI_API_KEY present:', !!process.env.OPENAI_API_KEY);

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const SECONDARY_ORIGIN = process.env.CLIENT_ORIGIN_2 || null;
const allowedOrigins = [CLIENT_ORIGIN, SECONDARY_ORIGIN, 'http://localhost:5173', 'http://localhost:8081', 'http://localhost:8082'].filter(Boolean);

console.log('Allowed CORS origins:', allowedOrigins);

// Manual CORS middleware for local + production frontends
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE');
    return res.sendStatus(204);
  }

  next();
});

// Simple request logger for debugging admin dashboard issues in local dev
app.use((req, _res, next) => {
  console.log('REQ', req.method, req.url);
  next();
});
app.use(express.json({ limit: '20mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// WhatsApp Cloud API webhook verification (GET) and event receiver (POST)
// Callback URL (for Meta): https://YOUR_DOMAIN/webhook/whatsapp
app.get('/webhook/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log('[whatsapp-webhook] Verification successful');
    return res.status(200).send(challenge);
  }

  console.warn('[whatsapp-webhook] Verification failed');
  return res.sendStatus(403);
});

app.post('/webhook/whatsapp', (req, res) => {
  try {
    console.log('[whatsapp-webhook] Incoming event:', JSON.stringify(req.body, null, 2));
  } catch (e) {
    console.log('[whatsapp-webhook] Incoming event (non-JSON-loggable)');
  }

  // Always respond 200 quickly so Meta considers the delivery successful
  res.sendStatus(200);
});

app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/admin', adminRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/contacts', contactRouter);
app.use('/api/gmail', gmailRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/free', freeTestRouter);
app.use('/api/paid', paidTestRouter);
app.use('/api/chat', chatRouter);

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
