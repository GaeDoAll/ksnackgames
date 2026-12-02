import { list, put } from '@vercel/blob';

const BLOB_PATH = 'portal/snack-board-v1.json';
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const MAX_TOP = 15;
const MAX_TICKER = 20;

let memoryStore = null;

function getKstDateKey(date = new Date()) {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function createEmptyStore(dateKst = getKstDateKey()) {
  return {
    version: 1,
    dateKst,
    topRankers: [],
    ticker: [],
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeText(s, maxLen = 80) {
  return String(s || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function maskNickname(nick) {
  const clean = sanitizeText(nick, 20);
  if (!clean) return '익명 스낵러';
  // 자동 생성 닉네임(예: 배고픈 수달 #4821)은 그대로 노출, 일반 이름은 가운데 마스킹
  if (/#\d{4}$/.test(clean) || clean.length <= 2) return clean;
  if (clean.length === 3) return `${clean[0]}*${clean[2]}`;
  return `${clean.slice(0, 2)}**${clean.slice(-1)}`;
}

async function readStore() {
  const today = getKstDateKey();
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    if (!memoryStore || memoryStore.dateKst !== today) {
      memoryStore = createEmptyStore(today);
    }
    return memoryStore;
  }

  try {
    const { blobs } = await list({ prefix: BLOB_PATH, limit: 5 });
    const match = blobs.find((b) => b.pathname === BLOB_PATH);
    if (!match) return createEmptyStore(today);

    const blobUrl = new URL(match.url);
    blobUrl.searchParams.set('_t', String(Date.now()));
    const res = await fetch(blobUrl.toString(), { cache: 'no-store' });
    if (!res.ok) return createEmptyStore(today);

    const data = await res.json();
    if (!data || typeof data !== 'object') return createEmptyStore(today);

    const store = {
      ...createEmptyStore(today),
      ...data,
      topRankers: Array.isArray(data.topRankers) ? data.topRankers : [],
      ticker: Array.isArray(data.ticker) ? data.ticker : [],
    };
    if (store.dateKst !== today) {
      store.dateKst = today;
      store.topRankers = [];
    }
    return store;
  } catch (err) {
    console.error('snack-board readStore error:', err);
    return memoryStore || createEmptyStore(today);
  }
}

async function writeStore(store) {
  store.updatedAt = new Date().toISOString();
  memoryStore = store;
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;

  await put(BLOB_PATH, JSON.stringify(store), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    const store = await readStore();

    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      return res.status(200).json({
        ok: true,
        dateKst: store.dateKst,
        topRankers: store.topRankers,
        ticker: store.ticker,
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const nickname = maskNickname(body.nickname);
      const level = Math.max(1, Math.min(99, parseInt(body.level || '1', 10) || 1));
      const title = sanitizeText(body.title || '뽀시래기', 16);
      const gameId = sanitizeText(body.gameId || 'portal', 32);
      const score = Math.max(0, Math.min(10000000, parseInt(body.score || '0', 10) || 0));
      const eventType = sanitizeText(body.eventType || 'record', 20);
      const text = sanitizeText(body.text || '', 90);

      if (text) {
        const prefix = eventType === 'levelup' ? '🎉' : eventType === 'allclear' ? '🔥' : '🏆';
        store.ticker.unshift({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          line: `${prefix} [Lv.${level} ${title}] ${nickname}님이 ${text}`,
          at: Date.now(),
        });
        store.ticker = store.ticker.slice(0, MAX_TICKER);
      }

      if (score > 0) {
        const existingIdx = store.topRankers.findIndex((r) => r.nickname === nickname);
        if (existingIdx >= 0) {
          if (score > store.topRankers[existingIdx].score) {
            store.topRankers[existingIdx] = { nickname, level, title, gameId, score, at: Date.now() };
          }
        } else {
          store.topRankers.push({ nickname, level, title, gameId, score, at: Date.now() });
        }
        store.topRankers.sort((a, b) => b.score - a.score);
        store.topRankers = store.topRankers.slice(0, MAX_TOP);
      }

      await writeStore(store);
      return res.status(200).json({ ok: true, dateKst: store.dateKst });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('snack-board handler error:', err);
    return res.status(500).json({ ok: false, error: 'Internal server error' });
  }
}
