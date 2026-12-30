const publicService = require('./public.service');

async function listPlans(req, res, next) {
  try {
    const data = await publicService.getActivePlans();
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function submitInquiry(req, res, next) {
  try {
    const data = await publicService.createSetupInquiry(req.body);
    res.status(201).json({
      success: true,
      message: `Setup inquiry ${data.inquiry_code} received successfully.`,
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function getWorkspaceByCode(req, res, next) {
  try {
    const data = await publicService.getWorkspaceByCode(req.params.code);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPlans,
  submitInquiry,
  getWorkspaceByCode,
};
