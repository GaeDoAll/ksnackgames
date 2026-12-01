import { list, put } from '@vercel/blob';

const STATS_BLOB_PATH = 'aiarcade/stats.json';

async function readStats() {
  try {
    const { blobs } = await list({ prefix: STATS_BLOB_PATH, limit: 5 });
    const match = blobs.find((b) => b.pathname === STATS_BLOB_PATH);
    if (!match) return {};
    const res = await fetch(match.url, { cache: 'no-store' });
    if (!res.ok) return {};
    const data = await res.json();
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'GET') {
    const stats = await readStats();
    return res.status(200).json({ stats });
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const appId = String(body?.appId || '').trim();
      const type = body?.type;
      const reactionKey = body?.key;

      if (!appId || !['play', 'react'].includes(type)) {
        return res.status(400).json({ error: 'Invalid stats payload' });
      }

      const stats = await readStats();
      const current = stats[appId] || {
        playsCount: 0,
        reactions: { fire: 0, useful: 0, laugh: 0, bug: 0 },
      };

      if (type === 'play') {
        current.playsCount = Number(current.playsCount || 0) + 1;
      } else if (
        type === 'react' &&
        ['fire', 'useful', 'laugh', 'bug'].includes(reactionKey)
      ) {
        current.reactions = current.reactions || { fire: 0, useful: 0, laugh: 0, bug: 0 };
        current.reactions[reactionKey] = Number(current.reactions[reactionKey] || 0) + 1;
      }

      stats[appId] = current;

      await put(STATS_BLOB_PATH, JSON.stringify(stats), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
      });

      return res.status(200).json({ ok: true, appId, stat: current });
    } catch (err) {
      console.error('POST /api/aiarcade-stats error:', err);
      return res.status(500).json({ error: 'Failed to update stats' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
