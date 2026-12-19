import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'
import { getJwtSecret } from '../config/jwt.js'
import {
  clearSessionCookie,
  SESSION_COOKIE,
  setSessionCookie,
} from '../config/sessionCookie.js'
import ApiError from '../lib/ApiError.js'
import authenticate from '../middleware/authenticate.js'
import validate from '../middleware/validate.js'
import User from '../models/User.js'
import { loginSchema, registerSchema } from '../validation/schemas.js'

const router = Router()
const BCRYPT_ROUNDS = 12
const DUMMY_PASSWORD_HASH = bcrypt.hash(
  'opsbeacon-dummy-password-for-timing-equalization',
  BCRYPT_ROUNDS,
)
const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests' },
    }),
})
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests' },
    }),
})
const registrationAccepted = {
  success: true,
  data: { message: 'Registration request processed' },
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  }
}

function issueToken(user) {
  return jwt.sign(
    { sub: user.id, ver: user.tokenVersion },
    getJwtSecret(),
    { expiresIn: '1h' },
  )
}

router.post('/register', registrationLimiter, validate(registerSchema), async (req, res) => {
  const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS)
  try {
    await User.create({
      name: req.body.name,
      email: req.body.email,
      passwordHash,
    })
  } catch (error) {
    if (error?.code !== 11000) throw error
  }

  res.status(202).json(registrationAccepted)
})

router.post('/login', loginLimiter, validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash +tokenVersion')
  const hash = user ? user.passwordHash : await DUMMY_PASSWORD_HASH
  const passwordMatches = await bcrypt.compare(req.body.password, hash)

  if (!passwordMatches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect')
  }

  setSessionCookie(res, issueToken(user))
  res.json({ success: true, data: { user: toPublicUser(user) } })
})

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findById(req.user.id)
  if (!user) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required')
  }

  res.json({ success: true, data: { user: toPublicUser(user) } })
})

router.post('/logout', async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE]
  if (token) {
    let payload
    try {
      payload = jwt.verify(token, getJwtSecret())
    } catch (error) {
      if (!(error instanceof jwt.JsonWebTokenError)) throw error
    }

    if (
      payload !== null &&
      typeof payload === 'object' &&
      typeof payload.sub === 'string' &&
      Number.isInteger(payload.ver)
    ) {
      await User.updateOne(
        { _id: payload.sub, tokenVersion: payload.ver },
        { $inc: { tokenVersion: 1 } },
      )
    }
  }

  clearSessionCookie(res)
  res.json({ success: true, data: { loggedOut: true } })
})

export default router
