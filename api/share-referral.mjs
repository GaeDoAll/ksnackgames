import crypto from 'node:crypto';
import { list, put } from '@vercel/blob';

const BLOB_PATH = 'portal/share-referrals-v1.json';
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAILY_REF_CAP = 10;
const MAX_VISITOR_HISTORY = 5000;

let memoryStore = null;

function getKstNow(date = new Date()) {
  return new Date(date.getTime() + KST_OFFSET_MS);
}

function getKstDateKey(date = new Date()) {
  return getKstNow(date).toISOString().slice(0, 10);
}

function isHotTimeKst(date = new Date()) {
  const kst = getKstNow(date);
  const day = kst.getUTCDay(); // 0=Sun, 6=Sat
  if (day === 0 || day === 6) return false;
  const mins = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  const isLunch = mins >= 12 * 60 && mins <= 13 * 60 + 30;
  const isEvening = mins >= 18 * 60 && mins <= 20 * 60;
  return isLunch || isEvening;
}

function sanitizeId(s, maxLen = 48) {
  return String(s || '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, maxLen);
}

function getIpHash(req, dateKey) {
  const fwd = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '';
  const ip = String(Array.isArray(fwd) ? fwd[0] : fwd).split(',')[0].trim() || 'unknown';
  return crypto.createHash('sha256').update(`${ip}:${dateKey}`).digest('hex').slice(0, 16);
}

function createEmptyStore(dateKst = getKstDateKey()) {
  return {
    version: 1,
    dateKst,
    pending: {},     // { [refId]: { count, score, tickets } }
    dailyCounts: {}, // { [refId]: number }
    ipCounts: {},    // { [ipHash]: number }
    totals: {},      // { [refId]: number }
    visitors: [],    // recent visitorIds that already triggered a referral
    updatedAt: new Date().toISOString(),
  };
}

async function loadStore() {
  const today = getKstDateKey();
  let store = null;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { blobs } = await list({ prefix: BLOB_PATH, limit: 1 });
      if (blobs && blobs.length > 0) {
        const res = await fetch(blobs[0].url, { cache: 'no-store' });
        if (res.ok) store = await res.json();
      }
    } catch (_) {}
  }
  if (!store && memoryStore) store = memoryStore;
  if (!store || typeof store !== 'object') store = createEmptyStore(today);

  if (store.dateKst !== today) {
    store.dateKst = today;
    store.dailyCounts = {};
    store.ipCounts = {};
  }
  if (!store.pending || typeof store.pending !== 'object') store.pending = {};
  if (!store.dailyCounts || typeof store.dailyCounts !== 'object') store.dailyCounts = {};
  if (!store.ipCounts || typeof store.ipCounts !== 'object') store.ipCounts = {};
  if (!store.totals || typeof store.totals !== 'object') store.totals = {};
  if (!Array.isArray(store.visitors)) store.visitors = [];
  return store;
}

async function saveStore(store) {
  store.updatedAt = new Date().toISOString();
  memoryStore = store;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await put(BLOB_PATH, JSON.stringify(store), {
        access: 'public',
        addRandomSuffix: false,
        contentType: 'application/json',
        cacheControlMaxAge: 0,
      });
    } catch (_) {}
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON' });
    }
  }
  body = body && typeof body === 'object' ? body : {};

  const action = String(body.action || '');
  const store = await loadStore();

  if (action === 'track_visit') {
    const refId = sanitizeId(body.refId);
    const visitorId = sanitizeId(body.visitorId);
    if (!refId || !visitorId) {
      return res.status(400).json({ ok: false, error: 'Missing refId or visitorId' });
    }
    if (refId === visitorId) {
      return res.status(200).json({ ok: true, credited: false, reason: 'self_ref' });
    }
    if (store.visitors.includes(visitorId)) {
      return res.status(200).json({ ok: true, credited: false, reason: 'already_referred' });
    }
    const ipHash = getIpHash(req, store.dateKst);
    if ((store.ipCounts[ipHash] || 0) >= 3) {
      return res.status(200).json({ ok: true, credited: false, reason: 'ip_cap' });
    }
    const curDaily = store.dailyCounts[refId] || 0;
    if (curDaily >= DAILY_REF_CAP) {
      return res.status(200).json({ ok: true, credited: false, reason: 'daily_cap' });
    }

    const mult = isHotTimeKst() ? 2 : 1;
    const prevPending = store.pending[refId] || { count: 0, score: 0, tickets: 0 };
    store.pending[refId] = {
      count: prevPending.count + 1,
      score: prevPending.score + 5000 * mult,
      tickets: prevPending.tickets + 1 * mult,
    };
    store.dailyCounts[refId] = curDaily + 1;
    store.ipCounts[ipHash] = (store.ipCounts[ipHash] || 0) + 1;
    store.totals[refId] = (store.totals[refId] || 0) + 1;
    store.visitors.push(visitorId);
    if (store.visitors.length > MAX_VISITOR_HISTORY) {
      store.visitors = store.visitors.slice(-MAX_VISITOR_HISTORY);
    }

    await saveStore(store);
    return res.status(200).json({ ok: true, credited: true, hotTime: mult === 2 });
  }

  if (action === 'claim_pending') {
    const playerId = sanitizeId(body.playerId);
    if (!playerId) {
      return res.status(400).json({ ok: false, error: 'Missing playerId' });
    }
    const pending = store.pending[playerId] || { count: 0, score: 0, tickets: 0 };
    if (pending.count > 0) {
      delete store.pending[playerId];
      await saveStore(store);
    }
    return res.status(200).json({
      ok: true,
      pending,
      totalReferrals: store.totals[playerId] || 0,
      todayReferrals: store.dailyCounts[playerId] || 0,
      hotTime: isHotTimeKst(),
    });
  }

  return res.status(400).json({ ok: false, error: 'Unknown action' });
}
