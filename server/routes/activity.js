import { Router } from 'express'
import ApiError from '../lib/ApiError.js'
import authenticate from '../middleware/authenticate.js'
import validate from '../middleware/validate.js'
import ActivityLog from '../models/ActivityLog.js'
import Incident from '../models/Incident.js'
import { activityQuerySchema } from '../validation/schemas.js'

const router = Router()

router.use(authenticate)

router.get('/', validate(activityQuerySchema, 'query'), async (req, res) => {
  const { incidentId, page, limit } = req.validatedQuery
  const incidentFilter = { reporter: req.user.id }
  if (incidentId) incidentFilter._id = incidentId

  const incidents = await Incident.find(incidentFilter).select('_id')
  if (incidentId && incidents.length === 0) {
    throw new ApiError(404, 'INCIDENT_NOT_FOUND', 'Incident not found')
  }

  const incidentIds = incidents.map((incident) => incident.id)
  const filter = { incident: { $in: incidentIds } }
  const [activities, total] = await Promise.all([
    ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('actor', 'name')
      .populate('incident', 'title'),
    ActivityLog.countDocuments(filter),
  ])

  res.json({
    success: true,
    data: { activities, pagination: { page, limit, total } },
  })
})

export default router
