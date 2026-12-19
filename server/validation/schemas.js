import { z } from 'zod'
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../constants/incident.js'

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier')
const email = z.string().trim().toLowerCase().email().max(254)

export const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    email,
    password: z.string().min(8).max(128),
  })
  .strict()

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1).max(128),
  })
  .strict()

export const serviceCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(2000).optional(),
  })
  .strict()

export const serviceUpdateSchema = serviceCreateSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required')

export const serviceListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export const idParamsSchema = z.object({ id: objectId }).strict()

export const incidentCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(10000),
    severity: z.enum(INCIDENT_SEVERITIES),
    serviceId: objectId,
    assigneeId: objectId.nullable().optional(),
  })
  .strict()

export const incidentUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().min(1).max(10000).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    serviceId: objectId.optional(),
    assigneeId: objectId.nullable().optional(),
    resolutionNotes: z.string().trim().max(5000).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required')

export const incidentListQuerySchema = z
  .object({
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    service: objectId.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()

export const activityQuerySchema = z
  .object({
    incidentId: objectId.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()
