const notificationsRepo = require('./notifications.repository');

async function getNotifications(userId, options) {
  const [notifications, unreadCount] = await Promise.all([
    notificationsRepo.listNotifications(userId, options),
    notificationsRepo.getUnreadCount(userId),
  ]);

  return {
    notifications,
    unread_count: unreadCount,
  };
}

async function markNotificationAsRead(id, userId) {
  const updated = await notificationsRepo.markAsRead(id, userId);
  if (!updated) {
    throw { statusCode: 404, message: 'Notification not found or access denied' };
  }
  return updated;
}

async function markAllNotificationsAsRead(userId) {
  return await notificationsRepo.markAllAsRead(userId);
}

module.exports = {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
};
