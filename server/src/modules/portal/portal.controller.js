const portalService = require('./portal.service');

async function getDashboard(req, res, next) {
  try {
    const data = await portalService.getDashboard(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getInvoices(req, res, next) {
  try {
    const data = await portalService.getInvoices(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getPayments(req, res, next) {
  try {
    const data = await portalService.getPayments(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getLeaseDetails(req, res, next) {
  try {
    const data = await portalService.getLeaseDetails(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getMeterReadings(req, res, next) {
  try {
    const data = await portalService.getMeterReadings(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function payMock(req, res, next) {
  try {
    const result = await portalService.payMock(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Online payment processed successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function submitMaintenance(req, res, next) {
  try {
    const item = await portalService.submitMaintenance(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Maintenance ticket submitted to property management',
      data: item,
    });
  } catch (err) {
    next(err);
  }
}

async function submitComplaint(req, res, next) {
  try {
    const item = await portalService.submitComplaint(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Complaint submitted to property management',
      data: item,
    });
  } catch (err) {
    next(err);
  }
}

async function getMaintenance(req, res, next) {
  try {
    const data = await portalService.getMaintenance(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getComplaints(req, res, next) {
  try {
    const data = await portalService.getComplaints(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getAvailableBuildings(req, res, next) {
  try {
    const data = await portalService.getAvailableBuildings(req.query.join_code);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getAvailableUnits(req, res, next) {
  try {
    const data = await portalService.getAvailableUnits(req.query.building_id, req.query.join_code);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getOnboardingStatus(req, res, next) {
  try {
    const data = await portalService.getOnboardingStatus(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function submitOnboarding(req, res, next) {
  try {
    const result = await portalService.submitOnboarding(req.user.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Onboarding application submitted successfully for review.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = await portalService.updateProfile(req.user.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Profile contact details updated successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file was uploaded. Please select a valid document or image file.',
      });
    }
    const rawType = String(req.query.type || 'nid').toLowerCase();
    const docType = ['photo', 'maintenance', 'nid'].includes(rawType) ? rawType : 'nid';
    const result = await portalService.uploadDocument(req.user.id, req.file, docType);
    const labelMap = {
      photo: 'Photo',
      maintenance: 'Maintenance photo',
      nid: 'Verification Document',
    };
    res.status(200).json({
      success: true,
      message: `${labelMap[docType]} uploaded successfully`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getFamilyMembers(req, res, next) {
  try {
    const data = await portalService.getFamilyMembers(req.user.id);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function addFamilyMember(req, res, next) {
  try {
    const data = await portalService.addFamilyMember(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Family member added successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function removeFamilyMember(req, res, next) {
  try {
    await portalService.removeFamilyMember(req.user.id, req.params.familyId);
    res.status(200).json({
      success: true,
      message: 'Family member removed successfully',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getInvoices,
  getPayments,
  getLeaseDetails,
  getMeterReadings,
  payMock,
  submitMaintenance,
  submitComplaint,
  getMaintenance,
  getComplaints,
  getAvailableBuildings,
  getAvailableUnits,
  getOnboardingStatus,
  submitOnboarding,
  updateProfile,
  uploadDocument,
  getFamilyMembers,
  addFamilyMember,
  removeFamilyMember,
};

