const { query, getClient } = require('../../config/db');
const { buildPaginatedQuery, buildPaginationMeta } = require('../../utils/pagination');

const DEFAULT_CATEGORIES = [
  'Maintenance & Repairs',
  'Utility Bills',
  'Staff Salary',
  'Security & Guard',
  'Cleaning & Janitorial',
  'Municipal Taxes',
  'General / Administrative',
];

async function seedDefaultCategories(ownerId) {
  for (const name of DEFAULT_CATEGORIES) {
    await query(
      `INSERT INTO expense_categories (owner_id, name)
       VALUES ($1, $2)
       ON CONFLICT (owner_id, name) DO NOTHING`,
      [ownerId, name]
    );
  }
}

async function listCategories(ownerId) {
  let res = await query(
    `SELECT id, name FROM expense_categories WHERE owner_id = $1 ORDER BY name ASC`,
    [ownerId]
  );
  if (res.rows.length === 0) {
    await seedDefaultCategories(ownerId);
    res = await query(
      `SELECT id, name FROM expense_categories WHERE owner_id = $1 ORDER BY name ASC`,
      [ownerId]
    );
  }
  return res.rows;
}

async function createCategory(ownerId, name) {
  const res = await query(
    `INSERT INTO expense_categories (owner_id, name)
     VALUES ($1, $2)
     RETURNING *`,
    [ownerId, name]
  );
  return res.rows[0];
}

async function updateCategory(id, ownerId, name) {
  const res = await query(
    `UPDATE expense_categories
     SET name = $1
     WHERE id = $2 AND owner_id = $3
     RETURNING *`,
    [name, id, ownerId]
  );
  return res.rows[0] || null;
}

async function deleteCategory(id, ownerId) {
  // Check if any expenses are using this category
  const checkRes = await query(
    `SELECT COUNT(*) as count FROM expenses WHERE category_id = $1 AND owner_id = $2`,
    [id, ownerId]
  );
  if (parseInt(checkRes.rows[0].count, 10) > 0) {
    throw {
      statusCode: 400,
      message: `Cannot delete category: ${checkRes.rows[0].count} expense record(s) are linked to it.`,
    };
  }

  const res = await query(
    `DELETE FROM expense_categories WHERE id = $1 AND owner_id = $2 RETURNING id`,
    [id, ownerId]
  );
  return res.rows[0] || null;
}

async function listExpenses(ownerId, queryParams = {}) {
  const baseSelect = `
    SELECT 
      e.id,
      e.owner_id,
      e.building_id,
      e.category_id,
      e.amount,
      e.expense_date,
      e.description,
      e.paid_to,
      e.maintenance_request_id,
      e.created_at,
      ec.name as category_name,
      b.name as building_name,
      u.name as created_by_name
  `;

  const fromClause = `
    FROM expenses e
    JOIN expense_categories ec ON ec.id = e.category_id
    LEFT JOIN buildings b ON b.id = e.building_id
    LEFT JOIN users u ON u.id = e.created_by
  `;

  const whereClauses = ['e.owner_id = $1'];
  const initialParams = [ownerId];

  if (queryParams.from) {
    whereClauses.push(`e.expense_date >= $${initialParams.length + 1}::DATE`);
    initialParams.push(queryParams.from);
  }

  if (queryParams.to) {
    whereClauses.push(`e.expense_date <= $${initialParams.length + 1}::DATE`);
    initialParams.push(queryParams.to);
  }

  const sanitizedParams = { ...queryParams };
  if (queryParams.building_id === 'null' || queryParams.building_id === 'corporate') {
    whereClauses.push(`e.building_id IS NULL`);
    delete sanitizedParams.building_id;
  }

  const { sql, countSql, params, countParams, page, limit } = buildPaginatedQuery({
    baseSelect,
    fromClause,
    whereClauses,
    initialParams,
    queryParams: sanitizedParams,
    searchColumns: ['e.description', 'e.paid_to', 'ec.name', 'b.name'],
    idSearch: [
      { column: 'e.id', prefix: 'EXP' },
      { column: 'b.id', prefix: 'BLD' },
    ],
    filterMappings: {
      category_id: 'e.category_id',
      building_id: 'e.building_id',
    },
    sortWhitelist: ['expense_date', 'amount', 'created_at', 'category_name'],
    sortMap: { category_name: 'ec.name' },
    defaultSort: 'e.expense_date',
    defaultOrder: 'desc',
  });

  const [dataRes, countRes] = await Promise.all([
    query(sql, params),
    query(countSql, countParams),
  ]);

  const meta = buildPaginationMeta(countRes.rows[0]?.total || 0, page, limit);

  return {
    data: dataRes.rows,
    meta,
  };
}

