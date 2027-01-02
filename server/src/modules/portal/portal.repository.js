const crypto = require('crypto');
const { query, getClient } = require('../../config/db');

async function getTenantProfileByUserId(userId) {
  const sql = `
    SELECT t.*, u.email as account_email
    FROM tenants t
    JOIN users u ON u.id = t.user_id
    WHERE t.user_id = $1;
  `;
  const res = await query(sql, [userId]);
  return res.rows[0] || null;
}

async function getTenantDashboard(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) {
    throw { statusCode: 404, message: 'Tenant profile not linked to this user account.' };
  }

  // 1. Fetch active lease agreement
  const agRes = await query(
    `SELECT 
       a.*,
       u.building_id,
       u.unit_no,
       u.area_sqft,
       b.name as building_name,
       b.address as building_address,
       (a.end_date - CURRENT_DATE) as days_until_expiry
     FROM agreements a
     JOIN units u ON u.id = a.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE a.tenant_id = $1 AND a.status = 'ACTIVE'
     LIMIT 1`,
    [tenant.id]
  );

  const agreement = agRes.rows[0] || null;

  // 2. Fetch outstanding invoices & dues
  const invRes = await query(
    `SELECT 
       id, invoice_no, billing_month, due_date, total, paid_amount, 
       (total - paid_amount) as due_amount, status
     FROM invoices
     WHERE tenant_id = $1 AND status IN ('UNPAID', 'PARTIAL')
     ORDER BY due_date ASC`,
    [tenant.id]
  );

  const unpaidInvoices = invRes.rows;
  const totalDues = unpaidInvoices.reduce((sum, inv) => sum + Number(inv.due_amount), 0);

  // 3. Deposit balances
  let advanceBalance = 0;
  let securityBalance = 0;
  if (agreement) {
    const depRes = await query(
      `SELECT kind, txn, SUM(amount) as sum_amt
       FROM deposit_transactions
       WHERE agreement_id = $1
       GROUP BY kind, txn`,
      [agreement.id]
    );

    let advRec = 0, advAdj = 0, advRef = 0;
    let secRec = 0, secDed = 0, secRef = 0;

    depRes.rows.forEach((r) => {
      const amt = Number(r.sum_amt) || 0;
      if (r.kind === 'ADVANCE_RENT') {
        if (r.txn === 'RECEIVED') advRec += amt;
        else if (r.txn === 'ADJUSTED') advAdj += amt;
        else if (r.txn === 'REFUNDED') advRef += amt;
      } else if (r.kind === 'SECURITY') {
        if (r.txn === 'RECEIVED') secRec += amt;
        else if (r.txn === 'DEDUCTED') secDed += amt;
        else if (r.txn === 'REFUNDED') secRef += amt;
      }
    });

    advanceBalance = Math.max(0, advRec - advAdj - advRef);
    securityBalance = Math.max(0, secRec - secDed - secRef);
  }

  // 4. Recent payments (last 5)
  const payRes = await query(
    `SELECT p.*, i.invoice_no
     FROM payments p
     JOIN invoices i ON i.id = p.invoice_id
     WHERE p.tenant_id = $1 AND p.is_void = FALSE
     ORDER BY p.paid_on DESC, p.id DESC
     LIMIT 5`,
    [tenant.id]
  );

  // 5. Active notices for their building or all buildings + workspace name + open ticket counts
  const buildingId = agreement ? agreement.building_id : null;
  const [noticeRes, licRes, openMaintRes, openCompRes] = await Promise.all([
    query(
      `SELECT n.*, b.name AS building_name
       FROM notices n
       LEFT JOIN buildings b ON b.id = n.building_id
       WHERE n.owner_id = $1
         AND (n.building_id IS NULL OR n.building_id = $2)
         AND (n.expires_on IS NULL OR n.expires_on >= CURRENT_DATE)
       ORDER BY n.is_pinned DESC, n.publish_on DESC
       LIMIT 5`,
      [tenant.owner_id, buildingId]
    ),
    query(
      `SELECT workspace_name FROM owner_licenses WHERE owner_id = $1 LIMIT 1`,
      [tenant.owner_id]
    ),
    query(
      `SELECT COUNT(*)::int AS cnt
       FROM maintenance_requests
       WHERE raised_by = $1 AND status NOT IN ('RESOLVED', 'CLOSED', 'CANCELLED')`,
      [userId]
    ),
    query(
      `SELECT COUNT(*)::int AS cnt
       FROM complaints
       WHERE tenant_id = $1 AND status NOT IN ('RESOLVED', 'REJECTED')`,
      [tenant.id]
    ),
  ]);

  const nextDueDate = unpaidInvoices[0]?.due_date || null;

  return {
    workspace_name: licRes.rows[0]?.workspace_name || null,
    tenant: {
      id: tenant.id,
      full_name: tenant.full_name,
      phone: tenant.phone,
      email: tenant.email || tenant.account_email,
      nid_verified: tenant.nid_verified,
      photo_url: tenant.photo_url || null,
    },
    lease: agreement,
    financials: {
      total_outstanding_dues: totalDues,
      advance_balance: advanceBalance,
      security_balance: securityBalance,
      unpaid_invoices_count: unpaidInvoices.length,
      next_due_date: nextDueDate,
    },
    open_maintenance_count: openMaintRes.rows[0]?.cnt || 0,
    open_complaints_count: openCompRes.rows[0]?.cnt || 0,
    unpaid_invoices: unpaidInvoices,
    recent_payments: payRes.rows,
    notices: noticeRes.rows,
  };
}

