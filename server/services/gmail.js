import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { google } from 'googleapis';

// Always load .env from project root (two levels up from /server/services),
// so Gmail env vars are available no matter the working directory.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '..', '.env');
dotenv.config({ path: envPath, override: false });

// Fallback: also read the .env file directly and extract Gmail-specific keys,
// in case process.env is not populated as expected.
let gmailEnvCache = null;

function loadGmailEnvDirect() {
  if (gmailEnvCache) return gmailEnvCache;

  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    const lines = raw.split(/\r?\n/);
    const out = {};

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const value = trimmed.slice(idx + 1).trim();
      if (key === 'GOOGLE_CLIENT_ID' || key === 'GOOGLE_CLIENT_SECRET' || key === 'GOOGLE_REDIRECT_URI') {
        out[key] = value;
      }
    }

    gmailEnvCache = out;
    return out;
  } catch (err) {
    console.warn('Failed to read .env for Gmail config:', err);
    return {};
  }
}

// Encryption helpers for storing Gmail tokens at rest
// Uses AES-256-GCM with a key derived from GMAIL_TOKEN_ENCRYPTION_KEY (or falls back to plain text if not set).

const RAW_ENCRYPTION_KEY = process.env.GMAIL_TOKEN_ENCRYPTION_KEY || '';
const HAS_ENCRYPTION_KEY = !!RAW_ENCRYPTION_KEY;

function getAesKey() {
  // Derive a 32-byte key from the provided secret using SHA-256
  return crypto.createHash('sha256').update(RAW_ENCRYPTION_KEY).digest();
}

export function encryptToken(value) {
  if (!value) return value;
  if (!HAS_ENCRYPTION_KEY) return value; // backward compatible: no-op if key not configured

  try {
    const key = getAesKey();
    const iv = crypto.randomBytes(12); // GCM recommended IV length
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    const payload = [
      iv.toString('base64'),
      authTag.toString('base64'),
      encrypted.toString('base64'),
    ].join(':');

    return `enc:${payload}`;
  } catch (err) {
    console.error('Failed to encrypt Gmail token, storing as plain text:', err);
    return value;
  }
}

export function decryptToken(stored) {
  if (!stored) return stored;
  if (!HAS_ENCRYPTION_KEY) return stored;
  if (!String(stored).startsWith('enc:')) return stored; // legacy plain text

  try {
    const key = getAesKey();
    const raw = String(stored).slice(4); // remove 'enc:'
    const [ivB64, tagB64, dataB64] = raw.split(':');
    if (!ivB64 || !tagB64 || !dataB64) return stored;

    const iv = Buffer.from(ivB64, 'base64');
    const authTag = Buffer.from(tagB64, 'base64');
    const encrypted = Buffer.from(dataB64, 'base64');

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch (err) {
    console.error('Failed to decrypt Gmail token, returning stored value as-is:', err);
    return stored;
  }
}

export function createOAuthClient() {
  // Prefer process.env, but also fall back to reading .env directly.
  const direct = loadGmailEnvDirect();

  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || direct.GOOGLE_CLIENT_ID;
  const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || direct.GOOGLE_CLIENT_SECRET;
  const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || direct.GOOGLE_REDIRECT_URI;

  console.log('Gmail env values in createOAuthClient:', {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET_SET: !!GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
  });

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    console.warn('Gmail OAuth env vars are not fully set. GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI needed for Gmail auto-apply.');
    throw new Error('Missing Gmail OAuth env vars');
  }

  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
  );
}

export function getGmailClient(tokens) {
  const oAuth2Client = createOAuthClient();
  oAuth2Client.setCredentials(tokens);
  return google.gmail({ version: 'v1', auth: oAuth2Client });
}

export async function revokeGmailToken(refreshToken) {
  if (!refreshToken) return;

  try {
    const oAuth2Client = createOAuthClient();
    await oAuth2Client.revokeToken(refreshToken);
    console.log('Successfully revoked Gmail token');
  } catch (err) {
    console.error('Failed to revoke Gmail token:', err?.message || err);
  }
}
