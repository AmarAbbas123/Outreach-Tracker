import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['create', 'delete', 'update', 'system', 'alert', 'info'],
      default: 'info',
    },
    entityType: {
      type: String,
      enum: ['client', 'campaign', 'prospect', 'template', 'task', 'link', 'dataset', 'system'],
      default: 'system',
    },
    entityId: {
      type: mongoose.Schema.Types.Mixed,
    },
    link: {
      type: String,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast queries by workspace and read status
NotificationSchema.index({ workspace: 1, isRead: 1, createdAt: -1 });

export default mongoose.model('Notification', NotificationSchema);
