import mongoose from 'mongoose'

const activityLogSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      immutable: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    action: {
      type: String,
      enum: ['incident.created', 'incident.updated'],
      required: true,
      immutable: true,
    },
    changes: {
      type: [String],
      default: [],
      immutable: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

activityLogSchema.index({ incident: 1, createdAt: -1 })
activityLogSchema.index({ actor: 1, createdAt: -1 })

export default mongoose.model('ActivityLog', activityLogSchema)
