const licenseService = require('./license.service');
const { uploadFile } = require('../../utils/storage');
const { AppError } = require('../../middleware/error');

async function getMe(req, res, next) {
  try {
    const data = await licenseService.getMyLicense(req.user.owner_id);
    if (req.user.role !== 'OWNER') {
      // M2: Strip SaaS billing/fee/TrxID/join_code details for non-owner staff
      const lic = data.license || {};
      return res.status(200).json({
        success: true,
        data: {
          license: {
            owner_id: lic.owner_id,
            workspace_name: lic.workspace_name,
            logo_url: lic.logo_url,
            status: lic.status,
            effective_status: lic.effective_status,
            expires_at: lic.expires_at,
            grace_days: lic.grace_days,
            days_remaining: lic.days_remaining,
          },
          usage: data.usage,
          payments: [],
        },
      });
    }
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

async function uploadLogo(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('Please select a logo image to upload', 400);
    }
    const uploaded = await uploadFile(req.file, 'logos');
    res.status(200).json({
      success: true,
      message: 'Logo uploaded successfully',
      data: {
        logo_url: uploaded.url,
      },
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
  uploadLogo,
  updateJoinCode,
  submitRenewal,
};
