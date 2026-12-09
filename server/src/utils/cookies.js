export function getRefreshCookieBaseOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  const sameSite = process.env.COOKIE_SAMESITE || (isProd ? 'none' : 'lax');
  const secure =
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : sameSite === 'none'
      ? true
      : isProd;

  return {
    httpOnly: true,
    secure,
    sameSite,
  };
}

export function setRefreshTokenCookie(res, token) {
  res.cookie('refreshToken', token, {
    ...getRefreshCookieBaseOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
}

export function clearRefreshTokenCookie(res) {
  res.clearCookie('refreshToken', getRefreshCookieBaseOptions());
}
