import mongoose from 'mongoose'
import ApiError from '../lib/ApiError.js'

export default function errorHandler(err, _req, res, _next) {
  let status = 500
  let code = 'INTERNAL_ERROR'
  let message = 'Internal Server Error'
  let details

  if (err instanceof ApiError) {
    status = err.status
    code = err.code
    message = err.message
    details = err.details
  } else if (err?.code === 11000) {
    status = 409
    code = 'DUPLICATE_RESOURCE'
    message = 'A resource with that value already exists'
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400
    code = 'VALIDATION_ERROR'
    message = 'Request validation failed'
    details = Object.values(err.errors).map((fieldError) => ({
      path: fieldError.path,
      message: fieldError.message,
    }))
  } else if (err instanceof mongoose.Error.CastError || err?.status === 400) {
    status = 400
    code = 'INVALID_REQUEST'
    message = 'Invalid request'
  }

  if (status >= 500) {
    console.error(`API request failed (${err?.name || 'Error'})`)
  }

  res.status(status).json({
    success: false,
    error: { code, message, ...(details ? { details } : {}) },
  })
}
