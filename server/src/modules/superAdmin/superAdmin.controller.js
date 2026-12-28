const superAdminService = require('./superAdmin.service');

async function getOverview(req, res, next) {
  try {
    const data = await superAdminService.getOverview();
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function listOwners(req, res, next) {
  try {
    const data = await superAdminService.listOwners();
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function createOwner(req, res, next) {
  try {
    const data = await superAdminService.createOwner(req.body);
    res.status(201).json({
      success: true,
      message: 'Client owner workspace provisioned successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function updateOwnerLicense(req, res, next) {
  try {
    const data = await superAdminService.updateOwnerLicense(Number(req.params.ownerId), req.body);
    res.status(200).json({
      success: true,
      message: 'Owner license updated successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function listPayments(req, res, next) {
  try {
    const data = await superAdminService.listPayments(req.query.status);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function reviewPayment(req, res, next) {
  try {
    const data = await superAdminService.reviewPayment(
      Number(req.params.id),
      req.user.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: `Payment ${req.body.action === 'APPROVE' ? 'approved and license extended' : 'rejected'} successfully`,
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOverview,
  listOwners,
  createOwner,
  updateOwnerLicense,
  listPayments,
  reviewPayment,
};