async function findExpenseById(id, ownerId) {
  const sql = `
    SELECT 
      e.*,
      ec.name as category_name,
      b.name as building_name,
      u.name as created_by_name
    FROM expenses e
    JOIN expense_categories ec ON ec.id = e.category_id
    LEFT JOIN buildings b ON b.id = e.building_id
    LEFT JOIN users u ON u.id = e.created_by
    WHERE e.id = $1 AND e.owner_id = $2
  `;
  const res = await query(sql, [id, ownerId]);
  return res.rows[0] || null;
}

async function createExpense(ownerId, userId, data) {
  // H2: Validate category_id, building_id, and maintenance_request_id belong to this owner
  const catCheck = await query(
    `SELECT id FROM expense_categories WHERE id = $1 AND owner_id = $2 LIMIT 1`,
    [data.category_id, ownerId]
  );
  if (catCheck.rows.length === 0) {
    throw { statusCode: 404, message: 'Expense category not found in your workspace' };
  }
  if (data.building_id) {
    const bCheck = await query(
      `SELECT id FROM buildings WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [data.building_id, ownerId]
    );
    if (bCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Building not found in your workspace' };
    }
  }
  if (data.maintenance_request_id) {
    const mrCheck = await query(
      `SELECT id FROM maintenance_requests WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [data.maintenance_request_id, ownerId]
    );
    if (mrCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Maintenance request not found in your workspace' };
    }
  }

  // Guard against duplicate maintenance expense (BR-6.12)
  if (data.maintenance_request_id) {
    const dupCheck = await query(
      `SELECT id FROM expenses WHERE owner_id = $1 AND maintenance_request_id = $2 LIMIT 1`,
      [ownerId, data.maintenance_request_id]
    );
    if (dupCheck.rows.length > 0) {
      throw {
        statusCode: 409,
        message: `An expense record (#${dupCheck.rows[0].id}) is already recorded for maintenance request #${data.maintenance_request_id}.`,
      };
    }
  }

  const sql = `
    INSERT INTO expenses (
      owner_id, building_id, category_id, amount, expense_date, description, paid_to, maintenance_request_id, created_by
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;
  `;
  const res = await query(sql, [
    ownerId,
    data.building_id || null,
    data.category_id,
    data.amount,
    data.expense_date,
    data.description || null,
    data.paid_to || null,
    data.maintenance_request_id || null,
    userId,
  ]);

  const expense = res.rows[0];

  // Log activity
  await query(
    `INSERT INTO activity_logs (owner_id, user_id, action, entity, entity_id, details)
     VALUES ($1, $2, 'EXPENSE_RECORDED', 'expenses', $3, $4)`,
    [
      ownerId,
      userId,
      expense.id,
      JSON.stringify({
        amount: data.amount,
        category_id: data.category_id,
        building_id: data.building_id,
        expense_date: data.expense_date,
        paid_to: data.paid_to,
      }),
    ]
  );

  return findExpenseById(expense.id, ownerId);
}

