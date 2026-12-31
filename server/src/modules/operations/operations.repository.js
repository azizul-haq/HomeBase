const { query, getClient } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');
const { parseEntityIdSearch } = require('../../utils/entityId');

// 1. MECHANICS
async function listMechanics(ownerId, queryParams = {}) {
  let where = `WHERE m.owner_id = $1`;
  const params = [ownerId];
  const search = queryParams.search ? String(queryParams.search).trim() : '';
  if (search) {
    const mecId = parseEntityIdSearch(search, 'MEC');
    params.push(`%${search}%`);
    let cond = `(m.name ILIKE $${params.length} OR m.skill ILIKE $${params.length} OR m.phone ILIKE $${params.length}`;
    if (mecId !== null) {
      params.push(mecId);
      cond += ` OR m.id = $${params.length}`;
    }
    cond += ')';
    where += ` AND ${cond}`;
  }
  const sql = `
    SELECT m.*, 
      (SELECT COUNT(*) FROM maintenance_requests mr WHERE mr.mechanic_id = m.id AND mr.status IN ('ASSIGNED', 'IN_PROGRESS')) as active_tasks_count
    FROM mechanics m
    ${where}
    ORDER BY m.is_active DESC, m.name ASC;
  `;
  const res = await query(sql, params);
  return res.rows;
}

async function findMechanicById(id, ownerId) {
  const sql = `SELECT * FROM mechanics WHERE id = $1 AND owner_id = $2`;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0] || null;
}

async function createMechanic(ownerId, data) {
  const sql = `
    INSERT INTO mechanics (owner_id, name, skill, phone, address, is_active)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *;
  `;
  const res = await query(sql, [
    ownerId,
    data.name,
    data.skill,
    data.phone,
    data.address || null,
    data.is_active !== undefined ? data.is_active : true,
  ]);
  return res.rows[0];
}

async function updateMechanic(id, ownerId, data) {
  const fields = [];
  const params = [id, ownerId];

  if (data.name !== undefined) {
    fields.push(`name = $${params.length + 1}`);
    params.push(data.name);
  }
  if (data.skill !== undefined) {
    fields.push(`skill = $${params.length + 1}`);
    params.push(data.skill);
  }
  if (data.phone !== undefined) {
    fields.push(`phone = $${params.length + 1}`);
    params.push(data.phone);
  }
  if (data.address !== undefined) {
    fields.push(`address = $${params.length + 1}`);
    params.push(data.address || null);
  }
  if (data.is_active !== undefined) {
    fields.push(`is_active = $${params.length + 1}`);
    params.push(data.is_active);
  }

  if (fields.length === 0) return findMechanicById(id, ownerId);

  const sql = `UPDATE mechanics SET ${fields.join(', ')} WHERE id = $1 AND owner_id = $2 RETURNING *`;
  const res = await query(sql, params);
  return res.rows[0] || null;
}

async function deleteMechanic(id, ownerId) {
  // Check active tasks
  const checkRes = await query(
    `SELECT COUNT(*) as count FROM maintenance_requests WHERE mechanic_id = $1 AND status IN ('ASSIGNED', 'IN_PROGRESS')`,
    [id]
  );
  const activeTasks = parseInt(checkRes.rows[0].count, 10);
  if (activeTasks > 0) {
    throw {
      statusCode: 400,
      message: `Cannot delete mechanic: currently assigned to ${activeTasks} active maintenance task(s). Deactivate instead.`,
    };
  }

  const res = await query(`DELETE FROM mechanics WHERE id = $1 AND owner_id = $2 RETURNING id`, [id, ownerId]);
  return res.rows[0] || null;
}

