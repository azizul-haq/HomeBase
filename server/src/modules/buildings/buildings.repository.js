const { query } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');

async function listBuildings(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      b.id, 
      b.owner_id, 
      b.name, 
      b.address, 
      b.division, 
      b.district, 
      b.upazila, 
      b.total_floors, 
      b.is_active, 
      b.created_at, 
      b.updated_at,
      COUNT(DISTINCT f.id) AS actual_floors,
      COUNT(DISTINCT u.id) AS total_units,
      COUNT(DISTINCT CASE WHEN u.status = 'OCCUPIED' THEN u.id END) AS occupied_units,
      COUNT(DISTINCT CASE WHEN u.status = 'VACANT' THEN u.id END) AS vacant_units,
      COUNT(DISTINCT CASE WHEN u.status = 'MAINTENANCE' THEN u.id END) AS maintenance_units,
      COALESCE((
        SELECT SUM(COALESCE(a.monthly_rent, u2.base_rent))
        FROM units u2
        LEFT JOIN agreements a ON a.unit_id = u2.id AND a.status = 'ACTIVE'
        WHERE u2.building_id = b.id AND u2.status = 'OCCUPIED'
      ), 0) AS monthly_rent_roll
  `;

  const fromClause = `
    FROM buildings b
    LEFT JOIN floors f ON f.building_id = b.id
    LEFT JOIN units u ON u.building_id = b.id
  `;

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses: ['b.owner_id = $1'],
    initialParams: [ownerId],
    queryParams,
    searchColumns: ['b.name', 'b.address', 'b.district', 'b.upazila'],
    idSearch: [{ column: 'b.id', prefix: 'BLD' }],
    filterMappings: {
      is_active: 'b.is_active',
      district: 'b.district',
    },
    sortWhitelist: ['name', 'created_at', 'total_floors'],
    defaultSort: 'b.name',
    defaultOrder: 'asc',
    countColumn: 'b.id',
  });

  // Since baseSelect has aggregations, we must append GROUP BY b.id before ORDER BY
  const orderByIndex = sql.lastIndexOf('ORDER BY');
  const groupedSql = `${sql.slice(0, orderByIndex)} GROUP BY b.id ${sql.slice(orderByIndex)}`;

  const [dataResult, countResult] = await Promise.all([
    query(groupedSql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countResult.rows[0]?.total || 0, page, limit);

  return {
    data: dataResult.rows,
    meta,
  };
}

async function findBuildingById(id, ownerId) {
  const sql = `
    SELECT 
      b.*,
      COUNT(DISTINCT u.id) AS total_units,
      COUNT(DISTINCT CASE WHEN u.status = 'OCCUPIED' THEN u.id END) AS occupied_units,
      COUNT(DISTINCT CASE WHEN u.status = 'VACANT' THEN u.id END) AS vacant_units,
      COALESCE((
        SELECT SUM(COALESCE(a.monthly_rent, u2.base_rent))
        FROM units u2
        LEFT JOIN agreements a ON a.unit_id = u2.id AND a.status = 'ACTIVE'
        WHERE u2.building_id = b.id AND u2.status = 'OCCUPIED'
      ), 0) AS monthly_rent_roll
    FROM buildings b
    LEFT JOIN units u ON u.building_id = b.id
    WHERE b.id = $1 AND b.owner_id = $2
    GROUP BY b.id;
  `;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0];
}

async function findBuildingByName(name, ownerId) {
  const res = await query(
    `SELECT id, name FROM buildings WHERE lower(name) = lower($1) AND owner_id = $2`,
    [name, ownerId]
  );
  return res.rows[0];
}

async function createBuilding({ owner_id, name, address, division, district, upazila, total_floors, is_active }) {
  const sql = `
    INSERT INTO buildings (owner_id, name, address, division, district, upazila, total_floors, is_active)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *;
  `;
  const res = await query(sql, [
    owner_id,
    name,
    address || null,
    division || null,
    district || null,
    upazila || null,
    total_floors || 1,
    is_active !== undefined ? is_active : true,
  ]);
  return res.rows[0];
}

async function updateBuilding(id, ownerId, fields) {
  const updates = [];
  const values = [];
  let idx = 1;

  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined) {
      updates.push(`${key} = $${idx++}`);
      values.push(val);
    }
  }

  if (updates.length === 0) return findBuildingById(id, ownerId);

  updates.push(`updated_at = NOW()`);
  values.push(id, ownerId);

  const sql = `
    UPDATE buildings
    SET ${updates.join(', ')}
    WHERE id = $${idx++} AND owner_id = $${idx++}
    RETURNING *;
  `;

  const res = await query(sql, values);
  return res.rows[0];
}

async function countUnitsInBuilding(buildingId) {
  const res = await query(
    `SELECT COUNT(*) as count FROM units WHERE building_id = $1`,
    [buildingId]
  );
  return parseInt(res.rows[0]?.count || 0, 10);
}

async function deleteBuilding(id, ownerId) {
  await query(`DELETE FROM floors WHERE building_id = $1`, [id]);
  const res = await query(
    `DELETE FROM buildings WHERE id = $1 AND owner_id = $2 RETURNING id`,
    [id, ownerId]
  );
  return res.rows[0];
}

module.exports = {
  listBuildings,
  findBuildingById,
  findBuildingByName,
  createBuilding,
  updateBuilding,
  countUnitsInBuilding,
  deleteBuilding,
};
