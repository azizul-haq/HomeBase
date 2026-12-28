const { query, getClient } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');

async function listUnits(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      u.id, 
      u.floor_id, 
      u.building_id, 
      u.unit_no, 
      u.area_sqft, 
      u.bedrooms, 
      u.bathrooms, 
      u.base_rent, 
      u.status, 
      u.vacant_since, 
      u.created_at, 
      u.updated_at,
      b.name as building_name,
      f.floor_no,
      f.label as floor_label,
      CASE 
        WHEN u.status = 'VACANT' AND u.vacant_since IS NOT NULL 
        THEN (CURRENT_DATE - u.vacant_since)
        ELSE NULL 
      END as vacant_days,
      t.id as tenant_id,
      t.full_name as tenant_name,
      a.id as agreement_id,
      a.monthly_rent as current_rent
  `;

  const fromClause = `
    FROM units u
    JOIN buildings b ON b.id = u.building_id
    JOIN floors f ON f.id = u.floor_id
    LEFT JOIN agreements a ON a.unit_id = u.id AND a.status = 'ACTIVE'
    LEFT JOIN tenants t ON t.id = a.tenant_id
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['b.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['u.unit_no', 'b.name', 't.full_name'],
    idSearch: [
      { column: 'u.id', prefix: 'UNT' },
      { column: 'b.id', prefix: 'BLD' },
    ],
    filterMappings: {
      status: 'u.status',
      building_id: 'u.building_id',
      floor_id: 'u.floor_id',
      rentColumn: 'u.base_rent',
    },
    sortWhitelist: ['unit_no', 'base_rent', 'status', 'created_at', 'vacant_since'],
    defaultSort: 'u.unit_no',
    defaultOrder: 'asc',
  });

  const [dataResult, countResult] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countResult.rows[0]?.total || 0, page, limit);

  return {
    data: dataResult.rows,
    meta,
  };
}

async function findUnitById(id, ownerId) {
  const sql = `
    SELECT 
      u.*,
      b.name as building_name,
      f.floor_no,
      f.label as floor_label,
      CASE 
        WHEN u.status = 'VACANT' AND u.vacant_since IS NOT NULL 
        THEN (CURRENT_DATE - u.vacant_since)
        ELSE NULL 
      END as vacant_days,
      t.id as tenant_id,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      a.id as agreement_id,
      a.start_date as agreement_start,
      a.end_date as agreement_end,
      a.monthly_rent as current_rent
    FROM units u
    JOIN buildings b ON b.id = u.building_id
    JOIN floors f ON f.id = u.floor_id
    LEFT JOIN agreements a ON a.unit_id = u.id AND a.status = 'ACTIVE'
    LEFT JOIN tenants t ON t.id = a.tenant_id
    WHERE u.id = $1 AND b.owner_id = $2;
  `;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0];
}

async function findUnitByNo(buildingId, unitNo) {
  const res = await query(
    `SELECT * FROM units WHERE building_id = $1 AND lower(unit_no) = lower($2)`,
    [buildingId, unitNo]
  );
  return res.rows[0];
}

async function createUnit({ building_id, floor_id, unit_no, area_sqft, bedrooms, bathrooms, base_rent, status }) {
  const vacantSince = status === 'VACANT' ? new Date() : null;
  const sql = `
    INSERT INTO units (building_id, floor_id, unit_no, area_sqft, bedrooms, bathrooms, base_rent, status, vacant_since)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;
  `;
  const res = await query(sql, [
    building_id,
    floor_id,
    unit_no,
    area_sqft || null,
    bedrooms || 2,
    bathrooms || 2,
    base_rent,
    status || 'VACANT',
    vacantSince,
  ]);
  return res.rows[0];
}

