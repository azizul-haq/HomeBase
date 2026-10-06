const { query, getClient } = require('../../config/db');

function formatMonthDate(monthStr) {
  if (monthStr.length === 7) return `${monthStr}-01`;
  const parts = monthStr.split('-');
  return `${parts[0]}-${parts[1]}-01`;
}

async function getMeterReadingGrid(ownerId, buildingId, billTypeId, monthStr) {
  const billingMonth = formatMonthDate(monthStr);

  const sql = `
    SELECT 
      u.id as unit_id,
      u.unit_no,
      f.floor_no,
      f.label as floor_label,
      t.id as tenant_id,
      t.full_name as tenant_name,
      a.id as agreement_id,
      mr.id as reading_id,
      mr.previous_reading,
      mr.current_reading,
      mr.units_consumed,
      mr.recorded_by,
      mr.created_at as reading_created_at,
      inv.id as invoice_id,
      inv.status as invoice_status,
      COALESCE(inv.paid_amount, 0) as paid_amount,
      (COALESCE(inv.paid_amount, 0) > 0) as is_locked
    FROM units u
    JOIN buildings b ON b.id = u.building_id
    JOIN floors f ON f.id = u.floor_id
    JOIN agreements a ON a.unit_id = u.id AND a.status = 'ACTIVE'
    JOIN tenants t ON t.id = a.tenant_id
    JOIN agreement_bills ab ON ab.agreement_id = a.id AND ab.bill_type_id = $2
    LEFT JOIN meter_readings mr ON mr.unit_id = u.id AND mr.bill_type_id = $2 AND mr.billing_month = $3
    LEFT JOIN invoices inv ON inv.agreement_id = a.id AND inv.billing_month = $3
    WHERE u.building_id = $1 AND b.owner_id = $4
    ORDER BY f.floor_no ASC, u.unit_no ASC;
  `;

  const res = await query(sql, [buildingId, billTypeId, billingMonth, ownerId]);
  const rows = res.rows;

  // For rows without current reading for this month, find prior reading
  for (const row of rows) {
    if (row.reading_id === null) {
      const priorRes = await query(
        `SELECT current_reading 
         FROM meter_readings 
         WHERE unit_id = $1 AND bill_type_id = $2 AND billing_month < $3
         ORDER BY billing_month DESC 
         LIMIT 1`,
        [row.unit_id, billTypeId, billingMonth]
      );
      if (priorRes.rows.length > 0) {
        row.previous_reading = Number(priorRes.rows[0].current_reading);
        row.current_reading = Number(priorRes.rows[0].current_reading);
      } else {
        row.previous_reading = 0;
        row.current_reading = 0;
      }
      row.units_consumed = 0;
      row.is_new = true;
    } else {
      row.previous_reading = Number(row.previous_reading);
      row.current_reading = Number(row.current_reading);
      row.units_consumed = Number(row.units_consumed);
      row.is_new = false;
    }
  }

  return {
    building_id: Number(buildingId),
    bill_type_id: Number(billTypeId),
    billing_month: billingMonth,
    readings: rows,
  };
}

async function batchUpsertReadings(ownerId, userId, billTypeId, monthStr, readings) {
  const billingMonth = formatMonthDate(monthStr);
  const client = await getClient();

  try {
    await client.query('BEGIN');

    // 1. Verify bill type belongs to owner
    const btCheck = await client.query(
      `SELECT id, name, calc FROM bill_types WHERE id = $1 AND owner_id = $2`,
      [billTypeId, ownerId]
    );
    if (btCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Utility bill type not found' };
    }

    const saved = [];

    for (const r of readings) {
      // Check unit belongs to owner
      const unitCheck = await client.query(
        `SELECT u.id, u.unit_no, a.id as agreement_id 
         FROM units u
         JOIN buildings b ON b.id = u.building_id
         LEFT JOIN agreements a ON a.unit_id = u.id AND a.status = 'ACTIVE'
         WHERE u.id = $1 AND b.owner_id = $2`,
        [r.unit_id, ownerId]
      );
      if (unitCheck.rows.length === 0) continue;
      const unit = unitCheck.rows[0];

      // Check if invoice for this month has payments (locking rule)
      if (unit.agreement_id) {
        const invCheck = await client.query(
          `SELECT id, invoice_no, paid_amount 
           FROM invoices 
           WHERE agreement_id = $1 AND billing_month = $2`,
          [unit.agreement_id, billingMonth]
        );
        if (invCheck.rows.length > 0 && Number(invCheck.rows[0].paid_amount) > 0) {
          throw {
            statusCode: 400,
            message: `Unit ${unit.unit_no} meter reading is locked because invoice ${invCheck.rows[0].invoice_no} has payments recorded (৳ ${invCheck.rows[0].paid_amount}).`,
          };
        }
      }

      // Upsert meter reading - if meter was reset/replaced, previous reading baseline is 0
      const prevReading = r.is_meter_reset ? 0 : Number(r.previous_reading);
      const currReading = Number(r.current_reading);

      const upsertSql = `
        INSERT INTO meter_readings (
          unit_id, bill_type_id, billing_month, previous_reading, current_reading, recorded_by
        ) VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (unit_id, bill_type_id, billing_month)
        DO UPDATE SET
          previous_reading = EXCLUDED.previous_reading,
          current_reading = EXCLUDED.current_reading,
          recorded_by = EXCLUDED.recorded_by
        RETURNING *;
      `;

      const upsertRes = await client.query(upsertSql, [
        r.unit_id,
        billTypeId,
        billingMonth,
        prevReading,
        currReading,
        userId,
      ]);
      saved.push(upsertRes.rows[0]);
    }

    // Log batch action
    await client.query(
      `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
       VALUES ($1, $2, 'METER_READINGS_BATCH_SAVE', 'meter_readings', $3, $4)`,
      [
        ownerId,
        userId,
        billTypeId,
        JSON.stringify({ billing_month: billingMonth, count: saved.length }),
      ]
    );

    await client.query('COMMIT');
    return saved;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getMeterReadingGrid,
  batchUpsertReadings,
};
