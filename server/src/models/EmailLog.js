import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    prospect: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Prospect',
      required: true,
      index: true,
    },
    template: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailTemplate',
      default: null,
    },
    direction: {
      type: String,
      enum: ['outbound', 'inbound'],
      required: true,
    },
    subject: {
      type: String,
      trim: true,
      default: '',
    },
    body: {
      type: String,
      required: true,
    },
    loggedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    loggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { timestamps: true }
);

emailLogSchema.index({ workspace: 1, prospect: 1, loggedAt: 1 });
emailLogSchema.index(
  { workspace: 1, prospect: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);

export default mongoose.model('EmailLog', emailLogSchema);
