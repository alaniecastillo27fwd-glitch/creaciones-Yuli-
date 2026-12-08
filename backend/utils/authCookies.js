export const AUTH_COOKIE_NAME = 'cy_auth_token';

const EIGHT_HOURS_MS = 8 * 60 * 60 * 1000;

export const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;

  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
};

export const getAuthCookieOptions = (req) => {
  const isHttps =
    process.env.NODE_ENV === 'production' ||
    Boolean(req?.secure) ||
    req?.headers?.['x-forwarded-proto'] === 'https';

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
    maxAge: EIGHT_HOURS_MS
  };
};

export const setAuthCookie = (res, req, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(req));
};

export const clearAuthCookie = (res, req) => {
  const { maxAge, ...clearOpts } = getAuthCookieOptions(req);
  res.clearCookie(AUTH_COOKIE_NAME, clearOpts);
};