// 2. MAINTENANCE REQUESTS
async function listMaintenance(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      mr.id,
      mr.owner_id,
      mr.building_id,
      mr.unit_id,
      mr.raised_by,
      mr.title,
      mr.description,
      mr.category,
      mr.priority,
      mr.status,
      mr.mechanic_id,
      mr.cost,
      mr.photo_url,
      mr.resolved_at,
      mr.created_at,
      mr.updated_at,
      b.name as building_name,
      u.unit_no,
      r.name as raised_by_name,
      r.role as raised_by_role,
      m.name as mechanic_name,
      m.phone as mechanic_phone,
      m.skill as mechanic_skill,
      (SELECT id FROM expenses WHERE maintenance_request_id = mr.id LIMIT 1) as linked_expense_id
  `;

  const fromClause = `
    FROM maintenance_requests mr
    JOIN buildings b ON b.id = mr.building_id
    LEFT JOIN units u ON u.id = mr.unit_id
    JOIN users r ON r.id = mr.raised_by
    LEFT JOIN mechanics m ON m.id = mr.mechanic_id
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['mr.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['mr.title', 'mr.description', 'mr.category', 'b.name', 'u.unit_no', 'm.name'],
    idSearch: [
      { column: 'mr.id', prefix: 'MNT' },
      { column: 'mr.unit_id', prefix: 'UNT' },
      { column: 'mr.building_id', prefix: 'BLD' },
    ],
    filterMappings: {
      status: 'mr.status',
      priority: 'mr.priority',
      building_id: 'mr.building_id',
      mechanic_id: 'mr.mechanic_id',
    },
    sortWhitelist: ['created_at', 'priority', 'status', 'cost'],
    defaultSort: 'mr.created_at',
    defaultOrder: 'desc',
  });

  const [dataRes, countRes] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countRes.rows[0]?.total || 0, page, limit);

  return {
    data: dataRes.rows,
    meta,
  };
}

async function findMaintenanceById(id, ownerId) {
  const sql = `
    SELECT 
      mr.*,
      b.name as building_name,
      u.unit_no,
      r.name as raised_by_name,
      r.role as raised_by_role,
      m.name as mechanic_name,
      m.phone as mechanic_phone,
      m.skill as mechanic_skill,
      (SELECT id FROM expenses WHERE maintenance_request_id = mr.id LIMIT 1) as linked_expense_id
    FROM maintenance_requests mr
    JOIN buildings b ON b.id = mr.building_id
    LEFT JOIN units u ON u.id = mr.unit_id
    JOIN users r ON r.id = mr.raised_by
    LEFT JOIN mechanics m ON m.id = mr.mechanic_id
    WHERE mr.id = $1 AND mr.owner_id = $2
  `;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0] || null;
}

async function createMaintenance(ownerId, userId, data) {
  // H2: Validate referenced building (and unit) belong to this owner
  const bCheck = await query(
    `SELECT id FROM buildings WHERE id = $1 AND owner_id = $2 LIMIT 1`,
    [data.building_id, ownerId]
  );
  if (bCheck.rows.length === 0) {
    throw { statusCode: 404, message: 'Building not found in your workspace' };
  }
  if (data.unit_id) {
    const uCheck = await query(
      `SELECT id FROM units WHERE id = $1 AND building_id = $2 LIMIT 1`,
      [data.unit_id, data.building_id]
    );
    if (uCheck.rows.length === 0) {
      throw { statusCode: 400, message: 'Unit does not belong to the selected building in your workspace' };
    }
  }

  const sql = `
    INSERT INTO maintenance_requests (
      owner_id, building_id, unit_id, raised_by, title, description, category, priority, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'OPEN')
    RETURNING *;
  `;
  const res = await query(sql, [
    ownerId,
    data.building_id,
    data.unit_id || null,
    userId,
    data.title,
    data.description || null,
    data.category || 'General',
    data.priority || 'MEDIUM',
  ]);
  const req = res.rows[0];

  // Log activity
  await query(
    `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
     VALUES ($1, $2, 'MAINTENANCE_CREATED', 'maintenance_requests', $3, $4)`,
    [ownerId, userId, req.id, JSON.stringify({ title: req.title, priority: req.priority })]
  );

  return findMaintenanceById(req.id, ownerId);
}

