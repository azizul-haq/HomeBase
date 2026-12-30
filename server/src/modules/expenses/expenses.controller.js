const expensesService = require('./expenses.service');
const { recordDeletionAudit, extractIp } = require('../../utils/deletionAudit');

// Category Handlers
async function listCategories(req, res, next) {
  try {
    const categories = await expensesService.getCategories(req.user.owner_id);
    res.json({
      success: true,
      data: categories,
    });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const category = await expensesService.createCategory(req.user.owner_id, req.body);
    res.status(201).json({
      success: true,
      message: 'Expense category created successfully',
      data: category,
    });
  } catch (err) {
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const category = await expensesService.updateCategory(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.json({
      success: true,
      message: 'Expense category updated successfully',
      data: category,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const categories = await expensesService.getCategories(req.user.owner_id);
    const existing = categories.find((c) => Number(c.id) === Number(req.params.id));
    await expensesService.deleteCategory(req.params.id, req.user.owner_id);
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'expense_category',
      entityId: existing?.id || req.params.id,
      entityCode: `CAT-${String(existing?.id || req.params.id).padStart(4, '0')}`,
      summary: `expense category "${existing?.name || `#${req.params.id}`}"`,
      snapshot: existing || { id: req.params.id },
      ipAddress: extractIp(req),
    });
    res.json({
      success: true,
      message: 'Expense category deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

// Expense Handlers
async function listExpenses(req, res, next) {
  try {
    const result = await expensesService.getExpenses(req.user.owner_id, req.query);
    res.json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
}

async function getExpense(req, res, next) {
  try {
    const expense = await expensesService.getExpenseById(req.params.id, req.user.owner_id);
    res.json({
      success: true,
      data: expense,
    });
  } catch (err) {
    next(err);
  }
}

async function createExpense(req, res, next) {
  try {
    const expense = await expensesService.createExpense(
      req.user.owner_id,
      req.user.id,
      req.body
    );
    res.status(201).json({
      success: true,
      message: 'Expense recorded successfully',
      data: expense,
    });
  } catch (err) {
    next(err);
  }
}

async function updateExpense(req, res, next) {
  try {
    const expense = await expensesService.updateExpense(
      req.params.id,
      req.user.owner_id,
      req.body
    );
    res.json({
      success: true,
      message: 'Expense record updated successfully',
      data: expense,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteExpense(req, res, next) {
  try {
    const existing = await expensesService.getExpenseById(req.params.id, req.user.owner_id);
    await expensesService.deleteExpense(req.params.id, req.user.owner_id);
    await recordDeletionAudit({
      ownerId: req.user.owner_id,
      actor: req.user,
      actionType: 'DELETE',
      entityType: 'expense',
      entityId: existing.id,
      entityCode: `EXP-${String(existing.id).padStart(4, '0')}`,
      summary: `expense "${existing.description || existing.category_name}" (BDT ${existing.amount})`,
      snapshot: existing,
      ipAddress: extractIp(req),
    });
    res.json({
      success: true,
      message: 'Expense record deleted successfully',
    });
  } catch (err) {
    next(err);
  }
}

async function getSummary(req, res, next) {
  try {
    const summary = await expensesService.getSummary(req.user.owner_id, req.query);
    res.json({
      success: true,
      data: summary,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getSummary,
};