async function getTenantInvoices(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const sql = `
    SELECT 
      i.*,
      (i.total - i.paid_amount) as due_amount,
      u.unit_no,
      b.name as building_name
    FROM invoices i
    JOIN units u ON u.id = i.unit_id
    JOIN buildings b ON b.id = i.building_id
    WHERE i.tenant_id = $1
    ORDER BY i.billing_month DESC, i.id DESC;
  `;
  const res = await query(sql, [tenant.id]);
  const invoices = res.rows;

  if (invoices.length > 0) {
    const invIds = invoices.map((inv) => inv.id);
    const itemsRes = await query(
      `SELECT id, invoice_id, item_type, description, quantity, unit_price, amount
       FROM invoice_items
       WHERE invoice_id = ANY($1)
       ORDER BY id ASC`,
      [invIds]
    );
    const itemMap = new Map();
    for (const item of itemsRes.rows) {
      if (!itemMap.has(item.invoice_id)) itemMap.set(item.invoice_id, []);
      itemMap.get(item.invoice_id).push(item);
    }
    for (const inv of invoices) {
      inv.items = itemMap.get(inv.id) || [];
    }
  }

  return invoices;
}

async function getTenantPayments(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const sql = `
    SELECT 
      p.*,
      i.invoice_no,
      i.billing_month
    FROM payments p
    JOIN invoices i ON i.id = p.invoice_id
    WHERE p.tenant_id = $1 AND p.is_void = FALSE
    ORDER BY p.paid_on DESC, p.id DESC;
  `;
  const res = await query(sql, [tenant.id]);
  return res.rows;
}

