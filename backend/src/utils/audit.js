const { pool } = require('../config/db');
const { emitToUser, emitToRole } = require('../config/socket');

async function logAudit(
  { actorId = null, actorRole = null, action, entityType, entityId = null, details = null, ip = null },
  conn = pool
) {
  await conn.query(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, details_json, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      actorId,
      actorRole,
      action,
      entityType,
      entityId ? String(entityId) : null,
      details ? JSON.stringify(details) : null,
      ip,
    ]
  );
}

async function createNotification(
  { userId, type, title, message, link = null, metadata = null },
  conn = pool
) {
  const [res] = await conn.query(
    `INSERT INTO notifications (user_id, type, title, message, link, metadata_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, type, title, message, link, metadata ? JSON.stringify(metadata) : null]
  );

  const payload = {
    id: res.insertId,
    user_id: userId,
    type,
    title,
    message,
    link,
    is_read: 0,
    created_at: new Date().toISOString(),
  };
  emitToUser(userId, 'notification', payload);
  return payload;
}

async function notifyAdmins({ type, title, message, link = '/admin/verifications' }, conn = pool) {
  const [admins] = await conn.query(
    `SELECT u.id FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE r.name IN ('admin', 'super_admin') AND u.status = 'active'`
  );
  for (const admin of admins) {
    await createNotification({ userId: admin.id, type, title, message, link }, conn);
  }
  emitToRole('admin', 'admin:refresh', { type });
  emitToRole('super_admin', 'admin:refresh', { type });
}

module.exports = { logAudit, createNotification, notifyAdmins };
