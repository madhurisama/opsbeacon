import { Router } from 'express'
import ApiError from '../lib/ApiError.js'
import authenticate from '../middleware/authenticate.js'
import validate from '../middleware/validate.js'
import ActivityLog from '../models/ActivityLog.js'
import Incident from '../models/Incident.js'
import Service from '../models/Service.js'
import User from '../models/User.js'
import {
  idParamsSchema,
  incidentCreateSchema,
  incidentListQuerySchema,
  incidentUpdateSchema,
} from '../validation/schemas.js'

const router = Router()

router.use(authenticate)

async function ensureOwnedService(serviceId, userId) {
  const service = await Service.exists({ _id: serviceId, createdBy: userId })
  if (!service) {
    throw new ApiError(404, 'SERVICE_NOT_FOUND', 'Service not found')
  }
}

async function ensureAssignee(assigneeId) {
  if (assigneeId && !(await User.exists({ _id: assigneeId }))) {
    throw new ApiError(400, 'INVALID_ASSIGNEE', 'Assignee not found')
  }
}

function populateIncident(query) {
  return query
    .populate('service', 'name')
    .populate('assignee', 'name')
    .populate('reporter', 'name')
}

router.get('/', validate(incidentListQuerySchema, 'query'), async (req, res) => {
  const { severity, status, service, page, limit } = req.validatedQuery
  const filter = { reporter: req.user.id }
  if (severity) filter.severity = severity
  if (status) filter.status = status
  if (service) filter.service = service

  const [incidents, total] = await Promise.all([
    populateIncident(
      Incident.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ),
    Incident.countDocuments(filter),
  ])

  res.json({
    success: true,
    data: { incidents, pagination: { page, limit, total } },
  })
})

router.post('/', validate(incidentCreateSchema), async (req, res) => {
  await ensureOwnedService(req.body.serviceId, req.user.id)
  await ensureAssignee(req.body.assigneeId)

  const incident = await Incident.create({
    title: req.body.title,
    description: req.body.description,
    severity: req.body.severity,
    service: req.body.serviceId,
    assignee: req.body.assigneeId ?? null,
    reporter: req.user.id,
  })
  await ActivityLog.create({
    incident: incident.id,
    actor: req.user.id,
    action: 'incident.created',
    changes: ['title', 'description', 'severity', 'service', 'assignee'],
  })

  res.status(201).json({
    success: true,
    data: { incident: await populateIncident(Incident.findById(incident.id)) },
  })
})

router.get('/:id', validate(idParamsSchema, 'params'), async (req, res) => {
  const incident = await populateIncident(
    Incident.findOne({ _id: req.params.id, reporter: req.user.id }),
  )
  if (!incident) {
    throw new ApiError(404, 'NOT_FOUND', 'Incident not found')
  }

  res.json({ success: true, data: { incident } })
})

router.patch(
  '/:id',
  validate(idParamsSchema, 'params'),
  validate(incidentUpdateSchema),
  async (req, res) => {
    const incident = await Incident.findOne({
      _id: req.params.id,
      reporter: req.user.id,
    })
    if (!incident) {
      throw new ApiError(404, 'NOT_FOUND', 'Incident not found')
    }

    const changes = []
    const assign = (field, value, changeName = field) => {
      const current = incident[field] == null ? null : incident[field].toString()
      const next = value == null ? null : value.toString()
      if (current !== next) {
        incident[field] = value
        changes.push(changeName)
      }
    }

    if (req.body.serviceId !== undefined) {
      await ensureOwnedService(req.body.serviceId, req.user.id)
      assign('service', req.body.serviceId, 'service')
    }
    if (req.body.assigneeId !== undefined) {
      await ensureAssignee(req.body.assigneeId)
      assign('assignee', req.body.assigneeId, 'assignee')
    }
    for (const field of ['title', 'description', 'severity', 'status', 'resolutionNotes']) {
      if (req.body[field] !== undefined && incident[field] !== req.body[field]) {
        incident[field] = req.body[field]
        changes.push(field)
      }
    }

    if (req.body.status === 'acknowledged' && !incident.acknowledgedAt) {
      incident.acknowledgedAt = new Date()
      changes.push('acknowledgedAt')
    }
    if (req.body.status === 'resolved' && !incident.resolvedAt) {
      incident.resolvedAt = new Date()
      changes.push('resolvedAt')
    } else if (req.body.status && req.body.status !== 'resolved' && incident.resolvedAt) {
      incident.resolvedAt = null
      changes.push('resolvedAt')
    }

    if (changes.length) {
      await incident.save()
      await ActivityLog.create({
        incident: incident.id,
        actor: req.user.id,
        action: 'incident.updated',
        changes: [...new Set(changes)],
      })
    }

    res.json({
      success: true,
      data: { incident: await populateIncident(Incident.findById(incident.id)) },
    })
  },
)

export default router
