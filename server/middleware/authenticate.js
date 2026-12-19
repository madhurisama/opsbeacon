import jwt from 'jsonwebtoken'
import { getJwtSecret } from '../config/jwt.js'
import { clearSessionCookie, SESSION_COOKIE } from '../config/sessionCookie.js'
import ApiError from '../lib/ApiError.js'
import User from '../models/User.js'

export default async function authenticate(req, res, next) {
  const token = req.cookies?.[SESSION_COOKIE]
  if (!token) {
    return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required'))
  }

  let payload
  try {
    payload = jwt.verify(token, getJwtSecret())
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) return next(error)
    clearSessionCookie(res)
    return next(new ApiError(401, 'INVALID_TOKEN', 'Invalid authentication token'))
  }

  if (
    payload === null ||
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !Number.isInteger(payload.ver)
  ) {
    clearSessionCookie(res)
    return next(new ApiError(401, 'INVALID_TOKEN', 'Invalid authentication token'))
  }

  const user = await User.findById(payload.sub).select('+tokenVersion')
  if (!user || user.tokenVersion !== payload.ver) {
    clearSessionCookie(res)
    return next(new ApiError(401, 'INVALID_TOKEN', 'Invalid authentication token'))
  }

  req.user = { id: payload.sub }
  return next()
}