async function assignMechanic(id, ownerId, userId, mechanicId) {
  const mr = await findMaintenanceById(id, ownerId);
  if (!mr) throw { statusCode: 404, message: 'Maintenance request not found' };

  const mech = await findMechanicById(mechanicId, ownerId);
  if (!mech) throw { statusCode: 404, message: 'Mechanic not found' };

  const res = await query(
    `UPDATE maintenance_requests
     SET mechanic_id = $1, status = 'ASSIGNED', updated_at = NOW()
     WHERE id = $2 AND owner_id = $3
     RETURNING *`,
    [mechanicId, id, ownerId]
  );

  await query(
    `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
     VALUES ($1, $2, 'MAINTENANCE_ASSIGNED', 'maintenance_requests', $3, $4)`,
    [ownerId, userId, id, JSON.stringify({ mechanic_name: mech.name, mechanic_phone: mech.phone })]
  );

  return findMaintenanceById(id, ownerId);
}

const VALID_STATE_TRANSITIONS = {
  OPEN: ['ASSIGNED', 'IN_PROGRESS', 'CANCELLED'],
  ASSIGNED: ['IN_PROGRESS', 'RESOLVED', 'CANCELLED'],
  IN_PROGRESS: ['RESOLVED', 'CANCELLED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
};

async function updateMaintenanceStatus(id, ownerId, userId, { status, cost, create_expense, expense_category_id }) {
  const mr = await findMaintenanceById(id, ownerId);
  if (!mr) throw { statusCode: 404, message: 'Maintenance request not found' };

  if (mr.status !== status) {
    const allowed = VALID_STATE_TRANSITIONS[mr.status] || [];
    if (!allowed.includes(status)) {
      throw {
        statusCode: 400,
        message: `Invalid status transition: cannot change from ${mr.status} to ${status}. Allowed next steps: ${allowed.join(', ') || 'None (terminal)'}`,
      };
    }
  }

  const fields = ['status = $1', 'updated_at = NOW()'];
  const params = [status, id, ownerId];

  if (cost !== undefined && cost !== null) {
    fields.push(`cost = $${params.length + 1}`);
    params.push(cost);
  }

  if (status === 'RESOLVED') {
    fields.push(`resolved_at = NOW()`);
  }

  const sql = `
    UPDATE maintenance_requests
    SET ${fields.join(', ')}
    WHERE id = $2 AND owner_id = $3
    RETURNING *;
  `;
  const res = await query(sql, params);
  const updatedReq = res.rows[0];

  // Optional: create linked expense (BR-6.12)
  let linkedExpense = null;
  if (status === 'RESOLVED' && create_expense && Number(cost) > 0) {
    const expensesRepo = require('../expenses/expenses.repository');
    // Check if category exists or pick first
    let catId = expense_category_id;
    if (!catId) {
      const cats = await expensesRepo.listCategories(ownerId);
      const maintCat = cats.find((c) => c.name.toLowerCase().includes('maintenance')) || cats[0];
      catId = maintCat?.id;
    }

    if (catId) {
      linkedExpense = await expensesRepo.createExpense(ownerId, userId, {
        category_id: catId,
        building_id: mr.building_id,
        amount: Number(cost),
        expense_date: new Date().toISOString().split('T')[0],
        description: `Maintenance repair: ${mr.title}`,
        paid_to: mr.mechanic_name || 'Service Vendor',
        maintenance_request_id: mr.id,
      });
    }
  }

  // Activity Log
  await query(
    `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
     VALUES ($1, $2, 'MAINTENANCE_STATUS_UPDATED', 'maintenance_requests', $3, $4)`,
    [ownerId, userId, id, JSON.stringify({ old_status: mr.status, new_status: status, cost })]
  );

  // Notification for raised_by user (route tenants to resident service desk)
  const targetLink =
    mr.raised_by_role === 'TENANT' ? '/portal/service-desk' : '/operations/maintenance';
  await query(
    `INSERT INTO notifications (user_id, title, message, link)
     VALUES ($1, $2, $3, $4)`,
    [
      mr.raised_by,
      `Maintenance Ticket ${status}: ${mr.title}`,
      `Your maintenance ticket for Unit ${mr.unit_no || 'Common Area'} has transitioned to ${status}.`,
      targetLink,
    ]
  );

  const result = await findMaintenanceById(id, ownerId);
  return {
    ...result,
    created_expense: linkedExpense,
  };
}

// 3. COMPLAINTS
async function listComplaints(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      c.id,
      c.owner_id,
      c.tenant_id,
      c.subject,
      c.description,
      c.status,
      c.response,
      c.responded_at,
      c.created_at,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      u.name as responded_by_name
  `;

  const fromClause = `
    FROM complaints c
    JOIN tenants t ON t.id = c.tenant_id
    LEFT JOIN users u ON u.id = c.responded_by
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['c.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['c.subject', 'c.description', 't.full_name'],
    idSearch: [
      { column: 'c.id', prefix: 'CMP' },
      { column: 'c.tenant_id', prefix: 'TEN' },
    ],
    filterMappings: {
      status: 'c.status',
      tenant_id: 'c.tenant_id',
    },
    sortWhitelist: ['created_at', 'status'],
    defaultSort: 'c.created_at',
    defaultOrder: 'desc',
  });

  const [dataRes, countRes] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countRes.rows[0]?.total || 0, page, limit);

  return {
    data: dataRes.rows,
    meta,
  };
}