async function getNextPortalReceiptNo(client, yyyymm) {
  await client.query(`SELECT pg_advisory_xact_lock(hashtext('seq_receipt_' || $1))`, [yyyymm]);
  const prefix = `REC-${yyyymm}-`;
  const lastRes = await client.query(
    `SELECT receipt_no FROM payments WHERE receipt_no LIKE $1 ORDER BY id DESC LIMIT 1`,
    [`${prefix}%`]
  );
  let seq = 1;
  if (lastRes.rows.length > 0) {
    const parts = String(lastRes.rows[0].receipt_no || '').split('-');
    const lastSeq = parseInt(parts[2], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

async function processOnlineMockPayment(userId, { invoice_id, amount, gateway = 'BKASH', reference_no = '' }) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock invoice row
    const invRes = await client.query(
      `SELECT * FROM invoices WHERE id = $1 AND tenant_id = $2 FOR UPDATE`,
      [invoice_id, tenant.id]
    );

    if (invRes.rows.length === 0) {
      throw { statusCode: 404, message: 'Invoice not found or does not belong to you' };
    }

    const invoice = invRes.rows[0];
    if (String(invoice.status || '').toUpperCase() === 'CANCELLED') {
      throw { statusCode: 400, message: 'Cannot pay a cancelled invoice' };
    }

    const totalAmount = Number(invoice.total);
    const paidSoFar = Number(invoice.paid_amount);
    const dueAmount = Math.round((totalAmount - paidSoFar) * 100) / 100;

    if (dueAmount <= 0 || invoice.status === 'PAID') {
      throw { statusCode: 400, message: 'Invoice is already fully paid' };
    }

    let payAmount = Math.round(Number(amount) * 100) / 100;
    if (payAmount <= 0) {
      throw { statusCode: 400, message: 'Payment amount must be greater than zero' };
    }

    if (payAmount > dueAmount + 0.001) {
      throw {
        statusCode: 400,
        message: `Amount exceeds current due balance of BDT ${dueAmount.toFixed(2)}`,
      };
    }
    payAmount = Math.min(payAmount, dueAmount);

    // 2. Generate Receipt Number (standardized REC-YYYYMM-xxxx, always <= 30 chars)
    const { getDhakaMonthBounds } = require('../../utils/dateDhaka');
    const { ym } = getDhakaMonthBounds();
    const yyyymm = ym.replace('-', '');
    const receiptNo = await getNextPortalReceiptNo(client, yyyymm);

    // 3. Map gateway safely to valid PostgreSQL payment_method enum
    const gatewayKey = String(gateway || 'BKASH').toUpperCase();
    const methodMap = {
      BKASH: 'BKASH',
      NAGAD: 'NAGAD',
      BANK: 'BANK',
      CARD: 'BANK',
      ONLINE_MOCK: 'ONLINE_MOCK',
    };
    const labelMap = {
      BKASH: 'bKash',
      NAGAD: 'Nagad',
      BANK: 'Bank Transfer',
      CARD: 'Debit / Credit Card',
      ONLINE_MOCK: 'Online Sandbox',
    };
    const dbMethod = methodMap[gatewayKey] || 'ONLINE_MOCK';
    const gatewayLabel = labelMap[gatewayKey] || gatewayKey;
    const cleanRef = reference_no || `${gatewayKey}-${Date.now().toString().slice(-6)}`;

    // 4. Insert Payment record
    const paySql = `
      INSERT INTO payments (
        owner_id, invoice_id, tenant_id, receipt_no, amount, method, reference_no, paid_on, received_by, note
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, NULL, $8)
      RETURNING *;
    `;
    const payRes = await client.query(paySql, [
      invoice.owner_id,
      invoice.id,
      tenant.id,
      receiptNo,
      payAmount,
      dbMethod,
      cleanRef,
      `Online Sandbox Payment via ${gatewayLabel}`,
    ]);
    const payment = payRes.rows[0];

    // 4. Update Invoice
    const newPaid = Number(invoice.paid_amount) + payAmount;
    const isFullyPaid = newPaid >= Number(invoice.total) - 0.001;
    const newStatus = isFullyPaid ? 'PAID' : 'PARTIAL';

    await client.query(
      `UPDATE invoices
       SET paid_amount = $1, status = $2, updated_at = NOW()
       WHERE id = $3`,
      [newPaid, newStatus, invoice.id]
    );

    // 5. Activity Log
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'ONLINE_PAYMENT_PROCESSED', 'payments', $3, $4)`,
      [
        invoice.owner_id,
        userId,
        payment.id,
        JSON.stringify({
          receipt_no: receiptNo,
          invoice_no: invoice.invoice_no,
          amount: payAmount,
          gateway,
          new_status: newStatus,
        }),
      ]
    );

    // 6. Notifications for Owner & Tenant
    await client.query(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [
        invoice.owner_id,
        `Online Payment: ৳${payAmount.toFixed(2)} received`,
        `Tenant ${tenant.full_name} paid ৳${payAmount.toFixed(2)} for Invoice ${invoice.invoice_no} via ${gateway}.`,
        `/billing/invoices/${invoice.id}`,
      ]
    );

    await client.query(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [
        userId,
        `Payment Confirmed: ৳${payAmount.toFixed(2)}`,
        `Your payment for Invoice ${invoice.invoice_no} has been received. Receipt: ${receiptNo}.`,
        `/portal/invoices`,
      ]
    );

    await client.query('COMMIT');

    return {
      payment,
      receipt_no: receiptNo,
      invoice_status: newStatus,
      paid_amount: newPaid,
      remaining_due: Math.max(0, Number(invoice.total) - newPaid),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function createTenantMaintenance(userId, { title, description, category, priority, photo_url }) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  // Find tenant active agreement to get building and unit
  const agRes = await query(
    `SELECT u.building_id, a.unit_id 
     FROM agreements a
     JOIN units u ON u.id = a.unit_id
     WHERE a.tenant_id = $1 AND a.status = 'ACTIVE' 
     LIMIT 1`,
    [tenant.id]
  );
  if (agRes.rows.length === 0) {
    throw { statusCode: 400, message: 'You do not have an active lease agreement to open tickets for.' };
  }

  const { building_id, unit_id } = agRes.rows[0];

  const sql = `
    INSERT INTO maintenance_requests (
      owner_id, building_id, unit_id, raised_by, title, description, category, priority, status, photo_url
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'OPEN', $9)
    RETURNING *;
  `;
  const res = await query(sql, [
    tenant.owner_id,
    building_id,
    unit_id,
    userId,
    title,
    description || null,
    category || 'General',
    priority || 'MEDIUM',
    photo_url || null,
  ]);

  // Notify owner and every active manager with maintenance.manage permission
  const mgrRes = await query(
    `SELECT u.id
     FROM users u
     JOIN user_permissions up ON up.user_id = u.id
     JOIN permissions p ON p.id = up.permission_id
     WHERE u.owner_id = $1 AND u.role = 'MANAGER' AND u.is_active = TRUE AND p.code = 'maintenance.manage'`,
    [tenant.owner_id]
  );
  const recipientIds = new Set([tenant.owner_id, ...mgrRes.rows.map((r) => r.id)]);
  for (const recipientId of recipientIds) {
    if (!recipientId) continue;
    await query(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [
        recipientId,
        `New Maintenance Request from Tenant: ${title}`,
        `Tenant ${tenant.full_name} submitted a ${priority || 'MEDIUM'} maintenance request.`,
        `/operations/maintenance`,
      ]
    );
  }

  return res.rows[0];
}

async function createTenantComplaint(userId, { subject, description }) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const sql = `
    INSERT INTO complaints (owner_id, tenant_id, subject, description, status)
    VALUES ($1, $2, $3, $4, 'OPEN')
    RETURNING *;
  `;
  const res = await query(sql, [
    tenant.owner_id,
    tenant.id,
    subject,
    description,
  ]);

  // Notify owner and every active manager with complaint.manage permission
  const mgrRes = await query(
    `SELECT u.id
     FROM users u
     JOIN user_permissions up ON up.user_id = u.id
     JOIN permissions p ON p.id = up.permission_id
     WHERE u.owner_id = $1 AND u.role = 'MANAGER' AND u.is_active = TRUE AND p.code = 'complaint.manage'`,
    [tenant.owner_id]
  );
  const recipientIds = new Set([tenant.owner_id, ...mgrRes.rows.map((r) => r.id)]);
  for (const recipientId of recipientIds) {
    if (!recipientId) continue;
    await query(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [
        recipientId,
        `New Complaint Filed: ${subject}`,
        `Tenant ${tenant.full_name} submitted a complaint for review.`,
        `/operations/complaints`,
      ]
    );
  }

  return res.rows[0];
}

async function getTenantMaintenance(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const sql = `
    SELECT m.*, b.name as building_name, u.unit_no, mec.name as mechanic_name, mec.phone as mechanic_phone
    FROM maintenance_requests m
    LEFT JOIN buildings b ON b.id = m.building_id
    LEFT JOIN units u ON u.id = m.unit_id
    LEFT JOIN mechanics mec ON mec.id = m.mechanic_id
    WHERE m.raised_by = $1
    ORDER BY m.created_at DESC;
  `;
  const res = await query(sql, [userId]);
  return res.rows;
}

async function getTenantComplaints(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const sql = `
    SELECT c.*
    FROM complaints c
    WHERE c.tenant_id = $1
    ORDER BY c.created_at DESC;
  `;
  const res = await query(sql, [tenant.id]);
  return res.rows;
}

async function getAvailableBuildingsByJoinCode(normalizedJoinCode) {
  const wsRes = await query(
    `SELECT ol.owner_id, ol.workspace_name, ol.workspace_slug, ol.join_code, u.name AS owner_name
     FROM owner_licenses ol
     JOIN users u ON u.id = ol.owner_id
     WHERE (UPPER(ol.join_code) = UPPER($1) OR LOWER(ol.workspace_slug) = LOWER($1))
       AND ol.status != 'SUSPENDED'
     LIMIT 1`,
    [normalizedJoinCode]
  );

  if (wsRes.rows.length === 0) {
    return null;
  }

  const ws = wsRes.rows[0];
  const bRes = await query(
    `SELECT b.id, b.name, b.address, b.total_floors, u.name AS owner_name, b.owner_id
     FROM buildings b
     JOIN users u ON u.id = b.owner_id
     WHERE b.is_active = true AND b.owner_id = $1
     ORDER BY b.name ASC`,
    [ws.owner_id]
  );

  return {
    workspace_name: ws.workspace_name || ws.owner_name,
    join_code: ws.join_code,
    buildings: bRes.rows,
  };
}

async function getAvailableUnits(buildingId, normalizedJoinCode) {
  const wsRes = await query(
    `SELECT ol.owner_id
     FROM owner_licenses ol
     WHERE (UPPER(ol.join_code) = UPPER($1) OR LOWER(ol.workspace_slug) = LOWER($1))
       AND ol.status != 'SUSPENDED'
     LIMIT 1`,
    [normalizedJoinCode]
  );
  if (wsRes.rows.length === 0) {
    return null;
  }
  const ownerId = wsRes.rows[0].owner_id;

  const bCheck = await query(
    `SELECT id FROM buildings WHERE id = $1 AND owner_id = $2 AND is_active = TRUE LIMIT 1`,
    [buildingId, ownerId]
  );
  if (bCheck.rows.length === 0) {
    return null;
  }

  const sql = `
    SELECT id, building_id, unit_no, area_sqft, bedrooms, bathrooms, base_rent
    FROM units
    WHERE building_id = $1 AND status = 'VACANT'
    ORDER BY unit_no ASC;
  `;
  const res = await query(sql, [buildingId]);
  return res.rows;
}

let dmpColumnEnsured = false;

async function ensureDmpColumn() {
  if (dmpColumnEnsured) return;
  try {
    await query(
      `ALTER TABLE tenants ADD COLUMN IF NOT EXISTS dmp_registration_data JSONB DEFAULT '{}'::jsonb;`
    );
    dmpColumnEnsured = true;
  } catch (err) {
    console.warn('Could not ensure tenants.dmp_registration_data column:', err.message);
  }
}

async function getTenantOnboardingStatus(userId) {
  await ensureDmpColumn();
  const sql = `
    SELECT 
      t.*,
      b.name as applied_building_name,
      b.address as applied_building_address,
      un.unit_no as applied_unit_no,
      un.base_rent as applied_unit_rent,
      ol.join_code as applied_join_code,
      ol.workspace_name as applied_workspace_name,
      ow.name as owner_name,
      ow.phone as owner_phone
    FROM tenants t
    LEFT JOIN buildings b ON b.id = t.applied_building_id
    LEFT JOIN units un ON un.id = t.applied_unit_id
    LEFT JOIN owner_licenses ol ON ol.owner_id = COALESCE(t.owner_id, b.owner_id)
    LEFT JOIN users ow ON ow.id = COALESCE(t.owner_id, b.owner_id)
    WHERE t.user_id = $1
    LIMIT 1;
  `;
  const res = await query(sql, [userId]);
  return res.rows[0] || null;
}

async function submitTenantOnboarding(userId, data) {
  await ensureDmpColumn();
  const {
    full_name,
    phone,
    father_name,
    occupation,
    workplace,
    permanent_address,
    nid_number,
    nid_image_url,
    photo_url,
    building_id,
    unit_id,
    join_code,
    emergency_contact_name,
    emergency_contact_phone,
    emergency_contact_relation,
    dmp_registration_data,
    family_members,
  } = data;

  // Guard: never allow an already ACTIVE or NID-verified tenant to reset back to PENDING
  const existingRes = await query(
    `SELECT id, status, nid_verified FROM tenants WHERE user_id = $1`,
    [userId]
  );
  const existingTenant = existingRes.rows[0];
  if (existingTenant && (existingTenant.status === 'ACTIVE' || existingTenant.nid_verified === true)) {
    throw {
      statusCode: 400,
      message: 'Your residency profile is already verified. Use the profile update option to edit contact details.',
    };
  }

  // H5: Verify join_code, non-suspended license, building ownership, and unit-to-building match
  const normalizedJoinCode = String(join_code || '').trim().toUpperCase();
  if (!normalizedJoinCode) {
    throw { statusCode: 400, message: 'Workspace Join Code is required.' };
  }

  const licRes = await query(
    `SELECT owner_id, status FROM owner_licenses WHERE (UPPER(join_code) = UPPER($1) OR LOWER(workspace_slug) = LOWER($1)) LIMIT 1`,
    [normalizedJoinCode]
  );
  if (licRes.rows.length === 0) {
    throw { statusCode: 404, message: 'No property found for that Join Code.' };
  }
  if (licRes.rows[0].status === 'SUSPENDED') {
    throw { statusCode: 403, message: 'This property workspace is currently suspended.' };
  }
  const ownerId = licRes.rows[0].owner_id;

  if (!building_id) {
    throw { statusCode: 400, message: 'Please select a building from your landlord workspace.' };
  }
  const bRes = await query(
    `SELECT id, owner_id FROM buildings WHERE id = $1 AND owner_id = $2 AND is_active = TRUE LIMIT 1`,
    [Number(building_id), ownerId]
  );
  if (bRes.rows.length === 0) {
    throw { statusCode: 400, message: 'Selected building does not belong to the provided Join Code.' };
  }

  if (unit_id) {
    const uRes = await query(
      `SELECT id FROM units WHERE id = $1 AND building_id = $2 LIMIT 1`,
      [Number(unit_id), Number(building_id)]
    );
    if (uRes.rows.length === 0) {
      throw { statusCode: 400, message: 'Selected unit does not belong to the selected building.' };
    }
  }

  // Update user name and phone, and link owner_id
  if (ownerId) {
    await query(
      `UPDATE users 
       SET owner_id = $1, name = COALESCE($2, name), phone = COALESCE($3, phone), updated_at = NOW() 
       WHERE id = $4`,
      [ownerId, full_name, phone, userId]
    );
  } else {
    await query(
      `UPDATE users 
       SET name = COALESCE($1, name), phone = COALESCE($2, phone), updated_at = NOW() 
       WHERE id = $3`,
      [full_name, phone, userId]
    );
  }

  // Upsert into tenants table
  const dmpJson =
    dmp_registration_data && typeof dmp_registration_data === 'object'
      ? JSON.stringify(dmp_registration_data)
      : '{}';

  const sql = `
    INSERT INTO tenants (
      user_id, owner_id, full_name, phone, father_name, occupation, workplace,
      permanent_address, nid_number, nid_image_url, photo_url,
      applied_building_id, applied_unit_id,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation,
      dmp_registration_data,
      status, nid_verified, applied_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17::jsonb,
      'PENDING', FALSE, NOW(), NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      owner_id = COALESCE(EXCLUDED.owner_id, tenants.owner_id),
      full_name = EXCLUDED.full_name,
      phone = EXCLUDED.phone,
      father_name = EXCLUDED.father_name,
      occupation = EXCLUDED.occupation,
      workplace = COALESCE(EXCLUDED.workplace, tenants.workplace),
      permanent_address = EXCLUDED.permanent_address,
      nid_number = EXCLUDED.nid_number,
      nid_image_url = COALESCE(EXCLUDED.nid_image_url, tenants.nid_image_url),
      photo_url = COALESCE(EXCLUDED.photo_url, tenants.photo_url),
      applied_building_id = EXCLUDED.applied_building_id,
      applied_unit_id = EXCLUDED.applied_unit_id,
      emergency_contact_name = EXCLUDED.emergency_contact_name,
      emergency_contact_phone = EXCLUDED.emergency_contact_phone,
      emergency_contact_relation = EXCLUDED.emergency_contact_relation,
      dmp_registration_data = COALESCE(tenants.dmp_registration_data, '{}'::jsonb) || EXCLUDED.dmp_registration_data,
      status = 'PENDING',
      nid_verified = FALSE,
      rejection_reason = NULL,
      applied_at = NOW(),
      updated_at = NOW()
    RETURNING *;
  `;

  const res = await query(sql, [
    userId,
    ownerId,
    full_name,
    phone,
    father_name || null,
    occupation || null,
    workplace || null,
    permanent_address || null,
    nid_number || null,
    nid_image_url || null,
    photo_url || null,
    building_id ? Number(building_id) : null,
    unit_id ? Number(unit_id) : null,
    emergency_contact_name || null,
    emergency_contact_phone || null,
    emergency_contact_relation || null,
    dmpJson,
  ]);

  const tenantRow = res.rows[0];

  // Optionally save family members submitted during onboarding
  if (tenantRow?.id && Array.isArray(family_members) && family_members.length > 0) {
    await ensureFamilyOccupationColumn();
    await query(`DELETE FROM tenant_family_members WHERE tenant_id = $1`, [tenantRow.id]);
    for (const m of family_members) {
      if (!m?.name || !String(m.name).trim()) continue;
      const ageNum = m.age !== undefined && m.age !== null && m.age !== '' ? Number(m.age) : null;
      await query(
        `INSERT INTO tenant_family_members (tenant_id, name, relation, age, occupation, phone, nid_number)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          tenantRow.id,
          String(m.name).trim(),
          String(m.relation || 'Family').trim(),
          Number.isFinite(ageNum) ? ageNum : null,
          m.occupation ? String(m.occupation).trim() : null,
          m.phone ? String(m.phone).trim() : null,
          m.nid_number ? String(m.nid_number).trim() : null,
        ]
      );
    }
  }

  // Notify building owner that a new tenant KYC application is ready for review
  if (ownerId) {
    await query(
      `INSERT INTO notifications (user_id, title, message, link)
       VALUES ($1, $2, $3, $4)`,
      [
        ownerId,
        'New tenant KYC submitted — review and approve',
        `${full_name} (${phone}) submitted a residency and KYC application for review.`,
        '/tenants',
      ]
    );
  }

  return tenantRow;
}