async function updateExpense(id, ownerId, data) {
  // H2: Validate updated category_id and building_id belong to this owner
  if (data.category_id !== undefined) {
    const catCheck = await query(
      `SELECT id FROM expense_categories WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [data.category_id, ownerId]
    );
    if (catCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Expense category not found in your workspace' };
    }
  }
  if (data.building_id) {
    const bCheck = await query(
      `SELECT id FROM buildings WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [data.building_id, ownerId]
    );
    if (bCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Building not found in your workspace' };
    }
  }

  const fields = [];
  const params = [id, ownerId];

  if (data.category_id !== undefined) {
    fields.push(`category_id = $${params.length + 1}`);
    params.push(data.category_id);
  }
  if (data.building_id !== undefined) {
    fields.push(`building_id = $${params.length + 1}`);
    params.push(data.building_id || null);
  }
  if (data.amount !== undefined) {
    fields.push(`amount = $${params.length + 1}`);
    params.push(data.amount);
  }
  if (data.expense_date !== undefined) {
    fields.push(`expense_date = $${params.length + 1}`);
    params.push(data.expense_date);
  }
  if (data.description !== undefined) {
    fields.push(`description = $${params.length + 1}`);
    params.push(data.description || null);
  }
  if (data.paid_to !== undefined) {
    fields.push(`paid_to = $${params.length + 1}`);
    params.push(data.paid_to || null);
  }

  if (fields.length === 0) {
    return findExpenseById(id, ownerId);
  }

  const sql = `
    UPDATE expenses
    SET ${fields.join(', ')}
    WHERE id = $1 AND owner_id = $2
    RETURNING id;
  `;
  const res = await query(sql, params);
  if (res.rows.length === 0) return null;

  return findExpenseById(id, ownerId);
}

async function deleteExpense(id, ownerId) {
  const res = await query(
    `DELETE FROM expenses WHERE id = $1 AND owner_id = $2 RETURNING id`,
    [id, ownerId]
  );
  return res.rows[0] || null;
}

async function getExpenseSummary(ownerId, { from, to, building_id } = {}) {
  let where = `WHERE e.owner_id = $1`;
  const params = [ownerId];

  if (from) {
    where += ` AND e.expense_date >= $${params.length + 1}::DATE`;
    params.push(from);
  }
  if (to) {
    where += ` AND e.expense_date <= $${params.length + 1}::DATE`;
    params.push(to);
  }
  if (building_id) {
    if (building_id === 'null' || building_id === 'corporate') {
      where += ` AND e.building_id IS NULL`;
    } else {
      where += ` AND e.building_id = $${params.length + 1}`;
      params.push(building_id);
    }
  }

  // 1. Total summary + linked maintenance repairs
  const totalRes = await query(
    `SELECT
       COUNT(*) as total_count,
       COALESCE(SUM(amount), 0) as total_amount,
       COUNT(*) FILTER (WHERE e.maintenance_request_id IS NOT NULL) as linked_repairs_count,
       COALESCE(SUM(e.amount) FILTER (WHERE e.maintenance_request_id IS NOT NULL), 0) as linked_repairs_amount
     FROM expenses e ${where}`,
    params
  );

  // 2. By Category
  const catRes = await query(
    `SELECT 
       ec.id as category_id,
       ec.name as category_name,
       COUNT(e.id) as count,
       COALESCE(SUM(e.amount), 0) as total_amount
     FROM expense_categories ec
     LEFT JOIN expenses e ON e.category_id = ec.id ${where.replace('WHERE e.owner_id', 'AND e.owner_id')}
     WHERE ec.owner_id = $1
     GROUP BY ec.id, ec.name
     ORDER BY total_amount DESC`,
    params
  );

  // 3. By Building
  const bRes = await query(
    `SELECT 
       COALESCE(b.id, 0) as building_id,
       COALESCE(b.name, 'Corporate / General') as building_name,
       COUNT(e.id) as count,
       COALESCE(SUM(e.amount), 0) as total_amount
     FROM expenses e
     LEFT JOIN buildings b ON b.id = e.building_id
     ${where}
     GROUP BY b.id, b.name
     ORDER BY total_amount DESC`,
    params
  );

  return {
    total_amount: Number(totalRes.rows[0]?.total_amount || 0),
    total_count: parseInt(totalRes.rows[0]?.total_count || 0, 10),
    linked_repairs_count: parseInt(totalRes.rows[0]?.linked_repairs_count || 0, 10),
    linked_repairs_amount: Number(totalRes.rows[0]?.linked_repairs_amount || 0),
    by_category: catRes.rows.map((r) => ({
      category_id: r.category_id,
      category_name: r.category_name,
      count: parseInt(r.count, 10),
      total_amount: Number(r.total_amount),
    })),
    by_building: bRes.rows.map((r) => ({
      building_id: r.building_id,
      building_name: r.building_name,
      count: parseInt(r.count, 10),
      total_amount: Number(r.total_amount),
    })),
  };
}

module.exports = {
  seedDefaultCategories,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listExpenses,
  findExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
};
