const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const { complaintSchema, respondComplaintSchema } = require('./operations.schema');

router.use(authenticate);

router.get('/', rbac(['complaint.manage']), operationsController.listComplaints);
router.get('/:id', rbac(['complaint.manage']), operationsController.getComplaint);
router.post('/', rbac(['complaint.manage']), validate(complaintSchema), operationsController.createComplaint);
router.patch(
  '/:id/status',
  rbac(['complaint.manage']),
  validate(respondComplaintSchema),
  operationsController.respondComplaint
);

module.exports = router;
