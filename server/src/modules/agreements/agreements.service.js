const agreementsRepository = require('./agreements.repository');
const tenantsRepository = require('../tenants/tenants.repository');
const unitsRepository = require('../units/units.repository');
const { supabaseAdmin } = require('../../config/supabase');
const { query } = require('../../config/db');
const { AppError } = require('../../middleware/error');

async function getAgreements(ownerId, queryParams) {
  return agreementsRepository.listAgreements(ownerId, queryParams);
}

async function getAgreementById(id, ownerId) {
  const agreement = await agreementsRepository.findAgreementById(id, ownerId);
  if (!agreement) {
    throw new AppError('Agreement not found in your workspace', 404);
  }
  return agreement;
}

async function getAgreementForPdf(id, ownerId, user = null) {
  const agreement = await agreementsRepository.findAgreementById(id, ownerId);
  if (!agreement) {
    throw new AppError('Agreement not found in your workspace', 404);
  }
  if (user && user.role === 'TENANT') {
    const tRes = await query(`SELECT id FROM tenants WHERE user_id = $1 LIMIT 1`, [user.id]);
    const tenantId = tRes.rows[0]?.id;
    if (!tenantId || Number(agreement.tenant_id) !== Number(tenantId)) {
      throw new AppError('Forbidden: You can only access your own lease agreement documents', 403);
    }
  }
  return agreement;
}

async function getSettlementForPdf(id, ownerId, user = null) {
  const agreement = await getAgreementForPdf(id, ownerId, user);
  if (String(agreement.status || '').toUpperCase() !== 'TERMINATED') {
    throw new AppError(
      'Move-out settlement statement is only available for TERMINATED agreements.',
      400
    );
  }
  return agreementsRepository.getMoveOutSettlementData(id, ownerId);
}

