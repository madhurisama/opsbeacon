import ApiError from '../lib/ApiError.js'

export default function validate(schema, property = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[property])
    if (!result.success) {
      return next(
        new ApiError(
          400,
          'VALIDATION_ERROR',
          'Request validation failed',
          result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        ),
      )
    }

    if (property === 'query') {
      req.validatedQuery = result.data
    } else {
      req[property] = result.data
    }
    return next()
  }
}
