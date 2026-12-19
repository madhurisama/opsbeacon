import { Router } from 'express'
import ApiError from '../lib/ApiError.js'
import authenticate from '../middleware/authenticate.js'
import validate from '../middleware/validate.js'
import Incident from '../models/Incident.js'
import Service from '../models/Service.js'
import {
  idParamsSchema,
  serviceCreateSchema,
  serviceListQuerySchema,
  serviceUpdateSchema,
} from '../validation/schemas.js'

const router = Router()

router.use(authenticate)

router.get('/', validate(serviceListQuerySchema, 'query'), async (req, res) => {
  const { page, limit } = req.validatedQuery
  const filter = { createdBy: req.user.id }
  const [services, total] = await Promise.all([
    Service.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Service.countDocuments(filter),
  ])
  res.json({ success: true, data: { services, pagination: { page, limit, total } } })
})

router.post('/', validate(serviceCreateSchema), async (req, res) => {
  const service = await Service.create({ ...req.body, createdBy: req.user.id })
  res.status(201).json({ success: true, data: { service } })
})

router.get('/:id', validate(idParamsSchema, 'params'), async (req, res) => {
  const service = await Service.findOne({
    _id: req.params.id,
    createdBy: req.user.id,
  })
  if (!service) {
    throw new ApiError(404, 'NOT_FOUND', 'Service not found')
  }

  res.json({ success: true, data: { service } })
})

router.patch(
  '/:id',
  validate(idParamsSchema, 'params'),
  validate(serviceUpdateSchema),
  async (req, res) => {
    const service = await Service.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.id },
      { $set: req.body },
      { new: true, runValidators: true },
    )
    if (!service) {
      throw new ApiError(404, 'NOT_FOUND', 'Service not found')
    }

    res.json({ success: true, data: { service } })
  },
)

router.delete('/:id', validate(idParamsSchema, 'params'), async (req, res) => {
  const service = await Service.findOne({
    _id: req.params.id,
    createdBy: req.user.id,
  })
  if (!service) {
    throw new ApiError(404, 'NOT_FOUND', 'Service not found')
  }

  if (await Incident.exists({ service: service.id, reporter: req.user.id })) {
    throw new ApiError(409, 'SERVICE_IN_USE', 'Service has incidents and cannot be deleted')
  }

  await service.deleteOne()
  res.json({ success: true, data: { deleted: true } })
})

export default router
