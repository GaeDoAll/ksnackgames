import { list, put } from '@vercel/blob';

const BLOB_PREFIX = 'aiarcade/apps/';

const VALID_CATEGORIES = new Set([
  '직장인·생산성',
  '병맛·재미',
  '디자인·유틸',
  'AI 자동화',
  '미니게임',
]);

const BLOCKED_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  'example.com',
  'example.org',
  'test.com',
]);

const SPAM_KEYWORDS = [
  '카지노',
  '바카라',
  '토토',
  '도박',
  '성인광고',
  '대출상담',
  '불법',
  '마약',
  'casino',
  'gambling',
];

function normalizeUrl(raw) {
  const trimmed = String(raw || '').trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProto);
  return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/+$/, '')}${parsed.search}`;
}

function serverValidateSubmission(body) {
  const title = String(body?.title || '').trim();
  const tagline = String(body?.tagline || '').trim();
  const rawUrl = String(body?.url || '').trim();
  const reviewScore = Number(body?.reviewScore || 0);

  if (title.length < 2 || title.length > 80) {
    return { ok: false, error: '앱 이름은 2~80자여야 합니다.' };
  }
  if (tagline.length < 8 || tagline.length > 200) {
    return { ok: false, error: '한 줄 소개는 8~200자여야 합니다.' };
  }
  if (reviewScore < 70) {
    return { ok: false, error: '자동 품질 심사 70점 이상인 앱만 공용 피드에 등록됩니다.' };
  }

  const combined = `${title} ${tagline} ${rawUrl}`.toLowerCase();
  if (SPAM_KEYWORDS.some((kw) => combined.includes(kw))) {
    return { ok: false, error: '스팸/유해 키워드가 포함되어 등록이 거절되었습니다.' };
  }

  let parsed;
  try {
    parsed = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
  } catch {
    return { ok: false, error: '유효하지 않은 URL 형식입니다.' };
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { ok: false, error: 'HTTP/HTTPS URL만 허용됩니다.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTS.has(host) || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || !/\.[a-z]{2,}$/i.test(host)) {
    return { ok: false, error: '로컬 또는 테스트용 도메인은 등록할 수 없습니다.' };
  }

  return { ok: true, normalizedUrl: normalizeUrl(parsed.toString()) };
}

async function fetchCommunityApps() {
  const { blobs } = await list({ prefix: BLOB_PREFIX, limit: 1000 });
  const sortedBlobs = [...blobs].sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );

  const items = await Promise.all(
    sortedBlobs.map(async (blob) => {
      try {
        const res = await fetch(blob.url, { cache: 'no-store' });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    })
  );

  return items.filter(Boolean);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'GET') {
    try {
      const apps = await fetchCommunityApps();
      return res.status(200).json({ apps, count: apps.length });
    } catch (err) {
      console.error('GET /api/aiarcade-apps error:', err);
      return res.status(500).json({ error: '공용 앱 목록을 불러오지 못했습니다.', apps: [] });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const check = serverValidateSubmission(body);
      if (!check.ok) {
        return res.status(400).json({ error: check.error });
      }

      const existing = await fetchCommunityApps();
      const dup = existing.find((item) => {
        try {
          return normalizeUrl(item.url) === check.normalizedUrl;
        } catch {
          return false;
        }
      });
      if (dup) {
        return res.status(409).json({
          error: `이미 공용 피드에 등록된 URL입니다: "${dup.title}"`,
        });
      }

      const id = `community-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const category = VALID_CATEGORIES.has(body.category)
        ? body.category
        : '직장인·생산성';

      const newApp = {
        id,
        title: String(body.title).trim(),
        tagline: String(body.tagline).trim(),
        description: String(body.description || body.tagline).trim(),
        url: check.normalizedUrl,
        category,
        emoji: String(body.emoji || '🚀').slice(0, 4),
        gradient: 'from-indigo-500/20 via-violet-500/10 to-cyan-500/20',
        makerName: String(body.makerName || '익명메이커').trim().slice(0, 30),
        makerHandle: '@vibe_maker',
        buildTime: String(body.buildTime || '1시간').trim().slice(0, 20),
        aiTools: Array.isArray(body.aiTools) && body.aiTools.length > 0
          ? body.aiTools.slice(0, 6).map((t) => String(t).slice(0, 24))
          : ['AI'],
        corePrompt: String(
          body.corePrompt || '사용자가 5초 만에 쓸 수 있는 직관적인 웹툴을 만들어줘.'
        )
          .trim()
          .slice(0, 400),
        playsCount: 1,
        isBoosted: false,
        isJamEntry: Boolean(body.isJamEntry),
        createdAt: new Date().toISOString().slice(0, 10),
        demoType: 'external-preview',
        reactions: { fire: 1, useful: 0, laugh: 0, bug: 0 },
        comments: [],
        reviewScore: Number(body.reviewScore),
        reviewSummary: String(body.reviewSummary || '').slice(0, 240),
      };

      await put(`${BLOB_PREFIX}${id}.json`, JSON.stringify(newApp), {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
      });

      return res.status(201).json({ ok: true, app: newApp });
    } catch (err) {
      console.error('POST /api/aiarcade-apps error:', err);
      return res.status(500).json({ error: '공용 저장소에 앱을 등록하지 못했습니다.' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method Not Allowed' });
}
