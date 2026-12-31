const authService = require('./auth.service');
const { ALLOW_PUBLIC_OWNER_SIGNUP } = require('../../config/env');

async function getPublicConfig(req, res) {
  res.status(200).json({
    success: true,
    data: {
      allow_public_owner_signup: Boolean(ALLOW_PUBLIC_OWNER_SIGNUP),
    },
  });
}

async function register(req, res, next) {
  try {
    const result = await authService.registerOwner(req.body);
    res.status(201).json({
      success: true,
      message: 'Workspace owner account registered successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function registerTenant(req, res, next) {
  try {
    const result = await authService.registerTenant(req.body);
    res.status(201).json({
      success: true,
      message: 'Tenant resident account registered successfully. Please complete your onboarding verification.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await authService.getMe(req.user.id);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const profile = await authService.getProfile(req.user.id);
    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const profile = await authService.updateProfile(req.user.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: profile,
    });
  } catch (err) {
    next(err);
  }
}

async function uploadProfilePhoto(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file uploaded. Please select a JPG, PNG, or WEBP image.',
      });
    }
    const result = await authService.uploadProfilePhoto(req.user.id, req.file);
    res.status(200).json({
      success: true,
      message: 'Profile photo updated successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const result = await authService.changePassword(
      req.user.id,
      req.user.auth_user_id,
      {
        current_password: req.body.current_password,
        new_password: req.body.new_password,
      }
    );
    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}

async function getInvite(req, res, next) {
  try {
    const data = await authService.getInviteDetails(req.params.token);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function acceptInvite(req, res, next) {
  try {
    const result = await authService.acceptTenantInvite(req.body);
    res.status(200).json({
      success: true,
      message: 'Invitation accepted and account activated successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const result = await authService.forgotPassword(req.body);
    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicConfig,
  register,
  registerTenant,
  login,
  forgotPassword,
  getMe,
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  changePassword,
  getInvite,
  acceptInvite,
};
