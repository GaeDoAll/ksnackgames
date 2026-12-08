import { clearSessionCookies, sanitizeReturnTo, setCors } from './_lib.mjs';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  clearSessionCookies(res);
  if (req.method === 'GET' && req.query?.returnTo) {
    return res.redirect(302, sanitizeReturnTo(req.query.returnTo));
  }
  return res.status(200).json({ ok: true });
}
