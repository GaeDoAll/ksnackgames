import {
  CANONICAL_CALLBACK_URI,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  buildCookieHeader,
  getConfig,
  loadUserBlob,
  parseCookies,
  sanitizeReturnTo,
  saveUserBlob,
  signToken,
  verifyToken,
} from './_lib.mjs';

const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const { restApiKey, clientSecret, sessionSecret } = getConfig();
  if (!restApiKey || !sessionSecret) {
    return res.status(500).send('Kakao OAuth configuration missing');
  }

  const code = req.query?.code;
  const rawState = req.query?.state;
  const stateData = verifyToken(rawState, sessionSecret);
  const cookies = parseCookies(req);
  const returnTo = sanitizeReturnTo(stateData?.returnTo);

  if (req.query?.error) {
    const errUrl = new URL(returnTo);
    errUrl.searchParams.set('kakao_error', String(req.query.error));
    return res.redirect(302, errUrl.toString());
  }

  if (!code || !stateData || !stateData.nonce || cookies[STATE_COOKIE_NAME] !== stateData.nonce) {
    return res.status(400).send('Invalid OAuth state or missing authorization code');
  }

  // 1. 인가 코드로 액세스 토큰 발급
  const tokenParams = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: restApiKey,
    redirect_uri: CANONICAL_CALLBACK_URI,
    code: String(code),
  });
  if (clientSecret) {
    tokenParams.set('client_secret', clientSecret);
  }

  const tokenRes = await fetch('https://kauth.kakao.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: tokenParams.toString(),
  });
  const tokenJson = await tokenRes.json().catch(() => null);
  if (!tokenRes.ok || !tokenJson?.access_token) {
    return res.status(502).json({
      ok: false,
      error: 'Failed to exchange Kakao token',
      detail: tokenJson?.error_description || tokenJson?.error || null,
    });
  }

  // 2. 카카오 사용자 정보 조회
  const userRes = await fetch('https://kapi.kakao.com/v2/user/me', {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  const userJson = await userRes.json().catch(() => null);
  if (!userRes.ok || !userJson?.id) {
    return res.status(502).json({ ok: false, error: 'Failed to fetch Kakao user profile' });
  }

  const kakaoId = String(userJson.id);
  const profile = userJson.kakao_account?.profile || {};
  const nickname = String(profile.nickname || userJson.properties?.nickname || '스낵러').slice(0, 40);
  const profileImage = String(
    profile.thumbnail_image_url || profile.profile_image_url || userJson.properties?.thumbnail_image || ''
  ).slice(0, 500);

  // 3. Vercel Blob 사용자 레코드 생성 또는 갱신
  const nowIso = new Date().toISOString();
  const existing = (await loadUserBlob(kakaoId)) || {};
  const record = {
    kakaoId,
    nickname,
    profileImage,
    createdAt: existing.createdAt || nowIso,
    lastLoginAt: nowIso,
    updatedAt: nowIso,
    loginCount: (Number(existing.loginCount) || 0) + 1,
    snackPass: existing.snackPass || null,
    playedGames: Array.isArray(existing.playedGames) ? existing.playedGames : [],
    games: existing.games && typeof existing.games === 'object' ? existing.games : {},
  };
  await saveUserBlob(kakaoId, record);

  // 4. .ksnackgames.com 통합 세션 쿠키 발급
  const sessionToken = signToken(
    {
      kakaoId,
      nickname,
      profileImage,
      iat: Date.now(),
      exp: Date.now() + 1000 * SESSION_MAX_AGE,
    },
    sessionSecret
  );

  res.setHeader('Set-Cookie', [
    buildCookieHeader(SESSION_COOKIE_NAME, sessionToken, {
      domain: '.ksnackgames.com',
      maxAge: SESSION_MAX_AGE,
      sameSite: 'Lax',
    }),
    buildCookieHeader(STATE_COOKIE_NAME, '', {
      maxAge: 0,
      sameSite: 'Lax',
    }),
  ]);

  return res.redirect(302, returnTo);
}