async function moveIn(ownerId, userId, data) {
  // 1. Verify tenant belongs to owner
  const tenant = await tenantsRepository.findTenantById(data.tenant_id, ownerId);
  if (!tenant) {
    throw new AppError('Tenant not found in your workspace', 404);
  }

  // 2. Verify unit belongs to owner
  const unit = await unitsRepository.findUnitById(data.unit_id, ownerId);
  if (!unit) {
    throw new AppError('Apartment unit not found in your workspace', 404);
  }

  // 3. Execute atomic move-in transaction
  try {
    const agreement = await agreementsRepository.executeMoveInTransaction({
      owner_id: ownerId,
      user_id: userId,
      ...data,
    });
    return agreementsRepository.findAgreementById(agreement.id, ownerId);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function updateAgreement(id, ownerId, data) {
  const agreement = await agreementsRepository.findAgreementById(id, ownerId);
  if (!agreement) {
    throw new AppError('Agreement not found in your workspace', 404);
  }

  return agreementsRepository.updateAgreement(id, ownerId, data);
}

async function getAgreementDeposits(id, ownerId) {
  const agreement = await agreementsRepository.findAgreementById(id, ownerId);
  if (!agreement) {
    throw new AppError('Agreement not found in your workspace', 404);
  }

  return agreementsRepository.getAgreementDeposits(id, ownerId);
}

async function addDepositTransaction(id, ownerId, userId, data) {
  const agreement = await agreementsRepository.findAgreementById(id, ownerId);
  if (!agreement) {
    throw new AppError('Agreement not found in your workspace', 404);
  }

  try {
    const txn = await agreementsRepository.addDepositTransaction(ownerId, userId, id, data);
    const deposits = await agreementsRepository.getAgreementDeposits(id, ownerId);
    return {
      transaction: txn,
      summary: deposits.summary,
    };
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function moveOut(id, ownerId, userId, data) {
  const agreement = await agreementsRepository.findAgreementById(id, ownerId);
  if (!agreement) {
    throw new AppError('Agreement not found in your workspace', 404);
  }

  try {
    return await agreementsRepository.executeMoveOutSettlement({
      owner_id: ownerId,
      user_id: userId,
      agreement_id: id,
      ...data,
    });
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function renewAgreement(id, ownerId, userId, data) {
  const agreement = await agreementsRepository.findAgreementById(id, ownerId);
  if (!agreement) {
    throw new AppError('Agreement not found in your workspace', 404);
  }

  try {
    return await agreementsRepository.executeRenewalTransaction({
      owner_id: ownerId,
      user_id: userId,
      agreement_id: id,
      ...data,
    });
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

const notificationsRepo = require('../notifications/notifications.repository');

async function checkLeaseExpiries(ownerId = null) {
  const agreements = await agreementsRepository.getAgreementsForExpiryMonitoring(ownerId);
  let remindersSent = 0;
  let expiredCount = 0;

  for (const ag of agreements) {
    const daysLeft = parseInt(ag.days_left, 10);

    // 1. Reminders at intervals: 30, 15, and 7 days
    if ([30, 15, 7].includes(daysLeft)) {
      const title = `Lease Expiring in ${daysLeft} Days: Unit ${ag.unit_no}`;
      const hasRecent = await notificationsRepo.hasRecentNotification(ag.owner_id, title, `/agreements/${ag.id}`);
      if (!hasRecent) {
        await notificationsRepo.createNotification({
          user_id: ag.owner_id,
          title,
          message: `Agreement for tenant ${ag.tenant_name} (Unit ${ag.unit_no}, ${ag.building_name}) is expiring in ${daysLeft} days on ${ag.end_date}.`,
          link: `/agreements/${ag.id}`,
        });
        remindersSent++;

        if (ag.tenant_user_id) {
          await notificationsRepo.createNotification({
            user_id: ag.tenant_user_id,
            title: `Your Lease Expires in ${daysLeft} Days`,
            message: `Your lease for Unit ${ag.unit_no} will expire on ${ag.end_date}. Contact management to discuss renewal.`,
            link: `/portal/dashboard`,
          });
        }
      }
    }

    // 2. Mark past end_date agreements as EXPIRED (BR-A5)
    if (daysLeft < 0) {
      await query(`UPDATE agreements SET status = 'EXPIRED', updated_at = NOW() WHERE id = $1`, [ag.id]);
      // Update unit status to VACANT if no other active agreement exists for this unit
      await query(
        `UPDATE units 
         SET status = 'VACANT', vacant_since = CURRENT_DATE, updated_at = NOW() 
         WHERE id = $1 AND status = 'OCCUPIED' 
           AND NOT EXISTS (SELECT 1 FROM agreements WHERE unit_id = $1 AND status = 'ACTIVE')`,
        [ag.unit_id]
      );
      expiredCount++;

      const title = `Lease Expired: Unit ${ag.unit_no}`;
      const hasRecent = await notificationsRepo.hasRecentNotification(ag.owner_id, title, `/agreements/${ag.id}`);
      if (!hasRecent) {
        await notificationsRepo.createNotification({
          user_id: ag.owner_id,
          title,
          message: `Agreement for ${ag.tenant_name} (Unit ${ag.unit_no}) expired on ${ag.end_date} and is now marked EXPIRED.`,
          link: `/agreements/${ag.id}`,
        });
      }
    }
  }

  return {
    checked: agreements.length,
    reminders_sent: remindersSent,
    expired_count: expiredCount,
  };
}

async function deleteAgreement(id, ownerId) {
  const { getClient } = require('../../config/db');
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const lockRes = await client.query(
      `SELECT a.*, u.unit_no, t.full_name AS tenant_name
       FROM agreements a
       JOIN units u ON u.id = a.unit_id
       JOIN tenants t ON t.id = a.tenant_id
       WHERE a.id = $1 AND a.owner_id = $2
       FOR UPDATE OF a`,
      [id, ownerId]
    );

    if (lockRes.rows.length === 0) {
      throw new AppError('Agreement not found in your workspace', 404);
    }
    const agreement = lockRes.rows[0];

    // Safety: If invoices exist for this agreement, block hard delete
    const invRes = await client.query('SELECT COUNT(*) as count FROM invoices WHERE agreement_id = $1', [id]);
    const invoiceCount = parseInt(invRes.rows[0]?.count || 0, 10);
    if (invoiceCount > 0) {
      throw new AppError(
        `Cannot delete agreement: it has ${invoiceCount} linked invoice(s). Settle via Move-Out instead.`,
        400
      );
    }

    // Delete deposit transactions, agreement bills & agreement atomically
    await client.query('DELETE FROM deposit_transactions WHERE agreement_id = $1', [id]);
    await client.query('DELETE FROM agreement_bills WHERE agreement_id = $1', [id]);
    await client.query('DELETE FROM agreements WHERE id = $1 AND owner_id = $2', [id, ownerId]);

    // Only free unit to VACANT if NO other ACTIVE agreement exists on that unit
    await client.query(
      `UPDATE units
       SET status = 'VACANT', vacant_since = CURRENT_DATE, updated_at = NOW()
       WHERE id = $1 AND status = 'OCCUPIED'
         AND NOT EXISTS (
           SELECT 1 FROM agreements WHERE unit_id = $1 AND status = 'ACTIVE'
         )`,
      [agreement.unit_id]
    );

    await client.query('COMMIT');
    return {
      success: true,
      message: 'Lease agreement deleted successfully.',
      deletedRecord: agreement,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getAgreements,
  getAgreementById,
  getAgreementForPdf,
  getSettlementForPdf,
  moveIn,
  updateAgreement,
  deleteAgreement,
  getAgreementDeposits,
  addDepositTransaction,
  moveOut,
  renewAgreement,
  checkLeaseExpiries,
};