async function bulkCreateUnits({
  building_id,
  start_floor,
  total_floors,
  units_per_floor,
  naming_pattern,
  base_rent,
  area_sqft,
  bedrooms,
  bathrooms,
}) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const createdUnits = [];
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    for (let floorNo = start_floor; floorNo < start_floor + total_floors; floorNo++) {
      // 1. Ensure floor exists
      let floorRes = await client.query(
        `SELECT id FROM floors WHERE building_id = $1 AND floor_no = $2`,
        [building_id, floorNo]
      );

      let floorId;
      if (floorRes.rows.length === 0) {
        const newFloor = await client.query(
          `INSERT INTO floors (building_id, floor_no, label) VALUES ($1, $2, $3) RETURNING id`,
          [building_id, floorNo, `Floor ${floorNo}`]
        );
        floorId = newFloor.rows[0].id;
      } else {
        floorId = floorRes.rows[0].id;
      }

      // 2. Generate units for floor
      for (let unitIdx = 0; unitIdx < units_per_floor; unitIdx++) {
        let unitNo;
        if (naming_pattern === 'letter') {
          const letter = alphabet[unitIdx % alphabet.length];
          unitNo = `${floorNo}${letter}`;
        } else {
          const paddedIndex = String(unitIdx + 1).padStart(2, '0');
          unitNo = `${floorNo}${paddedIndex}`;
        }

        const insertRes = await client.query(
          `INSERT INTO units (
            building_id, floor_id, unit_no, area_sqft, bedrooms, bathrooms, base_rent, status, vacant_since
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'VACANT', CURRENT_DATE)
          ON CONFLICT (building_id, unit_no) DO NOTHING
          RETURNING *`,
          [building_id, floorId, unitNo, area_sqft || null, bedrooms || 2, bathrooms || 2, base_rent]
        );

        if (insertRes.rows.length > 0) {
          createdUnits.push(insertRes.rows[0]);
        }
      }
    }

    await client.query('COMMIT');
    return createdUnits;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

const ALLOWED_UNIT_FIELDS = [
  'unit_no', 'type', 'size_sqft', 'bedrooms', 'bathrooms', 'balconies',
  'base_rent', 'service_charge', 'status', 'vacant_since', 'notes', 'is_active',
];

async function updateUnit(id, ownerId, fields) {
  const existing = await findUnitById(id, ownerId);
  if (!existing) return null;

  const updates = [];
  const values = [];
  let idx = 1;

  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined && ALLOWED_UNIT_FIELDS.includes(key)) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }
  }

  if (updates.length === 0) return existing;

  // If status changed to VACANT, update vacant_since = CURRENT_DATE
  if (fields.status === 'VACANT') {
    updates.push(`vacant_since = CURRENT_DATE`);
  } else if (fields.status === 'MAINTENANCE') {
    // preserve vacant_since or leave null
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const sql = `
    UPDATE units
    SET ${updates.join(', ')}
    WHERE id = $${idx++}
    RETURNING *;
  `;
  const res = await query(sql, values);
  return res.rows[0];
}

async function hasActiveAgreementOrUnpaidInvoices(unitId) {
  const agreementRes = await query(
    `SELECT COUNT(*) as count FROM agreements WHERE unit_id = $1 AND status = 'ACTIVE'`,
    [unitId]
  );
  if (parseInt(agreementRes.rows[0]?.count || 0, 10) > 0) {
    return { blocked: true, reason: 'Unit currently has an ACTIVE lease agreement.' };
  }

  const invoiceRes = await query(
    `SELECT COUNT(*) as count FROM invoices WHERE unit_id = $1 AND status IN ('UNPAID', 'PARTIAL')`,
    [unitId]
  );
  if (parseInt(invoiceRes.rows[0]?.count || 0, 10) > 0) {
    return { blocked: true, reason: 'Unit has unpaid or partial invoices that must be resolved.' };
  }

  return { blocked: false };
}

async function deleteUnit(unitId) {
  const res = await query(`DELETE FROM units WHERE id = $1 RETURNING id`, [unitId]);
  return res.rows[0];
}

async function getVacantUnitsSummary(ownerId) {
  const sql = `
    SELECT 
      COUNT(*) AS vacant_count,
      COALESCE(SUM(base_rent), 0) AS potential_lost_rent,
      COALESCE(AVG(CURRENT_DATE - vacant_since), 0)::INT AS avg_vacant_days
    FROM units u
    JOIN buildings b ON b.id = u.building_id
    WHERE b.owner_id = $1 AND u.status = 'VACANT';
  `;
  const res = await query(sql, [ownerId]);
  return res.rows[0];
}

module.exports = {
  listUnits,
  findUnitById,
  findUnitByNo,
  createUnit,
  bulkCreateUnits,
  updateUnit,
  hasActiveAgreementOrUnpaidInvoices,
  deleteUnit,
  getVacantUnitsSummary,
};