async function updateTenantDocument(userId, { nid_image_url, photo_url }) {
  if (nid_image_url) {
    await query(
      `UPDATE tenants SET nid_image_url = $1, updated_at = NOW() WHERE user_id = $2`,
      [nid_image_url, userId]
    );
  }
  if (photo_url) {
    await query(
      `UPDATE tenants SET photo_url = $1, updated_at = NOW() WHERE user_id = $2`,
      [photo_url, userId]
    );
  }
}

async function updateTenantProfile(userId, data) {
  await ensureDmpColumn();
  const existingRes = await query(
    `SELECT id, status, nid_verified FROM tenants WHERE user_id = $1`,
    [userId]
  );
  if (existingRes.rows.length === 0) {
    throw { statusCode: 404, message: 'Tenant profile not found' };
  }

  const setClauses = ['updated_at = NOW()'];
  const params = [];

  const assignField = (col, val) => {
    if (val !== undefined) {
      params.push(val === '' ? null : val);
      setClauses.push(`${col} = $${params.length}`);
    }
  };

  assignField('phone', data.phone);
  assignField('father_name', data.father_name);
  assignField('occupation', data.occupation);
  assignField('workplace', data.workplace);
  assignField('permanent_address', data.permanent_address);
  assignField('emergency_contact_name', data.emergency_contact_name);
  assignField('emergency_contact_phone', data.emergency_contact_phone);
  assignField('emergency_contact_relation', data.emergency_contact_relation);

  if (data.dmp_registration_data && typeof data.dmp_registration_data === 'object') {
    params.push(JSON.stringify(data.dmp_registration_data));
    setClauses.push(
      `dmp_registration_data = COALESCE(dmp_registration_data, '{}'::jsonb) || $${params.length}::jsonb`
    );
  }

  params.push(userId);
  const sql = `
    UPDATE tenants
    SET ${setClauses.join(', ')}
    WHERE user_id = $${params.length}
    RETURNING
      id, user_id, owner_id, full_name, phone, email, father_name, occupation, workplace,
      permanent_address, nid_number, nid_verified, status,
      emergency_contact_name, emergency_contact_phone, emergency_contact_relation,
      dmp_registration_data,
      applied_building_id, applied_unit_id, updated_at
  `;

  const res = await query(sql, params);

  // Keep users.phone in sync when phone is updated
  if (data.phone !== undefined && String(data.phone).trim() !== '') {
    await query(
      `UPDATE users SET phone = $1, updated_at = NOW() WHERE id = $2`,
      [String(data.phone).trim(), userId]
    );
  }

  return res.rows[0];
}

