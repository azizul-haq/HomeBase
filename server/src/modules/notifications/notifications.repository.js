const { query } = require('../../config/db');

async function createNotification({ user_id, title, message, link }) {
  const sql = `
    INSERT INTO notifications (user_id, title, message, link)
    VALUES ($1, $2, $3, $4)
    RETURNING *;
  `;
  const res = await query(sql, [user_id, title, message, link || null]);
  return res.rows[0];
}

async function hasRecentNotification(userId, titlePrefix, link) {
  const sql = `
    SELECT id FROM notifications
    WHERE user_id = $1
      AND title ILIKE $2
      AND ($3::TEXT IS NULL OR link = $3)
      AND created_at > NOW() - INTERVAL '24 hours'
    LIMIT 1;
  `;
  const res = await query(sql, [userId, `${titlePrefix}%`, link || null]);
  return res.rows.length > 0;
}

async function listNotifications(userId, { unreadOnly = false, limit = 20, offset = 0 } = {}) {
  let sql = `
    SELECT * FROM notifications
    WHERE user_id = $1
  `;
  const params = [userId];

  if (unreadOnly) {
    sql += ` AND is_read = FALSE`;
  }

  sql += ` ORDER BY created_at DESC LIMIT $2 OFFSET $3`;
  params.push(limit, offset);

  const res = await query(sql, params);
  return res.rows;
}

async function getUnreadCount(userId) {
  const sql = `SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = FALSE`;
  const res = await query(sql, [userId]);
  return parseInt(res.rows[0]?.count || 0, 10);
}

async function markAsRead(id, userId) {
  const sql = `
    UPDATE notifications
    SET is_read = TRUE
    WHERE id = $1 AND user_id = $2
    RETURNING *;
  `;
  const res = await query(sql, [id, userId]);
  return res.rows[0] || null;
}

async function markAllAsRead(userId) {
  const sql = `
    UPDATE notifications
    SET is_read = TRUE
    WHERE user_id = $1 AND is_read = FALSE
    RETURNING id;
  `;
  const res = await query(sql, [userId]);
  return { updated_count: res.rows.length };
}

module.exports = {
  createNotification,
  hasRecentNotification,
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
