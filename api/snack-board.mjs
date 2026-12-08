import { list, put } from '@vercel/blob';

const BLOB_PATH = 'portal/snack-board-v1.json';
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const MAX_RANKERS = 1000;
const MAX_GAME_RANKERS = 1000;
const MAX_TICKER = 30;
const MAX_SNAPSHOT_DAYS = 60;
const MAX_SNAPSHOT_RANKERS = 100;

let memoryStore = null;

function getKstDateKey(date = new Date()) {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function createEmptyStore(dateKst = getKstDateKey()) {
  return {
    version: 3,
    dateKst,
    dailyRankers: [],
    allTimeRankers: [],
    gameRankers: {},
    dailySnapshots: {},
    ticker: [],
    updatedAt: new Date().toISOString(),
  };
}

function pruneSnapshots(snapshots) {
  if (!snapshots || typeof snapshots !== 'object') return {};
  const keys = Object.keys(snapshots).sort().reverse().slice(0, MAX_SNAPSHOT_DAYS);
  const out = {};
  for (const k of keys) {
    if (snapshots[k] && Array.isArray(snapshots[k].rankers)) {
      out[k] = snapshots[k];
    }
  }
  return out;
}

function rolloverIfNeeded(store, today) {
  if (!store || store.dateKst === today) return false;
  if (!store.dailySnapshots || typeof store.dailySnapshots !== 'object') {
    store.dailySnapshots = {};
  }
  if (Array.isArray(store.dailyRankers) && store.dailyRankers.length > 0 && store.dateKst) {
    store.dailySnapshots[store.dateKst] = {
      dateKst: store.dateKst,
      capturedAt: new Date().toISOString(),
      totalCount: store.dailyRankers.length,
      rankers: store.dailyRankers.slice(0, MAX_SNAPSHOT_RANKERS),
    };
    store.dailySnapshots = pruneSnapshots(store.dailySnapshots);
  }
  store.dateKst = today;
  store.dailyRankers = [];
  return true;
}

function sanitizeText(s, maxLen = 80) {
  return String(s || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeId(s, maxLen = 40) {
  return String(s || '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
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

function normalizeRankList(arr, maxLen) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((r) => r && typeof r === 'object' && Number(r.score) > 0)
    .map((r) => ({
      playerId: sanitizeId(r.playerId || '') || sanitizeText(r.nickname, 20),
      nickname: sanitizeText(r.nickname, 20) || '익명 스낵러',
      level: Math.max(1, Math.min(99, parseInt(r.level || '1', 10) || 1)),
      title: sanitizeText(r.title || '뽀시래기', 16),
      emoji: sanitizeText(r.emoji || '🐣', 6),
      score: Math.max(0, Math.min(100000000, parseInt(r.score || '0', 10) || 0)),
      dailyScore: Math.max(0, Math.min(100000000, parseInt(r.dailyScore || r.score || '0', 10) || 0)),
      playedCount: Math.max(0, Math.min(999, parseInt(r.playedCount || '0', 10) || 0)),
      at: Number(r.at) || Date.now(),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, maxLen);
}

function upsertRanker(listArr, entry, maxLen, mode = 'max') {
  const key = entry.playerId || entry.nickname;
  const idx = listArr.findIndex((r) => (r.playerId || r.nickname) === key);
  if (idx >= 0) {
    const prev = listArr[idx];
    const nextScore = mode === 'latest' ? Math.max(prev.score, entry.score) : Math.max(prev.score, entry.score);
    listArr[idx] = {
      ...prev,
      ...entry,
      score: nextScore,
      dailyScore: Math.max(prev.dailyScore || 0, entry.dailyScore || 0),
      playedCount: Math.max(prev.playedCount || 0, entry.playedCount || 0),
    };
  } else {
    listArr.push(entry);
  }
  listArr.sort((a, b) => b.score - a.score || a.at - b.at);
  return listArr.slice(0, maxLen);
}

async function readStore() {
  const today = getKstDateKey();
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    if (!memoryStore) {
      memoryStore = createEmptyStore(today);
    } else {
      rolloverIfNeeded(memoryStore, today);
    }
    return { store: memoryStore, rolledOver: false };
  }

  try {
    const { blobs } = await list({ prefix: BLOB_PATH, limit: 5 });
    const match = blobs.find((b) => b.pathname === BLOB_PATH);
    if (!match) return { store: createEmptyStore(today), rolledOver: false };

    const blobUrl = new URL(match.url);
    blobUrl.searchParams.set('_t', String(Date.now()));
    const res = await fetch(blobUrl.toString(), { cache: 'no-store' });
    if (!res.ok) return { store: createEmptyStore(today), rolledOver: false };

    const data = await res.json();
    if (!data || typeof data !== 'object') return { store: createEmptyStore(today), rolledOver: false };

    const legacyTop = Array.isArray(data.topRankers) ? data.topRankers : [];
    const rawDaily = Array.isArray(data.dailyRankers) ? data.dailyRankers : legacyTop;
    const rawAllTime = Array.isArray(data.allTimeRankers) ? data.allTimeRankers : legacyTop;

    const store = {
      ...createEmptyStore(today),
      dateKst: data.dateKst || today,
      dailyRankers: normalizeRankList(rawDaily, MAX_RANKERS),
      allTimeRankers: normalizeRankList(rawAllTime, MAX_RANKERS),
      gameRankers: data.gameRankers && typeof data.gameRankers === 'object' ? data.gameRankers : {},
      dailySnapshots: pruneSnapshots(data.dailySnapshots),
      ticker: Array.isArray(data.ticker) ? data.ticker.slice(0, MAX_TICKER) : [],
    };

    const rolledOver = rolloverIfNeeded(store, today);
    return { store, rolledOver };
  } catch (err) {
    console.error('snack-board readStore error:', err);
    return { store: memoryStore || createEmptyStore(today), rolledOver: false };
  }
}

async function writeStore(store) {
  store.version = 3;
  store.updatedAt = new Date().toISOString();
  // Keep topRankers as a lightweight alias for any legacy reader
  store.topRankers = store.dailyRankers.slice(0, 15);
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

function getEventPrefix(eventType) {
  switch (eventType) {
    case 'levelup':
      return '🎉';
    case 'allclear':
      return '🔥';
    case 'highscore':
      return '🏆';
    case 'checkin':
      return '📅';
    case 'challenge':
      return '⚔️';
    case 'session':
      return '🏅';
    case 'play':
      return '🎮';
    default:
      return '✨';
  }
}

const TIER_GROUP_DEFS = [
  { id: 'iron', name: '아이언', start: 2000, next: 25000, color: '#a8a29e', bg: 'rgba(120,113,108,.18)', border: 'rgba(120,113,108,.45)' },
  { id: 'bronze', name: '브론즈', start: 25000, next: 80000, color: '#d97706', bg: 'rgba(217,119,6,.16)', border: 'rgba(217,119,6,.45)' },
  { id: 'silver', name: '실버', start: 80000, next: 200000, color: '#cbd5e1', bg: 'rgba(203,213,225,.16)', border: 'rgba(203,213,225,.45)' },
  { id: 'gold', name: '골드', start: 200000, next: 450000, color: '#facc15', bg: 'rgba(250,204,21,.16)', border: 'rgba(250,204,21,.5)' },
  { id: 'platinum', name: '플레티넘', start: 450000, next: 950000, color: '#2dd4bf', bg: 'rgba(45,212,191,.16)', border: 'rgba(45,212,191,.5)' },
  { id: 'emerald', name: '에메랄드', start: 950000, next: 1750000, color: '#10b981', bg: 'rgba(16,185,129,.16)', border: 'rgba(16,185,129,.5)' },
  { id: 'diamond', name: '다이아', start: 1750000, next: 3000000, color: '#60a5fa', bg: 'rgba(96,165,250,.18)', border: 'rgba(96,165,250,.55)' },
];

const DIVISION_CUMULATIVE_RATIOS = [
  { div: 5, ratio: 0 },
  { div: 4, ratio: 0.12 },
  { div: 3, ratio: 0.28 },
  { div: 2, ratio: 0.48 },
  { div: 1, ratio: 0.72 },
];

const LOL_TIERS = (() => {
  const tiers = [
    { id: 'unranked', name: '언랭크', minScore: 0, color: '#64748b', bg: 'rgba(100,116,139,.16)', border: 'rgba(100,116,139,.4)' },
  ];
  for (const g of TIER_GROUP_DEFS) {
    const span = g.next - g.start;
    for (const d of DIVISION_CUMULATIVE_RATIOS) {
      const minScore = Math.round((g.start + span * d.ratio) / 100) * 100;
      tiers.push({
        id: `${g.id}_${d.div}`,
        name: `${g.name} ${d.div}`,
        minScore,
        color: g.color,
        bg: g.bg,
        border: g.border,
      });
    }
  }
  tiers.push(
    { id: 'master', name: '마스터', minScore: 3000000, color: '#c084fc', bg: 'rgba(192,132,252,.18)', border: 'rgba(192,132,252,.58)' },
    { id: 'grandmaster', name: '그랜드마스터', minScore: 4200000, color: '#f87171', bg: 'rgba(248,113,113,.18)', border: 'rgba(248,113,113,.6)' },
    { id: 'challenger', name: '챌린저', minScore: 5500000, color: '#38bdf8', bg: 'rgba(56,189,248,.22)', border: 'rgba(250,204,21,.75)' }
  );
  return tiers;
})();

function getSkillTier(score) {
  const s = Number(score || 0);
  let cur = LOL_TIERS[0];
  for (const t of LOL_TIERS) {
    if (s >= t.minScore) cur = t;
  }
  return cur;
}

function isLegacyCareerSpam(playerId, text, line) {
  if (/^life_/i.test(String(playerId || ''))) return true;
  const combined = `${text || ''} ${line || ''}`;
  if (/만원\s*\(챌린저 티어\)\s*달성/.test(combined)) return true;
  return false;
}

function splitNickAndId(nickname, playerId) {
  const rawNick = sanitizeText(nickname || '익명 스낵러', 24) || '익명 스낵러';
  const tagMatch = rawNick.match(/^(.*?)\s*(#\d{4})$/);
  if (tagMatch && tagMatch[1].trim()) {
    return {
      displayNick: tagMatch[1].trim(),
      displayId: tagMatch[2],
    };
  }
  const cleanId = sanitizeId(playerId || '');
  const shortId = cleanId ? `#${cleanId.slice(-6)}` : '';
  return {
    displayNick: rawNick,
    displayId: shortId,
  };
}

function buildPlayerScoreMap(store) {
  const map = new Map();
  const addList = (arr) => {
    if (!Array.isArray(arr)) return;
    for (const r of arr) {
      if (!r) continue;
      const s = Number(r.score) || 0;
      if (r.playerId) map.set(r.playerId, Math.max(map.get(r.playerId) || 0, s));
      if (r.nickname) map.set(`nick:${r.nickname}`, Math.max(map.get(`nick:${r.nickname}`) || 0, s));
    }
  };
  addList(store.allTimeRankers);
  addList(store.dailyRankers);
  return map;
}

function buildEnrichedTicker(store, maxItems = 15) {
  const scoreMap = buildPlayerScoreMap(store);
  const items = [];
  const seenKeys = new Set();

  const pushItem = (raw) => {
    if (!raw || isLegacyCareerSpam(raw.playerId, raw.text, raw.line)) return;
    const pid = sanitizeId(raw.playerId || '');
    const nick = sanitizeText(raw.nickname || '익명 스낵러', 24);
    const tierScore = Math.max(
      scoreMap.get(pid) || 0,
      scoreMap.get(`nick:${nick}`) || 0,
      Number(raw.tierScore) || 0
    );
    const tier = getSkillTier(tierScore);
    const { displayNick, displayId } = splitNickAndId(nick, pid);
    const evType = sanitizeText(raw.eventType || 'session', 20);
    const prefix = getEventPrefix(evType);
    const text = sanitizeText(raw.text || '', 90);
    const line = raw.line || (text ? `${prefix} [${tier.name}] ${displayNick}${displayId ? ` ${displayId}` : ''}님이 ${text}` : '');
    if (!line && !text) return;

    const dedupKey = `${pid || nick}:${raw.gameId || ''}:${raw.at || 0}`;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);

    items.push({
      id: raw.id || `${raw.at || Date.now()}-${pid.slice(-4)}`,
      playerId: pid,
      nickname: nick,
      displayNick,
      displayId,
      level: Math.max(1, Math.min(99, parseInt(raw.level || '1', 10) || 1)),
      title: sanitizeText(raw.title || '뽀시래기', 16),
      emoji: sanitizeText(raw.emoji || '🐣', 6),
      tier: {
        id: tier.id,
        name: tier.name,
        color: tier.color,
        bg: tier.bg,
        border: tier.border,
      },
      tierScore,
      gameId: sanitizeText(raw.gameId || 'portal', 32),
      gameTitle: sanitizeText(raw.gameTitle || '', 36),
      eventType: evType,
      prefix,
      text,
      line,
      at: Number(raw.at) || Date.now(),
    });
  };

  for (const t of store.ticker || []) {
    pushItem(t);
    if (items.length >= maxItems) break;
  }

  if (items.length < maxItems && store.gameRankers && typeof store.gameRankers === 'object') {
    const recentPlays = [];
    for (const [gId, listArr] of Object.entries(store.gameRankers)) {
      if (!gId || gId === 'portal' || !Array.isArray(listArr)) continue;
      for (const r of listArr) {
        if (!r || isLegacyCareerSpam(r.playerId, '', '')) continue;
        recentPlays.push({ gId, ...r });
      }
    }
    recentPlays.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
    for (const r of recentPlays) {
      if (items.length >= maxItems) break;
      const gScore = Number(r.score) || 0;
      const text = gScore > 0
        ? `《${r.gId}》 ${gScore.toLocaleString()}점 기록!`
        : `《${r.gId}》 플레이!`;
      pushItem({
        playerId: r.playerId,
        nickname: r.nickname,
        level: r.level,
        title: r.title,
        emoji: r.emoji,
        gameId: r.gId,
        eventType: 'session',
        text,
        at: r.at,
      });
    }
  }

  return items.sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, maxItems);
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    const { store, rolledOver } = await readStore();

    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      if (rolledOver || req.query?.cron === 'snapshot') {
        await writeStore(store);
      }
      const reqPlayerId = sanitizeId(req.query?.playerId || '');
      const reqDate = sanitizeText(req.query?.date || '', 10);
      const snapshotDates = Object.keys(store.dailySnapshots || {}).sort().reverse();
      const snapshot = reqDate && store.dailySnapshots && store.dailySnapshots[reqDate]
        ? store.dailySnapshots[reqDate]
        : null;

      const reqLimit = Math.min(MAX_RANKERS, Math.max(50, parseInt(req.query?.limit || String(MAX_RANKERS), 10) || MAX_RANKERS));
      const daily = store.dailyRankers.slice(0, reqLimit);
      const allTime = store.allTimeRankers.slice(0, reqLimit);
      const gameRankers = {};
      for (const [gId, listArr] of Object.entries(store.gameRankers || {})) {
        if (Array.isArray(listArr) && listArr.length > 0) {
          gameRankers[gId] = listArr.slice(0, reqLimit);
        }
      }

      let me = null;
      if (reqPlayerId) {
        const dIdx = store.dailyRankers.findIndex((r) => r.playerId === reqPlayerId);
        const aIdx = store.allTimeRankers.findIndex((r) => r.playerId === reqPlayerId);
        me = {
          dailyRank: dIdx >= 0 ? dIdx + 1 : null,
          allTimeRank: aIdx >= 0 ? aIdx + 1 : null,
        };
      }

      return res.status(200).json({
        ok: true,
        dateKst: store.dateKst,
        serverTime: Date.now(),
        topRankers: daily.slice(0, 15),
        dailyRankers: daily,
        allTimeRankers: allTime,
        gameRankers,
        snapshotDates,
        snapshot,
        ticker: buildEnrichedTicker(store, 25),
        stats: {
          dailyCount: store.dailyRankers.length,
          allTimeCount: store.allTimeRankers.length,
        },
        me,
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const nickname = maskNickname(body.nickname);
      const playerId = sanitizeId(body.playerId || '') || nickname;
      const level = Math.max(1, Math.min(99, parseInt(body.level || '1', 10) || 1));
      const title = sanitizeText(body.title || '뽀시래기', 16);
      const emoji = sanitizeText(body.emoji || '🐣', 6);
      const gameId = sanitizeText(body.gameId || 'portal', 32);
      const gameTitle = sanitizeText(body.gameTitle || '', 36);
      const eventType = sanitizeText(body.eventType || 'record', 20);
      const text = sanitizeText(body.text || '', 90);
      const playedCount = Math.max(0, Math.min(999, parseInt(body.playedCount || '0', 10) || 0));

      const rawScore = Math.max(0, Math.min(100000000, parseInt(body.score || '0', 10) || 0));
      const hasTotalScore = body.totalScore !== undefined && body.totalScore !== null && body.totalScore !== '';
      const hasDailyScore = body.dailyScore !== undefined && body.dailyScore !== null && body.dailyScore !== '';
      const hasGameScore = body.gameScore !== undefined && body.gameScore !== null && body.gameScore !== '';
      const totalScore = Math.max(
        0,
        Math.min(100000000, parseInt(hasTotalScore ? body.totalScore : (gameId === 'portal' || (eventType !== 'highscore' && eventType !== 'session') ? rawScore : '0'), 10) || 0)
      );
      const dailyScore = Math.max(
        0,
        Math.min(100000000, parseInt(hasDailyScore ? body.dailyScore : (totalScore || '0'), 10) || 0)
      );
      const gameScore = Math.max(
        0,
        Math.min(100000000, parseInt(hasGameScore ? body.gameScore : (gameId !== 'portal' && (eventType === 'highscore' || eventType === 'session') ? rawScore : '0'), 10) || 0)
      );
      const now = Date.now();

      if (text && eventType !== 'sync' && !isLegacyCareerSpam(playerId, text, '')) {
        const prefix = getEventPrefix(eventType);
        const existingRanker = store.allTimeRankers.find((r) => (r.playerId || r.nickname) === playerId);
        const tierScore = Math.max(existingRanker ? Number(existingRanker.score) || 0 : 0, totalScore, dailyScore);
        const tier = getSkillTier(tierScore);
        const { displayNick, displayId } = splitNickAndId(nickname, playerId);
        const line = `${prefix} [${tier.name}] ${displayNick}${displayId ? ` ${displayId}` : ''}님이 ${text}`;
        const recentDup = store.ticker.find(
          (t) => (t.playerId === playerId || t.nickname === nickname) && t.text === text && now - (t.at || 0) < 10000
        );
        if (!recentDup) {
          store.ticker.unshift({
            id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
            playerId,
            nickname,
            displayNick,
            displayId,
            level,
            title,
            emoji,
            tier: {
              id: tier.id,
              name: tier.name,
              color: tier.color,
              bg: tier.bg,
              border: tier.border,
            },
            tierScore,
            gameId,
            gameTitle,
            eventType,
            prefix,
            text,
            line,
            at: now,
          });
          store.ticker = store.ticker.slice(0, MAX_TICKER);
        }
      }

      if (totalScore > 0) {
        const entry = {
          playerId,
          nickname,
          level,
          title,
          emoji,
          score: totalScore,
          dailyScore: dailyScore || totalScore,
          playedCount,
          at: now,
        };
        store.allTimeRankers = upsertRanker(store.allTimeRankers, entry, MAX_RANKERS);

        if (dailyScore > 0) {
          const dailyEntry = {
            ...entry,
            score: dailyScore,
          };
          store.dailyRankers = upsertRanker(store.dailyRankers, dailyEntry, MAX_RANKERS);
        }
      }

      if (gameId && gameId !== 'portal' && gameScore > 0) {
        const prevGameList = Array.isArray(store.gameRankers[gameId]) ? store.gameRankers[gameId] : [];
        store.gameRankers[gameId] = upsertRanker(
          prevGameList,
          {
            playerId,
            nickname,
            level,
            title,
            emoji,
            score: gameScore,
            at: now,
          },
          MAX_GAME_RANKERS
        );
      }

      await writeStore(store);
      return res.status(200).json({
        ok: true,
        dateKst: store.dateKst,
        serverTime: now,
      });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('snack-board handler error:', err);
    return res.status(500).json({ ok: false, error: 'Internal server error' });
  }
}
