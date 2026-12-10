import mongoose from 'mongoose';
import Notification from '../models/Notification.js';

/**
 * Creates a notification asynchronously without throwing or halting the caller.
 */
export const logNotification = async ({
  workspace,
  user,
  title,
  message,
  type = 'info',
  entityType = 'system',
  entityId,
  link,
}) => {
  try {
    if (!workspace || !title) return null;
    if (mongoose.connection.readyState !== 1 && !Notification.create?.mock) {
      return null;
    }

    return await Notification.create({
      workspace,
      user,
      title,
      message,
      type,
      entityType,
      entityId,
      link,
    });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
};
