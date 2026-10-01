const { query } = require('../../config/db');

async function listFloorsByBuilding(buildingId, ownerId) {
  const sql = `
    SELECT 
      f.id, 
      f.building_id, 
      f.floor_no, 
      f.label,
      COUNT(u.id) as total_units,
      COUNT(CASE WHEN u.status = 'OCCUPIED' THEN 1 END) as occupied_units,
      COUNT(CASE WHEN u.status = 'VACANT' THEN 1 END) as vacant_units
    FROM floors f
    JOIN buildings b ON b.id = f.building_id
    LEFT JOIN units u ON u.floor_id = f.id
    WHERE f.building_id = $1 AND b.owner_id = $2
    GROUP BY f.id
    ORDER BY f.floor_no ASC;
  `;
  const res = await query(sql, [buildingId, ownerId]);
  return res.rows;
}

async function findFloorById(floorId, ownerId) {
  const sql = `
    SELECT f.*, b.name as building_name
    FROM floors f
    JOIN buildings b ON b.id = f.building_id
    WHERE f.id = $1 AND b.owner_id = $2;
  `;
  const res = await query(sql, [floorId, ownerId]);
  return res.rows[0];
}

async function findFloorByNumber(buildingId, floorNo) {
  const sql = `
    SELECT * FROM floors WHERE building_id = $1 AND floor_no = $2;
  `;
  const res = await query(sql, [buildingId, floorNo]);
  return res.rows[0];
}

async function createFloor({ building_id, floor_no, label }) {
  const sql = `
    INSERT INTO floors (building_id, floor_no, label)
    VALUES ($1, $2, $3)
    RETURNING *;
  `;
  const res = await query(sql, [building_id, floor_no, label || `Floor ${floorNo}`]);
  return res.rows[0];
}

async function updateFloor(floorId, ownerId, { floor_no, label }) {
  const updates = [];
  const values = [];
  let idx = 1;

  if (floor_no !== undefined) {
    updates.push(`floor_no = $${idx++}`);
    values.push(floor_no);
  }
  if (label !== undefined) {
    updates.push(`label = $${idx++}`);
    values.push(label);
  }

  if (updates.length === 0) return findFloorById(floorId, ownerId);

  values.push(floorId);

  const sql = `
    UPDATE floors
    SET ${updates.join(', ')}
    WHERE id = $${idx++}
    RETURNING *;
  `;
  const res = await query(sql, values);
  return res.rows[0];
}

async function countUnitsOnFloor(floorId) {
  const res = await query(`SELECT COUNT(*) as count FROM units WHERE floor_id = $1`, [floorId]);
  return parseInt(res.rows[0]?.count || 0, 10);
}

async function deleteFloor(floorId) {
  const res = await query(`DELETE FROM floors WHERE id = $1 RETURNING id`, [floorId]);
  return res.rows[0];
}

module.exports = {
  listFloorsByBuilding,
  findFloorById,
  findFloorByNumber,
  createFloor,
  updateFloor,
  countUnitsOnFloor,
  deleteFloor,
};
