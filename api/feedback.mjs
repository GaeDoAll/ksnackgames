import { put } from '@vercel/blob';

// 신작 알림 신청 & 게임 아이디어 제보 저장 API
// - 각 제보를 Vercel Blob 의 feedback/YYYY-MM-DD/ 경로에 개별 JSON 파일로 저장합니다.
// - 확인 방법: Vercel 대시보드 → Storage → Blob → feedback/ 폴더
const MAX_IDEA = 1000;
const MAX_CONTACT = 120;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function kstNow() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000);
}

async function saveBlob(path, body) {
  const opts = { contentType: 'application/json', addRandomSuffix: true };
  try {
    return await put(path, body, { ...opts, access: 'private' });
  } catch (err) {
    // 스토어가 public 전용이면 추측 불가능한 랜덤 경로로 저장 (목록 조회는 토큰이 있어야 가능)
    return await put(path, body, { ...opts, access: 'public' });
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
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

  // 봇 차단용 허니팟: 사람에게는 보이지 않는 필드가 채워져 있으면 조용히 성공 처리
  if (body.website) return res.status(200).json({ ok: true });

  const idea = String(body.idea || '').trim().slice(0, MAX_IDEA);
  let contact = String(body.contact || '').trim().slice(0, MAX_CONTACT);
  if (!idea) return res.status(400).json({ ok: false, error: '내용을 입력해 주세요.' });
  if (contact && !EMAIL_RE.test(contact)) contact = '';

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.warn('[feedback] BLOB_READ_WRITE_TOKEN missing; feedback not persisted', { idea, hasContact: !!contact });
    return res.status(503).json({ ok: false, error: 'Storage not configured' });
  }

  const now = kstNow();
  const date = now.toISOString().slice(0, 10);
  const record = {
    idea,
    contact,
    page: String(body.page || '').slice(0, 120),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
    createdAtKst: now.toISOString().replace('Z', '+09:00'),
  };

  try {
    await saveBlob(`feedback/${date}/${contact ? 'subscribe' : 'idea'}.json`, JSON.stringify(record, null, 2));
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[feedback] save failed', err);
    return res.status(500).json({ ok: false, error: 'Failed to save' });
  }
}
