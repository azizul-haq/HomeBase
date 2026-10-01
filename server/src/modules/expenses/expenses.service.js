const expensesRepo = require('./expenses.repository');
const { AppError } = require('../../middleware/error');

async function getCategories(ownerId) {
  return expensesRepo.listCategories(ownerId);
}

async function createCategory(ownerId, data) {
  try {
    return await expensesRepo.createCategory(ownerId, data.name);
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(`An expense category named "${data.name}" already exists`, 409);
    }
    throw err;
  }
}

async function updateCategory(id, ownerId, data) {
  try {
    const updated = await expensesRepo.updateCategory(id, ownerId, data.name);
    if (!updated) {
      throw new AppError('Expense category not found', 404);
    }
    return updated;
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError(`An expense category named "${data.name}" already exists`, 409);
    }
    throw err;
  }
}

async function deleteCategory(id, ownerId) {
  try {
    const deleted = await expensesRepo.deleteCategory(id, ownerId);
    if (!deleted) {
      throw new AppError('Expense category not found', 404);
    }
    return deleted;
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function getExpenses(ownerId, queryParams) {
  return expensesRepo.listExpenses(ownerId, queryParams);
}

async function getExpenseById(id, ownerId) {
  const expense = await expensesRepo.findExpenseById(id, ownerId);
  if (!expense) {
    throw new AppError('Expense record not found in your workspace', 404);
  }
  return expense;
}

async function createExpense(ownerId, userId, data) {
  try {
    return await expensesRepo.createExpense(ownerId, userId, data);
  } catch (err) {
    if (err.statusCode) {
      throw new AppError(err.message, err.statusCode);
    }
    throw err;
  }
}

async function updateExpense(id, ownerId, data) {
  const existing = await expensesRepo.findExpenseById(id, ownerId);
  if (!existing) {
    throw new AppError('Expense record not found in your workspace', 404);
  }
  return expensesRepo.updateExpense(id, ownerId, data);
}

async function deleteExpense(id, ownerId) {
  const existing = await expensesRepo.findExpenseById(id, ownerId);
  if (!existing) {
    throw new AppError('Expense record not found in your workspace', 404);
  }
  return expensesRepo.deleteExpense(id, ownerId);
}

async function getSummary(ownerId, queryParams) {
  return expensesRepo.getExpenseSummary(ownerId, queryParams);
}

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getSummary,
};
