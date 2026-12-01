import { list, put } from '@vercel/blob';

const BLOB_PATH = 'portal/analytics-v1.json';
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_DAILY_VISITOR_IDS = 10000;
const RETENTION_DAYS = 30;

// In-memory fallback for local dev without BLOB_READ_WRITE_TOKEN
let memoryStore = null;

function createEmptyStore() {
  return {
    version: 1,
    total: {
      visitors: 0,
      views: 0,
      plays: 0,
    },
    daily: {},
    activeSessions: {},
    gameClicks: {},
    devices: {
      mobile: 0,
      desktop: 0,
      tablet: 0,
    },
    sources: {},
    updatedAt: new Date().toISOString(),
  };
}

function getKstDateKey(date = new Date()) {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function getLastNDaysKeys(days, now = new Date()) {
  const keys = [];
  const kstNow = new Date(now.getTime() + KST_OFFSET_MS);
  kstNow.setUTCHours(0, 0, 0, 0);
  const todayKstMidnight = kstNow.getTime();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(todayKstMidnight - i * DAY_MS);
    const date = d.toISOString().slice(0, 10);
    const label = `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(
      d.getUTCDate()
    ).padStart(2, '0')}`;
    keys.push({ date, label });
  }
  return keys;
}

function detectDevice(ua = '', explicit) {
  if (explicit === 'mobile' || explicit === 'desktop' || explicit === 'tablet') {
    return explicit;
  }
  const s = String(ua || '').toLowerCase();
  if (/ipad|tablet/.test(s)) return 'tablet';
  if (/mobi|android|iphone|ipod/.test(s)) return 'mobile';
  return 'desktop';
}

function detectSource(referrer = '', ua = '') {
  const ref = String(referrer || '').toLowerCase();
  const userAgent = String(ua || '').toLowerCase();

  if (userAgent.includes('kakaotalk') || ref.includes('kakao')) return '카카오톡';
  if (ref.includes('naver.com') || userAgent.includes('naver')) return '네이버';
  if (ref.includes('google.')) return '구글';
  if (ref.includes('instagram.com') || userAgent.includes('instagram')) return '인스타그램';
  if (ref.includes('threads.net') || userAgent.includes('threads')) return '스레드';
  if (ref.includes('youtube.com') || ref.includes('youtu.be')) return '유튜브';
  if (ref.includes('ksnackgames.com')) return '내부 이동';
  if (!ref) return '직접 방문';

  try {
    const hostname = new URL(referrer).hostname.replace(/^www\./, '');
    return hostname || '기타';
  } catch {
    return '기타';
  }
}

function shortVisitorKey(id) {
  return String(id || '').slice(0, 24);
}

function ensureTodayBucket(store, dateKey) {
  if (!store.daily[dateKey]) {
    store.daily[dateKey] = {
      views: 0,
      visitors: 0,
      plays: 0,
      visitorIds: [],
    };
  }
  if (!Array.isArray(store.daily[dateKey].visitorIds)) {
    store.daily[dateKey].visitorIds = [];
  }
  return store.daily[dateKey];
}

function pruneStore(store, nowMs, todayKey, yesterdayKey) {
  // Prune active sessions older than 5 min
  const active = store.activeSessions || {};
  for (const [sid, lastSeen] of Object.entries(active)) {
    if (typeof lastSeen !== 'number' || nowMs - lastSeen > ACTIVE_WINDOW_MS) {
      delete active[sid];
    }
  }
  store.activeSessions = active;

  // Prune old daily buckets & strip visitorIds from older days
  const cutoffKey = getKstDateKey(new Date(nowMs - RETENTION_DAYS * DAY_MS));
  for (const [dateKey, bucket] of Object.entries(store.daily || {})) {
    if (dateKey < cutoffKey) {
      delete store.daily[dateKey];
      continue;
    }
    if (dateKey !== todayKey && dateKey !== yesterdayKey && Array.isArray(bucket.visitorIds)) {
      delete bucket.visitorIds;
    }
  }
}

async function readStore() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    if (!memoryStore) memoryStore = createEmptyStore();
    return memoryStore;
  }

  try {
    const { blobs } = await list({ prefix: BLOB_PATH, limit: 5 });
    const match = blobs.find((b) => b.pathname === BLOB_PATH);
    if (!match) return createEmptyStore();

    const blobUrl = new URL(match.url);
    blobUrl.searchParams.set('_t', String(Date.now()));
    const res = await fetch(blobUrl.toString(), { cache: 'no-store' });
    if (!res.ok) return createEmptyStore();

    const data = await res.json();
    if (!data || typeof data !== 'object') return createEmptyStore();

    return {
      ...createEmptyStore(),
      ...data,
      total: { ...createEmptyStore().total, ...(data.total || {}) },
      devices: { ...createEmptyStore().devices, ...(data.devices || {}) },
      daily: data.daily && typeof data.daily === 'object' ? data.daily : {},
      activeSessions:
        data.activeSessions && typeof data.activeSessions === 'object' ? data.activeSessions : {},
      gameClicks: data.gameClicks && typeof data.gameClicks === 'object' ? data.gameClicks : {},
      sources: data.sources && typeof data.sources === 'object' ? data.sources : {},
    };
  } catch (err) {
    console.error('readStore error:', err);
    return memoryStore || createEmptyStore();
  }
}