async function findComplaintById(id, ownerId) {
  const sql = `
    SELECT 
      c.*,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      t.user_id as tenant_user_id,
      u.name as responded_by_name
    FROM complaints c
    JOIN tenants t ON t.id = c.tenant_id
    LEFT JOIN users u ON u.id = c.responded_by
    WHERE c.id = $1 AND c.owner_id = $2
  `;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0] || null;
}

async function createComplaint(ownerId, data) {
  // H2: Validate tenant belongs to this owner
  const tCheck = await query(
    `SELECT id FROM tenants WHERE id = $1 AND owner_id = $2 LIMIT 1`,
    [data.tenant_id, ownerId]
  );
  if (tCheck.rows.length === 0) {
    throw { statusCode: 404, message: 'Tenant not found in your workspace' };
  }

  const sql = `
    INSERT INTO complaints (owner_id, tenant_id, subject, description, status)
    VALUES ($1, $2, $3, $4, 'OPEN')
    RETURNING *;
  `;
  const res = await query(sql, [
    ownerId,
    data.tenant_id,
    data.subject,
    data.description,
  ]);
  return findComplaintById(res.rows[0].id, ownerId);
}

async function respondComplaint(id, ownerId, userId, { status, response }) {
  const c = await findComplaintById(id, ownerId);
  if (!c) throw { statusCode: 404, message: 'Complaint not found' };

  const sql = `
    UPDATE complaints
    SET status = $1, response = $2, responded_by = $3, responded_at = NOW()
    WHERE id = $4 AND owner_id = $5
    RETURNING *;
  `;
  const res = await query(sql, [status, response, userId, id, ownerId]);

  // Log activity
  await query(
    `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
     VALUES ($1, $2, 'COMPLAINT_RESPONDED', 'complaints', $3, $4)`,
    [ownerId, userId, id, JSON.stringify({ status, tenant_name: c.tenant_name })]
  );

  // Notify tenant user if linked
  if (c.tenant_user_id) {
    await query(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [
        c.tenant_user_id,
        `Complaint ${status}: ${c.subject}`,
        `Management response: "${response}"`,
        `/portal/service-desk`,
      ]
    );
  }

  return findComplaintById(id, ownerId);
}

// 4. NOTICES
async function listNotices(ownerId, queryParams = {}) {
  let where = `WHERE n.owner_id = $1`;
  const params = [ownerId];

  if (queryParams.building_id) {
    if (queryParams.building_id === 'all') {
      where += ` AND n.building_id IS NULL`;
    } else {
      where += ` AND (n.building_id IS NULL OR n.building_id = $${params.length + 1})`;
      params.push(queryParams.building_id);
    }
  }

  if (queryParams.active_only === 'true') {
    where += ` AND (n.expires_on IS NULL OR n.expires_on >= CURRENT_DATE)`;
  }

  const noticeSearch = queryParams.search ? String(queryParams.search).trim() : '';
  if (noticeSearch) {
    const ntcId = parseEntityIdSearch(noticeSearch, 'NTC');
    params.push(`%${noticeSearch}%`);
    let cond = `(n.title ILIKE $${params.length} OR n.body ILIKE $${params.length}`;
    if (ntcId !== null) {
      params.push(ntcId);
      cond += ` OR n.id = $${params.length}`;
    }
    cond += ')';
    where += ` AND ${cond}`;
  }

  const sql = `
    SELECT 
      n.*,
      b.name as building_name,
      u.name as created_by_name
    FROM notices n
    LEFT JOIN buildings b ON b.id = n.building_id
    LEFT JOIN users u ON u.id = n.created_by
    ${where}
    ORDER BY n.is_pinned DESC, n.publish_on DESC, n.created_at DESC;
  `;
  const res = await query(sql, params);
  return res.rows;
}

