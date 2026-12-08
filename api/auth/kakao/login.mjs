import crypto from 'node:crypto';
import {
  CANONICAL_CALLBACK_URI,
  STATE_COOKIE_NAME,
  buildCookieHeader,
  getConfig,
  sanitizeReturnTo,
  signToken,
} from './_lib.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const { restApiKey, sessionSecret } = getConfig();
  if (!restApiKey || !sessionSecret) {
    return res.status(500).json({ ok: false, error: 'Kakao OAuth is not configured on server' });
  }

  const returnTo = sanitizeReturnTo(req.query?.returnTo || req.headers.referer);
  const nonce = crypto.randomBytes(16).toString('hex');
  const state = signToken(
    {
      nonce,
      returnTo,
      exp: Date.now() + 1000 * 60 * 10,
    },
    sessionSecret
  );

  res.setHeader(
    'Set-Cookie',
    buildCookieHeader(STATE_COOKIE_NAME, nonce, {
      maxAge: 600,
      sameSite: 'Lax',
    })
  );

  const authUrl = new URL('https://kauth.kakao.com/oauth/authorize');
  authUrl.searchParams.set('client_id', restApiKey);
  authUrl.searchParams.set('redirect_uri', CANONICAL_CALLBACK_URI);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', state);

  return res.redirect(302, authUrl.toString());
}
