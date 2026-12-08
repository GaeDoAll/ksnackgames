import { getSession, loadUserBlob, saveUserBlob, setCors } from './_lib.mjs';

function mergePlayedGames(a, b) {
  const set = new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]);
  return Array.from(set).slice(0, 120);
}

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const session = getSession(req);
  if (!session || !session.kakaoId) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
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

  const nowIso = new Date().toISOString();
  const existing = (await loadUserBlob(session.kakaoId)) || {
    kakaoId: session.kakaoId,
    nickname: session.nickname || '스낵러',
    profileImage: session.profileImage || '',
    createdAt: nowIso,
    lastLoginAt: nowIso,
    loginCount: 1,
    snackPass: null,
    playedGames: [],
    games: {},
  };

  if (body.snackPass && typeof body.snackPass === 'object') {
    const prevXp = Number(existing.snackPass?.xp) || 0;
    const nextXp = Number(body.snackPass.xp) || 0;
    const prevSc = Number(existing.snackPass?.sc) || 0;
    const nextSc = Number(body.snackPass.sc) || 0;
    // 클라이언트에서 명시적 sync(force)거나 더 진행된 데이터일 때 갱신
    if (body.forceSnackPass || !existing.snackPass || nextXp >= prevXp || nextSc !== prevSc) {
      existing.snackPass = body.snackPass;
    }
  }

  if (Array.isArray(body.playedGames)) {
    existing.playedGames = mergePlayedGames(existing.playedGames, body.playedGames);
  }

  if (body.gameId && typeof body.gameId === 'string') {
    const gid = body.gameId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
    if (gid) {
      if (!existing.games || typeof existing.games !== 'object') existing.games = {};
      const prev = existing.games[gid] || {};
      const incomingScore = Number(body.score);
      const bestScore = Number.isFinite(incomingScore)
        ? Math.max(Number(prev.bestScore) || 0, incomingScore)
        : Number(prev.bestScore) || 0;
      existing.games[gid] = {
        ...prev,
        bestScore,
        lastScore: Number.isFinite(incomingScore) ? incomingScore : prev.lastScore || 0,
        playCount: (Number(prev.playCount) || 0) + (body.incrementPlay ? 1 : 0),
        lastPlayedAt: nowIso,
        meta: body.meta && typeof body.meta === 'object' ? { ...(prev.meta || {}), ...body.meta } : prev.meta || {},
      };
      existing.playedGames = mergePlayedGames(existing.playedGames, [gid]);
    }
  }

  existing.updatedAt = nowIso;
  await saveUserBlob(session.kakaoId, existing);

  return res.status(200).json({
    ok: true,
    data: {
      snackPass: existing.snackPass,
      playedGames: existing.playedGames,
      games: existing.games,
      updatedAt: existing.updatedAt,
    },
  });
}
