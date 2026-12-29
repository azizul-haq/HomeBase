const licenseService = require('./license.service');

async function getMe(req, res, next) {
  try {
    const data = await licenseService.getMyLicense(req.user.owner_id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function updateBranding(req, res, next) {
  try {
    const data = await licenseService.updateBranding(req.user.owner_id, req.body);
    res.status(200).json({
      success: true,
      message: 'Workspace branding updated successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function updateJoinCode(req, res, next) {
  try {
    const data = await licenseService.updateJoinCode(req.user.owner_id, req.body);
    res.status(200).json({
      success: true,
      message: 'Workspace Join Code updated successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function submitRenewal(req, res, next) {
  try {
    const data = await licenseService.submitRenewal(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: 'Maintenance renewal request submitted. Super Admin will verify your TrxID shortly.',
      data,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMe,
  updateBranding,
  updateJoinCode,
  submitRenewal,
};
