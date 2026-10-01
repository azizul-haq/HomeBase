const express = require('express');
const router = express.Router();
const expensesController = require('./expenses.controller');
const { authenticate } = require('../../middleware/auth');
const { rbac } = require('../../middleware/rbac');
const { validate } = require('../../middleware/validate');
const { createExpenseSchema, updateExpenseSchema } = require('./expenses.schema');

router.use(authenticate);

// Expense Summary KPI (AP-18 & AP-20)
router.get('/summary', rbac(['expense.manage', 'report.view']), expensesController.getSummary);

// Expense List & Detail
router.get('/', rbac(['expense.manage', 'report.view']), expensesController.listExpenses);
router.get('/:id', rbac(['expense.manage']), expensesController.getExpense);

// Expense CRUD
router.post(
  '/',
  rbac(['expense.manage']),
  validate(createExpenseSchema),
  expensesController.createExpense
);

router.put(
  '/:id',
  rbac(['expense.manage']),
  validate(updateExpenseSchema),
  expensesController.updateExpense
);

router.delete('/:id', rbac(['expense.manage']), expensesController.deleteExpense);

module.exports = router;
