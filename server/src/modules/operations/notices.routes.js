const express = require('express');
const router = express.Router();
const operationsController = require('./operations.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const { noticeSchema } = require('./operations.schema');

router.use(authenticate);

router.get('/', rbac([], ['OWNER', 'MANAGER']), operationsController.listNotices);
router.get('/:id', rbac([], ['OWNER', 'MANAGER']), operationsController.getNotice);
router.post('/', rbac(['notice.manage']), validate(noticeSchema), operationsController.createNotice);
router.put('/:id', rbac(['notice.manage']), validate(noticeSchema), operationsController.updateNotice);
router.delete('/:id', rbac(['notice.manage']), operationsController.deleteNotice);

module.exports = router;