async function findNoticeById(id, ownerId) {
  const sql = `
    SELECT n.*, b.name as building_name, u.name as created_by_name
    FROM notices n
    LEFT JOIN buildings b ON b.id = n.building_id
    LEFT JOIN users u ON u.id = n.created_by
    WHERE n.id = $1 AND n.owner_id = $2
  `;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0] || null;
}

async function createNotice(ownerId, userId, data) {
  // H2: Validate optional building belongs to this owner
  if (data.building_id) {
    const bCheck = await query(
      `SELECT id FROM buildings WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [data.building_id, ownerId]
    );
    if (bCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Building not found in your workspace' };
    }
  }

  const sql = `
    INSERT INTO notices (
      owner_id, building_id, title, body, is_pinned, publish_on, expires_on, created_by
    ) VALUES ($1, $2, $3, $4, $5, COALESCE($6, CURRENT_DATE), $7, $8)
    RETURNING *;
  `;
  const res = await query(sql, [
    ownerId,
    data.building_id || null,
    data.title,
    data.body,
    data.is_pinned || false,
    data.publish_on || null,
    data.expires_on || null,
    userId,
  ]);

  // Log activity
  await query(
    `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
     VALUES ($1, $2, 'NOTICE_PUBLISHED', 'notices', $3, $4)`,
    [ownerId, userId, res.rows[0].id, JSON.stringify({ title: data.title, is_pinned: data.is_pinned })]
  );

  return findNoticeById(res.rows[0].id, ownerId);
}

async function updateNotice(id, ownerId, data) {
  if (data.building_id) {
    const bCheck = await query(
      `SELECT id FROM buildings WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [data.building_id, ownerId]
    );
    if (bCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Building not found in your workspace' };
    }
  }

  const fields = [];
  const params = [id, ownerId];

  if (data.building_id !== undefined) {
    fields.push(`building_id = $${params.length + 1}`);
    params.push(data.building_id || null);
  }
  if (data.title !== undefined) {
    fields.push(`title = $${params.length + 1}`);
    params.push(data.title);
  }
  if (data.body !== undefined) {
    fields.push(`body = $${params.length + 1}`);
    params.push(data.body);
  }
  if (data.is_pinned !== undefined) {
    fields.push(`is_pinned = $${params.length + 1}`);
    params.push(data.is_pinned);
  }
  if (data.publish_on !== undefined) {
    fields.push(`publish_on = $${params.length + 1}`);
    params.push(data.publish_on);
  }
  if (data.expires_on !== undefined) {
    fields.push(`expires_on = $${params.length + 1}`);
    params.push(data.expires_on || null);
  }

  if (fields.length === 0) return findNoticeById(id, ownerId);

  const sql = `UPDATE notices SET ${fields.join(', ')} WHERE id = $1 AND owner_id = $2 RETURNING id`;
  const res = await query(sql, params);
  if (res.rows.length === 0) return null;

  return findNoticeById(id, ownerId);
}

async function deleteNotice(id, ownerId) {
  const res = await query(`DELETE FROM notices WHERE id = $1 AND owner_id = $2 RETURNING id`, [id, ownerId]);
  return res.rows[0] || null;
}

