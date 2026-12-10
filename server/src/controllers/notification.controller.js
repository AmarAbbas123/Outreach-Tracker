import mongoose from 'mongoose';
import Notification from '../models/Notification.js';

// GET /notifications?unreadOnly=false&limit=30&page=1
export const listNotifications = async (req, res, next) => {
  try {
    const { unreadOnly = 'false', limit = 30, page = 1 } = req.query;
    const workspaceId = req.workspaceId;

    const filter = { workspace: workspaceId };
    if (unreadOnly === 'true') {
      filter.isRead = false;
    }

    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const skip = (pageNum - 1) * limitNum;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('user', 'name email avatar')
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ workspace: workspaceId, isRead: false }),
    ]);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /notifications/unread-count
export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      workspace: req.workspaceId,
      isRead: false,
    });

    res.json({ success: true, data: { unreadCount: count } });
  } catch (err) {
    next(err);
  }
};

// PATCH /notifications/:id/read
export const markAsRead = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, workspace: req.workspaceId },
      { $set: { isRead: true } },
      { new: true }
    ).lean();

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      workspace: req.workspaceId,
      isRead: false,
    });

    res.json({ success: true, data: { notification, unreadCount } });
  } catch (err) {
    next(err);
  }
};

// POST /notifications/mark-all-read
export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { workspace: req.workspaceId, isRead: false },
      { $set: { isRead: true } }
    );

    res.json({ success: true, message: 'All notifications marked as read.', data: { unreadCount: 0 } });
  } catch (err) {
    next(err);
  }
};

// DELETE /notifications/:id
export const deleteNotification = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      workspace: req.workspaceId,
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      workspace: req.workspaceId,
      isRead: false,
    });

    res.json({ success: true, message: 'Notification deleted.', data: { unreadCount } });
  } catch (err) {
    next(err);
  }
};

// DELETE /notifications
export const clearAllNotifications = async (req, res, next) => {
  try {
    await Notification.deleteMany({ workspace: req.workspaceId });

    res.json({ success: true, message: 'All notifications cleared.', data: { unreadCount: 0 } });
  } catch (err) {
    next(err);
  }
};
