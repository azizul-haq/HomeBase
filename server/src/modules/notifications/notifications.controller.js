const notificationsService = require('./notifications.service');

async function list(req, res, next) {
  try {
    const unreadOnly = req.query.unread === 'true';
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = parseInt(req.query.offset, 10) || 0;

    const result = await notificationsService.getNotifications(req.user.id, {
      unreadOnly,
      limit,
      offset,
    });

    res.json({
      success: true,
      data: result.notifications,
      unread_count: result.unread_count,
    });
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    const updated = await notificationsService.markNotificationAsRead(req.params.id, req.user.id);
    res.json({
      success: true,
      data: updated,
      message: 'Notification marked as read',
    });
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    const result = await notificationsService.markAllNotificationsAsRead(req.user.id);
    res.json({
      success: true,
      data: result,
      message: 'All notifications marked as read',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  markRead,
  markAllRead,
};