// 5. ACTIVITY LOGS
async function listActivityLogs(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      al.id,
      al.owner_id,
      al.user_id,
      al.action,
      al.entity,
      al.entity_id,
      al.details,
      al.ip,
      al.created_at,
      u.name as user_name,
      u.email as user_email,
      u.role as user_role
  `;

  const fromClause = `
    FROM activity_logs al
    LEFT JOIN users u ON u.id = al.user_id
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['al.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['al.action', 'al.entity', 'u.name', 'u.email'],
    idSearch: [{ column: 'al.id', prefix: 'LOG' }],
    filterMappings: {
      action: 'al.action',
      entity: 'al.entity',
      user_id: 'al.user_id',
    },
    sortWhitelist: ['created_at', 'action', 'entity'],
    defaultSort: 'al.created_at',
    defaultOrder: 'desc',
  });

  const [dataRes, countRes] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countRes.rows[0]?.total || 0, page, limit);

  return {
    data: dataRes.rows,
    meta,
  };
}

// 5b. IMMUTABLE DELETION & VOID AUDIT LOGS (Owner-only read)
async function listDeletionAuditLogs(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT
      dal.id,
      dal.owner_id,
      dal.actor_id,
      dal.actor_name,
      dal.actor_role,
      dal.action_type,
      dal.entity_type,
      dal.entity_id,
      dal.entity_code,
      dal.summary,
      dal.snapshot,
      dal.ip_address,
      dal.created_at
  `;

  const fromClause = `FROM deletion_audit_logs dal`;

  const whereClauses = ['dal.owner_id = $1'];
  if (String(queryParams.staff_only || '').toLowerCase() === 'true') {
    whereClauses.push(`dal.actor_role != 'OWNER'`);
  }

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses,
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['dal.actor_name', 'dal.entity_type', 'dal.entity_code', 'dal.summary'],
    filterMappings: {
      entity_type: 'dal.entity_type',
      action_type: 'dal.action_type',
    },
    sortWhitelist: ['created_at', 'action_type', 'entity_type', 'actor_name'],
    defaultSort: 'dal.created_at',
    defaultOrder: 'desc',
  });

  const summarySql = `
    SELECT
      COUNT(*)::int AS total_deletions,
      COUNT(CASE WHEN actor_role != 'OWNER' THEN 1 END)::int AS staff_deletions,
      COUNT(CASE WHEN action_type = 'VOID' THEN 1 END)::int AS voids_count,
      COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END)::int AS last_7_days
    FROM deletion_audit_logs
    WHERE owner_id = $1;
  `;

  const [dataRes, countRes, summaryRes] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
    query(summarySql, [ownerId]),
  ]);

  const meta = buildPaginationMeta(countRes.rows[0]?.total || 0, page, limit);

  return {
    data: dataRes.rows,
    meta,
    summary: summaryRes.rows[0] || {
      total_deletions: 0,
      staff_deletions: 0,
      voids_count: 0,
      last_7_days: 0,
    },
  };
}

// 6. SCOPED COMPLAINT TARGETS (for complaint.manage staff without tenant.manage)
async function listComplaintTargets(ownerId) {
  const sql = `
    SELECT
      t.id AS tenant_id,
      t.full_name,
      u.unit_no,
      b.name AS building_name
    FROM tenants t
    LEFT JOIN LATERAL (
      SELECT id, unit_id
      FROM agreements
      WHERE tenant_id = t.id AND status = 'ACTIVE'
      ORDER BY id DESC
      LIMIT 1
    ) a ON true
    LEFT JOIN units u ON u.id = a.unit_id
    LEFT JOIN buildings b ON b.id = u.building_id
    WHERE t.owner_id = $1 AND t.status = 'ACTIVE'
    ORDER BY t.full_name ASC
  `;
  const res = await query(sql, [ownerId]);
  return res.rows;
}

module.exports = {
  listMechanics,
  findMechanicById,
  createMechanic,
  updateMechanic,
  deleteMechanic,
  listMaintenance,
  findMaintenanceById,
  createMaintenance,
  assignMechanic,
  updateMaintenanceStatus,
  listComplaints,
  findComplaintById,
  createComplaint,
  respondComplaint,
  listNotices,
  findNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
  listActivityLogs,
  listDeletionAuditLogs,
  listComplaintTargets,
};