async function getTenantLeaseDetails(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const agRes = await query(
    `SELECT
       a.*,
       u.unit_no,
       u.area_sqft,
       u.bedrooms,
       u.bathrooms,
       f.floor_no,
       f.label AS floor_label,
       b.id AS building_id,
       b.name AS building_name,
       b.address AS building_address,
       ol.workspace_name,
       (a.end_date - CURRENT_DATE) AS days_until_expiry
     FROM agreements a
     JOIN units u ON u.id = a.unit_id
     LEFT JOIN floors f ON f.id = u.floor_id
     JOIN buildings b ON b.id = u.building_id
     LEFT JOIN owner_licenses ol ON ol.owner_id = a.owner_id
     WHERE a.tenant_id = $1 AND a.status = 'ACTIVE'
     ORDER BY a.id DESC
     LIMIT 1`,
    [tenant.id]
  );

  const lease = agRes.rows[0] || null;
  let securityBalance = 0;
  let advanceBalance = 0;
  let transactions = [];
  let utilityBills = [];

  if (lease) {
    const [depRes, billRes] = await Promise.all([
      query(
        `SELECT id, kind, txn, amount, txn_date, note
         FROM deposit_transactions
         WHERE agreement_id = $1
         ORDER BY txn_date DESC, id DESC`,
        [lease.id]
      ),
      query(
        `SELECT
           ab.bill_type_id,
           bt.name,
           bt.calc,
           COALESCE(ab.override_amount, bt.default_amount, 0) AS rate,
           COALESCE(bt.fixed_service_charge, 0) AS fixed_service_charge
         FROM agreement_bills ab
         JOIN bill_types bt ON bt.id = ab.bill_type_id
         WHERE ab.agreement_id = $1
         ORDER BY bt.name ASC`,
        [lease.id]
      ),
    ]);

    transactions = depRes.rows;
    utilityBills = billRes.rows;

    let advRec = 0, advAdj = 0, advRef = 0;
    let secRec = 0, secDed = 0, secRef = 0;

    for (const r of transactions) {
      const amt = Number(r.amount) || 0;
      if (r.kind === 'ADVANCE_RENT') {
        if (r.txn === 'RECEIVED') advRec += amt;
        else if (r.txn === 'ADJUSTED') advAdj += amt;
        else if (r.txn === 'REFUNDED') advRef += amt;
      } else if (r.kind === 'SECURITY') {
        if (r.txn === 'RECEIVED') secRec += amt;
        else if (r.txn === 'DEDUCTED') secDed += amt;
        else if (r.txn === 'REFUNDED') secRef += amt;
      }
    }

    advanceBalance = Math.max(0, advRec - advAdj - advRef);
    securityBalance = Math.max(0, secRec - secDed - secRef);
  }

  return {
    tenant: {
      id: tenant.id,
      full_name: tenant.full_name,
      phone: tenant.phone,
      email: tenant.email || tenant.account_email,
    },
    lease,
    deposits: {
      security_balance: securityBalance,
      advance_balance: advanceBalance,
      transactions,
    },
    utility_bills: utilityBills,
  };
}