async function writeStore(store) {
  store.updatedAt = new Date().toISOString();
  memoryStore = store;

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return;
  }

  await put(BLOB_PATH, JSON.stringify(store), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

function buildPublicSummary(store, now = new Date()) {
  const nowMs = now.getTime();
  const todayKey = getKstDateKey(now);
  const yesterdayKey = getKstDateKey(new Date(nowMs - DAY_MS));

  const todayBucket = store.daily[todayKey] || { views: 0, visitors: 0, plays: 0 };
  const yesterdayBucket = store.daily[yesterdayKey] || { views: 0, visitors: 0, plays: 0 };

  let growthPct = null;
  if (yesterdayBucket.visitors > 0) {
    growthPct = Math.round(
      ((todayBucket.visitors - yesterdayBucket.visitors) / yesterdayBucket.visitors) * 100
    );
  }

  const activeCount = Object.values(store.activeSessions || {}).filter(
    (ts) => typeof ts === 'number' && nowMs - ts <= ACTIVE_WINDOW_MS
  ).length;

  const last7Days = getLastNDaysKeys(7, now).map(({ date, label }) => {
    const b = store.daily[date] || { views: 0, visitors: 0, plays: 0 };
    return {
      date,
      label,
      visitors: Number(b.visitors || 0),
      views: Number(b.views || 0),
      plays: Number(b.plays || 0),
    };
  });

  const topGames = Object.entries(store.gameClicks || {})
    .map(([gameId, stat]) => {
      const todayPlays = stat.todayDate === todayKey ? Number(stat.today || 0) : 0;
      const totalPlays = Number(stat.total || 0);
      return { gameId, todayPlays, totalPlays };
    })
    .filter((g) => g.totalPlays > 0)
    .sort((a, b) => b.todayPlays - a.todayPlays || b.totalPlays - a.totalPlays)
    .slice(0, 5);

  const sources = Object.entries(store.sources || {})
    .map(([name, count]) => ({ name, count: Number(count || 0) }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    ok: true,
    liveNow: Math.max(1, activeCount),
    today: {
      date: todayKey,
      visitors: Number(todayBucket.visitors || 0),
      views: Number(todayBucket.views || 0),
      plays: Number(todayBucket.plays || 0),
      growthPct,
    },
    yesterday: {
      date: yesterdayKey,
      visitors: Number(yesterdayBucket.visitors || 0),
      views: Number(yesterdayBucket.views || 0),
      plays: Number(yesterdayBucket.plays || 0),
    },
    total: {
      visitors: Number(store.total.visitors || 0),
      views: Number(store.total.views || 0),
      plays: Number(store.total.plays || 0),
    },
    last7Days,
    topGames,
    devices: {
      mobile: Number(store.devices.mobile || 0),
      desktop: Number(store.devices.desktop || 0),
      tablet: Number(store.devices.tablet || 0),
    },
    sources,
    updatedAt: store.updatedAt || now.toISOString(),
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const now = new Date();
  const nowMs = now.getTime();
  const todayKey = getKstDateKey(now);
  const yesterdayKey = getKstDateKey(new Date(nowMs - DAY_MS));

  if (req.method === 'GET') {
    const store = await readStore();
    pruneStore(store, nowMs, todayKey, yesterdayKey);
    return res.status(200).json(buildPublicSummary(store, now));
  }

  if (req.method === 'POST') {
    try {
      let body = {};
      if (typeof req.body === 'string') {
        try {
          body = JSON.parse(req.body || '{}');
        } catch {
          return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
        }
      } else if (req.body && typeof req.body === 'object') {
        body = req.body;
      }

      const type = String(body.type || 'visit');
      const visitorId = shortVisitorKey(body.visitorId || `v_${nowMs}`);
      const sessionId = shortVisitorKey(body.sessionId || `s_${nowMs}`);
      const isNewVisitor = Boolean(body.isNewVisitor);
      const ua = req.headers['user-agent'] || '';

      const store = await readStore();
      pruneStore(store, nowMs, todayKey, yesterdayKey);
      const todayBucket = ensureTodayBucket(store, todayKey);

      store.activeSessions[sessionId] = nowMs;

      if (type === 'visit') {
        store.total.views += 1;
        todayBucket.views += 1;

        const alreadyVisitedToday = todayBucket.visitorIds.includes(visitorId);
        if (!alreadyVisitedToday) {
          todayBucket.visitors += 1;
          if (todayBucket.visitorIds.length < MAX_DAILY_VISITOR_IDS) {
            todayBucket.visitorIds.push(visitorId);
          }

          const device = detectDevice(ua, body.device);
          store.devices[device] = Number(store.devices[device] || 0) + 1;

          const source = detectSource(body.referrer, ua);
          store.sources[source] = Number(store.sources[source] || 0) + 1;
        }

        if (isNewVisitor || store.total.visitors === 0) {
          store.total.visitors += 1;
        } else if (store.total.visitors < todayBucket.visitors) {
          store.total.visitors = todayBucket.visitors;
        }
      } else if (type === 'play') {
        const gameId = String(body.gameId || '').trim().slice(0, 64);
        store.total.plays += 1;
        todayBucket.plays += 1;

        if (gameId) {
          const prev = store.gameClicks[gameId] || {
            total: 0,
            todayDate: todayKey,
            today: 0,
          };
          const prevToday = prev.todayDate === todayKey ? Number(prev.today || 0) : 0;
          store.gameClicks[gameId] = {
            total: Number(prev.total || 0) + 1,
            todayDate: todayKey,
            today: prevToday + 1,
          };
        }
      } else if (type !== 'heartbeat') {
        return res.status(400).json({ ok: false, error: 'Invalid event type' });
      }

      await writeStore(store);
      return res.status(200).json(buildPublicSummary(store, now));
    } catch (err) {
      console.error('POST /api/portal-analytics error:', err);
      return res.status(500).json({ ok: false, error: 'Failed to record analytics' });
    }
  }

  res.setHeader('Allow', 'GET, POST, OPTIONS');
  return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
}
