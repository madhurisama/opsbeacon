import mongoose from 'mongoose'
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../constants/incident.js'

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'open',
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    detectedAt: {
      type: Date,
      default: Date.now,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
  },
  { timestamps: true },
)

incidentSchema.index({ reporter: 1, createdAt: -1 })
incidentSchema.index({ reporter: 1, severity: 1, createdAt: -1 })
incidentSchema.index({ reporter: 1, status: 1, createdAt: -1 })
incidentSchema.index({ reporter: 1, service: 1, createdAt: -1 })

export default mongoose.model('Incident', incidentSchema)