async function getTenantMeterReadings(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) throw { statusCode: 404, message: 'Tenant profile not found' };

  const agRes = await query(
    `SELECT id AS agreement_id, unit_id, start_date
     FROM agreements
     WHERE tenant_id = $1 AND status = 'ACTIVE'
     ORDER BY id DESC
     LIMIT 1`,
    [tenant.id]
  );

  if (agRes.rows.length === 0) return [];
  const { agreement_id: agreementId, unit_id: unitId, start_date: startDate } = agRes.rows[0];

  const sql = `
    SELECT
      mr.id,
      mr.unit_id,
      u.unit_no,
      mr.bill_type_id,
      bt.name AS utility_name,
      mr.billing_month,
      mr.previous_reading,
      mr.current_reading,
      mr.units_consumed,
      COALESCE(ab.override_amount, bt.default_amount, 0) AS rate,
      COALESCE(bt.fixed_service_charge, 0) AS fixed_service_charge,
      ROUND((mr.units_consumed * COALESCE(ab.override_amount, bt.default_amount, 0)) + COALESCE(bt.fixed_service_charge, 0), 2) AS calculated_cost,
      mr.created_at
    FROM meter_readings mr
    JOIN units u ON u.id = mr.unit_id
    JOIN bill_types bt ON bt.id = mr.bill_type_id
    LEFT JOIN agreement_bills ab ON ab.agreement_id = $2 AND ab.bill_type_id = mr.bill_type_id
    WHERE mr.unit_id = $1
      AND mr.billing_month >= DATE_TRUNC('month', $3::DATE)
    ORDER BY mr.billing_month DESC, bt.name ASC
    LIMIT 36
  `;
  const res = await query(sql, [unitId, agreementId, startDate]);
  return res.rows;
}

