require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { pool, query, getClient } = require('../src/config/db');

const EMOJI_PREFIX_RE = /^(?:[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]+\s*)+/u;

function stripLeadingEmoji(text) {
  if (!text) return text;
  return String(text).replace(EMOJI_PREFIX_RE, '').trim();
}

async function run() {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Resolve demo tenant Tanvir Ahmed (tanvir.ahmed@ams.com)
    const tRes = await client.query(
      `SELECT t.id AS tenant_id, t.user_id, t.owner_id, u.email AS account_email
       FROM tenants t
       JOIN users u ON u.id = t.user_id
       WHERE lower(u.email) = 'tanvir.ahmed@ams.com'
       LIMIT 1`
    );

    if (tRes.rows.length === 0) {
      throw new Error('Demo tenant tanvir.ahmed@ams.com not found');
    }

    const { tenant_id: tenantId, user_id: tenantUserId, owner_id: ownerId } = tRes.rows[0];

    // Sync tenants.email with login email
    await client.query(
      `UPDATE tenants SET email = 'tanvir.ahmed@ams.com', updated_at = NOW() WHERE id = $1 AND email IS DISTINCT FROM 'tanvir.ahmed@ams.com'`,
      [tenantId]
    );

    // 2. Strip raw leading emojis from owner 16 notices
    const noticeRes = await client.query(
      `SELECT id, title FROM notices WHERE owner_id = $1`,
      [ownerId]
    );
    let noticesCleaned = 0;
    for (const row of noticeRes.rows) {
      const cleaned = stripLeadingEmoji(row.title);
      if (cleaned && cleaned !== row.title) {
        await client.query(`UPDATE notices SET title = $1 WHERE id = $2`, [cleaned, row.id]);
        noticesCleaned++;
      }
    }

    // 3. Strip raw leading emojis from tenant notifications & remove duplicate Payment Confirmed
    const notifRes = await client.query(
      `SELECT id, title, link FROM notifications WHERE user_id = $1 ORDER BY id ASC`,
      [tenantUserId]
    );
    let notifsCleaned = 0;
    let notifsDeduped = 0;
    const seenPaymentKeys = new Set();
    for (const row of notifRes.rows) {
      const cleaned = stripLeadingEmoji(row.title);
      if (cleaned && cleaned !== row.title) {
        await client.query(`UPDATE notifications SET title = $1 WHERE id = $2`, [cleaned, row.id]);
        notifsCleaned++;
      }
      if (cleaned.startsWith('Payment Confirmed:')) {
        if (seenPaymentKeys.has(cleaned)) {
          await client.query(`DELETE FROM notifications WHERE id = $1`, [row.id]);
          notifsDeduped++;
        } else {
          seenPaymentKeys.add(cleaned);
        }
      }
    }

    // 4. Find Tanvir's active agreement for unit/building
    const agRes = await client.query(
      `SELECT a.id AS agreement_id, a.unit_id, u.building_id
       FROM agreements a
       JOIN units u ON u.id = a.unit_id
       WHERE a.tenant_id = $1 AND a.status = 'ACTIVE'
       ORDER BY a.id DESC
       LIMIT 1`,
      [tenantId]
    );

    let invoiceSeeded = false;
    let maintenanceSeeded = false;

    if (agRes.rows.length > 0) {
      const { agreement_id: agreementId, unit_id: unitId, building_id: buildingId } = agRes.rows[0];

      // Seed 1 open/unpaid invoice (INV-202701-0181) if not present
      const existingInv = await client.query(
        `SELECT id FROM invoices WHERE invoice_no = 'INV-202701-0181' LIMIT 1`
      );
      if (existingInv.rows.length === 0) {
        const invInsert = await client.query(
          `INSERT INTO invoices (
             owner_id, agreement_id, unit_id, building_id, tenant_id,
             invoice_no, billing_month, due_date, subtotal, late_fee, discount, total, paid_amount, status
           ) VALUES (
             $1, $2, $3, $4, $5,
             'INV-202701-0181', '2027-01-01', '2027-01-10', 32680.00, 0.00, 0.00, 32680.00, 0.00, 'UNPAID'
           )
           RETURNING id`,
          [ownerId, agreementId, unitId, buildingId, tenantId]
        );
        const invoiceId = invInsert.rows[0].id;

        const items = [
          ['RENT', 'Apartment Base Rent', 1, 25000.0, 25000.0],
          ['SERVICE_CHARGE', 'Building Service & Maintenance Charge', 1, 3500.0, 3500.0],
          ['BILL', 'Electricity (188 kWh + ৳100 Fixed Demand)', 188, 12.5, 2450.0],
          ['BILL', 'Govt Gas Line Monthly Charge', 1, 1080.0, 1080.0],
          ['BILL', 'WASA Water Supply Charge', 1, 500.0, 500.0],
          ['BILL', 'Waste & Garbage Collection', 1, 150.0, 150.0],
        ];
        for (const [type, desc, qty, price, amount] of items) {
          await client.query(
            `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [invoiceId, type, desc, qty, price, amount]
          );
        }
        invoiceSeeded = true;
      }

      // Seed 1 realistic IN_PROGRESS maintenance ticket if Tanvir currently has 0
      const existingMaint = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM maintenance_requests WHERE raised_by = $1`,
        [tenantUserId]
      );
      if (existingMaint.rows[0].cnt === 0) {
        const mechRes = await client.query(
          `SELECT id FROM mechanics WHERE owner_id = $1 ORDER BY CASE WHEN skill ILIKE '%plumb%' THEN 0 ELSE 1 END, id ASC LIMIT 1`,
          [ownerId]
        );
        const mechanicId = mechRes.rows[0]?.id || null;

        await client.query(
          `INSERT INTO maintenance_requests (
             owner_id, building_id, unit_id, raised_by, title, description, category, priority, status, mechanic_id
           ) VALUES (
             $1, $2, $3, $4,
             'Kitchen sink drainage pipe minor leak',
             'Slow drip noticed under the kitchen sink cabinet during dishwashing. Please inspect the U-trap washer and seal.',
             'Plumbing', 'HIGH', $5, $6
           )`,
          [ownerId, buildingId, unitId, tenantUserId, mechanicId ? 'IN_PROGRESS' : 'OPEN', mechanicId]
        );
        maintenanceSeeded = true;
      }
    }

    await client.query('COMMIT');
    console.log('[refresh-tenant-demo] Complete:', {
      tenantId,
      noticesCleaned,
      notifsCleaned,
      notifsDeduped,
      invoiceSeeded,
      maintenanceSeeded,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

run()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[refresh-tenant-demo] Failed:', err);
    await pool.end().catch(() => {});
    process.exit(1);
  });
