export const SESSION_COOKIE = 'opsbeacon_session'

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api',
  }
}

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    ...getSessionCookieOptions(),
    maxAge: 60 * 60 * 1000,
  })
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, getSessionCookieOptions())
}
