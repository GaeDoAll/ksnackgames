import { getSession, loadUserBlob, setCors } from './_lib.mjs';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const session = getSession(req);
  if (!session || !session.kakaoId) {
    return res.status(200).json({ ok: true, authenticated: false, user: null, data: null });
  }

  const record = await loadUserBlob(session.kakaoId);
  return res.status(200).json({
    ok: true,
    authenticated: true,
    user: {
      kakaoId: session.kakaoId,
      nickname: record?.nickname || session.nickname || '스낵러',
      profileImage: record?.profileImage || session.profileImage || '',
    },
    data: record
      ? {
          snackPass: record.snackPass || null,
          playedGames: Array.isArray(record.playedGames) ? record.playedGames : [],
          games: record.games || {},
          loginCount: record.loginCount || 1,
          updatedAt: record.updatedAt || null,
        }
      : null,
  });
}
