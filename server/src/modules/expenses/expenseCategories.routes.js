const express = require('express');
const router = express.Router();
const expensesController = require('./expenses.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const { categorySchema } = require('./expenses.schema');

router.use(authenticate);

router.get('/', rbac(['expense.manage', 'report.view']), expensesController.listCategories);
router.post(
  '/',
  rbac(['expense.manage']),
  validate(categorySchema),
  expensesController.createCategory
);
router.put(
  '/:id',
  rbac(['expense.manage']),
  validate(categorySchema),
  expensesController.updateCategory
);
router.delete('/:id', rbac(['expense.manage']), expensesController.deleteCategory);

module.exports = router;
