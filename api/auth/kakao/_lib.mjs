import crypto from 'node:crypto';
import { list, put } from '@vercel/blob';

export const CANONICAL_CALLBACK_URI = 'https://ksnackgames.com/api/auth/kakao/callback';
export const SESSION_COOKIE_NAME = 'ksnack_session';
export const STATE_COOKIE_NAME = 'ksnack_oauth_state';
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30일

export function getConfig() {
  return {
    restApiKey: (process.env.KAKAO_REST_API_KEY || '').trim(),
    clientSecret: (process.env.KAKAO_CLIENT_SECRET || '').trim(),
    sessionSecret: (process.env.SESSION_SECRET || '').trim(),
  };
}

export function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  try {
    const u = new URL(origin);
    if (u.protocol === 'https:') {
      if (u.hostname === 'ksnackgames.com' || u.hostname.endsWith('.ksnackgames.com')) return true;
      if (u.hostname.endsWith('-gae-do-all.vercel.app') || u.hostname === 'ksnackgames.vercel.app') return true;
    }
    if (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

export function setCors(req, res) {
  const origin = req.headers.origin;
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
}

export function sanitizeReturnTo(raw) {
  if (!raw || typeof raw !== 'string') return 'https://www.ksnackgames.com/';
  try {
    const u = new URL(raw);
    if (isAllowedOrigin(u.origin)) return u.toString();
  } catch {
    // ignore invalid URL
  }
  return 'https://www.ksnackgames.com/';
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function signToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token, secret) {
  if (!token || !secret || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getSession(req) {
  const { sessionSecret } = getConfig();
  if (!sessionSecret) return null;
  const cookies = parseCookies(req);
  return verifyToken(cookies[SESSION_COOKIE_NAME], sessionSecret);
}

export function buildCookieHeader(name, value, { domain, maxAge, sameSite = 'Lax' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'Secure', `SameSite=${sameSite}`];
  if (domain) parts.push(`Domain=${domain}`);
  if (typeof maxAge === 'number') parts.push(`Max-Age=${maxAge}`);
  return parts.join('; ');
}

export function setSessionCookies(res, token) {
  res.setHeader('Set-Cookie', [
    buildCookieHeader(SESSION_COOKIE_NAME, token, {
      domain: '.ksnackgames.com',
      maxAge: SESSION_MAX_AGE,
    }),
  ]);
}

export function clearSessionCookies(res) {
  res.setHeader('Set-Cookie', [
    buildCookieHeader(SESSION_COOKIE_NAME, '', {
      domain: '.ksnackgames.com',
      maxAge: 0,
    }),
  ]);
}

export function getUserBlobPath(kakaoId) {
  const cleanId = String(kakaoId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return `users/kakao-${cleanId}.json`;
}

export async function loadUserBlob(kakaoId) {
  if (!process.env.BLOB_READ_WRITE_TOKEN || !kakaoId) return null;
  const blobPath = getUserBlobPath(kakaoId);
  try {
    const { blobs } = await list({ prefix: blobPath, limit: 5 });
    const match = blobs.find((b) => b.pathname === blobPath);
    if (!match) return null;
    const url = new URL(match.url);
    url.searchParams.set('_t', String(Date.now()));
    const r = await fetch(url.toString(), { cache: 'no-store' });
    if (!r.ok) return null;
    const data = await r.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

export async function saveUserBlob(kakaoId, record) {
  if (!process.env.BLOB_READ_WRITE_TOKEN || !kakaoId) return record;
  const blobPath = getUserBlobPath(kakaoId);
  const payload = JSON.stringify(record);
  try {
    await put(blobPath, payload, {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
    });
  } catch {
    await put(blobPath, payload, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
    });
  }
  return record;
}