let familyOccupationColumnEnsured = false;

async function ensureFamilyOccupationColumn() {
  if (familyOccupationColumnEnsured) return;
  try {
    await query(
      `ALTER TABLE tenant_family_members ADD COLUMN IF NOT EXISTS occupation VARCHAR(120);`
    );
    familyOccupationColumnEnsured = true;
  } catch (err) {
    // Non-fatal if DB user lacks DDL privileges; queries fall back gracefully
    console.warn('Could not ensure tenant_family_members.occupation column:', err.message);
  }
}

async function getTenantFamilyMembers(userId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) return [];
  await ensureFamilyOccupationColumn();
  const res = await query(
    `SELECT * FROM tenant_family_members WHERE tenant_id = $1 ORDER BY id ASC`,
    [tenant.id]
  );
  return res.rows;
}

async function addTenantFamilyMember(userId, data) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) {
    throw { statusCode: 404, message: 'Tenant profile not found' };
  }
  await ensureFamilyOccupationColumn();
  const cleanAge =
    data.age !== undefined && data.age !== null && data.age !== '' ? Number(data.age) : null;
  const res = await query(
    `INSERT INTO tenant_family_members (tenant_id, name, relation, age, occupation, phone, nid_number)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *;`,
    [
      tenant.id,
      data.name.trim(),
      data.relation.trim(),
      Number.isFinite(cleanAge) ? cleanAge : null,
      data.occupation ? data.occupation.trim() : null,
      data.phone ? data.phone.trim() : null,
      data.nid_number ? data.nid_number.trim() : null,
    ]
  );
  return res.rows[0];
}

async function removeTenantFamilyMember(userId, familyId) {
  const tenant = await getTenantProfileByUserId(userId);
  if (!tenant) {
    throw { statusCode: 404, message: 'Tenant profile not found' };
  }
  const res = await query(
    `DELETE FROM tenant_family_members WHERE id = $1 AND tenant_id = $2 RETURNING *;`,
    [familyId, tenant.id]
  );
  if (res.rows.length === 0) {
    throw { statusCode: 404, message: 'Family member not found' };
  }
  return res.rows[0];
}

module.exports = {
  getTenantProfileByUserId,
  getTenantDashboard,
  getTenantInvoices,
  getTenantPayments,
  getTenantLeaseDetails,
  getTenantMeterReadings,
  processOnlineMockPayment,
  createTenantMaintenance,
  createTenantComplaint,
  getTenantMaintenance,
  getTenantComplaints,
  getAvailableBuildingsByJoinCode,
  getAvailableUnits,
  getTenantOnboardingStatus,
  submitOnboarding: submitTenantOnboarding,
  submitTenantOnboarding,
  updateTenantProfile,
  updateTenantDocument,
  getTenantFamilyMembers,
  addTenantFamilyMember,
  removeTenantFamilyMember,
};

