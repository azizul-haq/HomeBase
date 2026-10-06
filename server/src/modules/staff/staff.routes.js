const { Router } = require('express');
const staffController = require('./staff.controller');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const {
  createStaffSchema,
  updateStaffSchema,
  updatePermissionsSchema,
  updateStatusSchema,
} = require('./staff.schema');

const router = Router();

// All staff management routes require authentication and OWNER role
router.use(authenticate);
router.use(rbac([], ['OWNER']));

// Endpoints
router.get('/permissions', staffController.getPermissions);
router.get('/', staffController.listStaff);
router.post('/', validate(createStaffSchema), staffController.createStaff);
router.put('/:id', validate(updateStaffSchema), staffController.updateStaff);
router.put('/:id/permissions', validate(updatePermissionsSchema), staffController.updatePermissions);
router.patch('/:id/status', validate(updateStatusSchema), staffController.toggleStatus);
router.delete('/:id', staffController.deleteStaff);

module.exports = router;
