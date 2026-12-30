const { query } = require('../../config/db');
const { getDhakaMonthBounds, getDhakaRecentMonths } = require('../../utils/dateDhaka');

async function getDashboardKPIs(ownerId) {
  // 1. Property & Units Occupancy
  const unitsRes = await query(
    `SELECT 
       COUNT(u.id) as total_units,
       COUNT(CASE WHEN u.status = 'OCCUPIED' THEN 1 END) as occupied_units,
       COUNT(CASE WHEN u.status = 'VACANT' THEN 1 END) as vacant_units,
       COALESCE(SUM(CASE WHEN u.status = 'VACANT' THEN u.base_rent ELSE 0 END), 0) as vacant_loss_potential
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE b.owner_id = $1`,
    [ownerId]
  );

  const totalUnits = parseInt(unitsRes.rows[0]?.total_units || 0, 10);
  const occupiedUnits = parseInt(unitsRes.rows[0]?.occupied_units || 0, 10);
  const vacantUnits = parseInt(unitsRes.rows[0]?.vacant_units || 0, 10);
  const vacantLoss = Number(unitsRes.rows[0]?.vacant_loss_potential || 0);
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  // 2. Buildings Count
  const bRes = await query(`SELECT COUNT(*) as count FROM buildings WHERE owner_id = $1`, [ownerId]);
  const totalBuildings = parseInt(bRes.rows[0]?.count || 0, 10);

  // 3. Tenants Count
  const tRes = await query(`SELECT COUNT(*) as count FROM tenants WHERE owner_id = $1 AND status = 'ACTIVE'`, [ownerId]);
  const activeTenants = parseInt(tRes.rows[0]?.count || 0, 10);

  // 4. Current Month Financials (Invoices & Payments) — Asia/Dhaka bounds, excluding CANCELLED
  const { monthStart: currentMonthStart, nextMonthStart } = getDhakaMonthBounds();
  const finRes = await query(
    `SELECT 
       COALESCE(SUM(total), 0) as current_month_billed,
       COALESCE(SUM(paid_amount), 0) as current_month_collected
     FROM invoices
     WHERE owner_id = $1 AND billing_month = $2::DATE AND status != 'CANCELLED'`,
    [ownerId, currentMonthStart]
  );

  const monthBilled = Number(finRes.rows[0]?.current_month_billed || 0);
  const monthCollected = Number(finRes.rows[0]?.current_month_collected || 0);
  const collectionRate = monthBilled > 0 ? Math.round((monthCollected / monthBilled) * 100) : 0;

  // 5. Total Outstanding Overdue Dues across ALL unpaid invoices
  const dueRes = await query(
    `SELECT COALESCE(SUM(total - paid_amount), 0) as total_dues
     FROM invoices
     WHERE owner_id = $1 AND status IN ('UNPAID', 'PARTIAL')`,
    [ownerId]
  );
  const totalOutstandingDues = Number(dueRes.rows[0]?.total_dues || 0);

  // 6. Current Month Operational Expenses (strict lower & upper Dhaka month bounds)
  const expRes = await query(
    `SELECT COALESCE(SUM(amount), 0) as current_month_expenses
     FROM expenses
     WHERE owner_id = $1 AND expense_date >= $2::DATE AND expense_date < $3::DATE`,
    [ownerId, currentMonthStart, nextMonthStart]
  );
  const monthExpenses = Number(expRes.rows[0]?.current_month_expenses || 0);

  // 7. Net Operating Income (NOI)
  const netOperatingIncome = monthCollected - monthExpenses;

  return {
    portfolio: {
      total_buildings: totalBuildings,
      total_units: totalUnits,
      occupied_units: occupiedUnits,
      vacant_units: vacantUnits,
      occupancy_rate: occupancyRate,
      active_tenants: activeTenants,
      monthly_vacant_loss: vacantLoss,
    },
    financials: {
      current_month_billed: monthBilled,
      current_month_collected: monthCollected,
      collection_rate: collectionRate,
      total_outstanding_dues: totalOutstandingDues,
      current_month_expenses: monthExpenses,
      net_operating_income: netOperatingIncome,
    },
  };
}

async function getDashboardCharts(ownerId) {
  // 1. Historical 6 Months Income vs Expense (Asia/Dhaka month buckets)
  const { months: recentMonths, firstMonthStart: sixMonthsStr } = getDhakaRecentMonths(6);

  // Billed and Collected by month (excluding CANCELLED)
  const invRes = await query(
    `SELECT 
       TO_CHAR(billing_month, 'YYYY-MM') as month,
       COALESCE(SUM(total), 0) as billed,
       COALESCE(SUM(paid_amount), 0) as collected
     FROM invoices
     WHERE owner_id = $1 AND billing_month >= $2::DATE AND status != 'CANCELLED'
     GROUP BY TO_CHAR(billing_month, 'YYYY-MM')
     ORDER BY month ASC`,
    [ownerId, sixMonthsStr]
  );

  // Expenses by month
  const expRes = await query(
    `SELECT 
       TO_CHAR(expense_date, 'YYYY-MM') as month,
       COALESCE(SUM(amount), 0) as expenses
     FROM expenses
     WHERE owner_id = $1 AND expense_date >= $2::DATE
     GROUP BY TO_CHAR(expense_date, 'YYYY-MM')
     ORDER BY month ASC`,
    [ownerId, sixMonthsStr]
  );

  // Combine monthly map
  const monthMap = {};
  for (const mStr of recentMonths) {
    monthMap[mStr] = {
      month: mStr,
      billed: 0,
      collected: 0,
      expenses: 0,
    };
  }

  invRes.rows.forEach((r) => {
    if (monthMap[r.month]) {
      monthMap[r.month].billed = Number(r.billed);
      monthMap[r.month].collected = Number(r.collected);
    }
  });

  expRes.rows.forEach((r) => {
    if (monthMap[r.month]) {
      monthMap[r.month].expenses = Number(r.expenses);
    }
  });

  const revenueTrend = Object.values(monthMap);

  // 2. Occupancy by Building
  const bRes = await query(
    `SELECT 
       b.name as building_name,
       COUNT(u.id) as total_units,
       COUNT(CASE WHEN u.status = 'OCCUPIED' THEN 1 END) as occupied_units,
       COUNT(CASE WHEN u.status = 'VACANT' THEN 1 END) as vacant_units
     FROM buildings b
     LEFT JOIN units u ON u.building_id = b.id
     WHERE b.owner_id = $1
     GROUP BY b.id, b.name
     ORDER BY b.name ASC`,
    [ownerId]
  );

  const occupancyByBuilding = bRes.rows.map((b) => {
    const total = parseInt(b.total_units || 0, 10);
    const occ = parseInt(b.occupied_units || 0, 10);
    return {
      building_name: b.building_name,
      total_units: total,
      occupied_units: occ,
      vacant_units: parseInt(b.vacant_units || 0, 10),
      occupancy_rate: total > 0 ? Math.round((occ / total) * 100) : 0,
    };
  });

  // 3. Expense Distribution by Category
  const catRes = await query(
    `SELECT 
       ec.name as category_name,
       COALESCE(SUM(e.amount), 0) as amount
     FROM expense_categories ec
     LEFT JOIN expenses e ON e.category_id = ec.id AND e.owner_id = $1
     WHERE ec.owner_id = $1
     GROUP BY ec.id, ec.name
     HAVING COALESCE(SUM(e.amount), 0) > 0
     ORDER BY amount DESC`,
    [ownerId]
  );

  const expenseBreakdown = catRes.rows.map((c) => ({
    name: c.category_name,
    value: Number(c.amount),
  }));

  return {
    revenue_trend: revenueTrend,
    occupancy_by_building: occupancyByBuilding,
    expense_breakdown: expenseBreakdown,
  };
}

async function getMonthlyCollectionReport(ownerId, { from, to } = {}) {
  let where = `WHERE p.owner_id = $1 AND p.is_void = FALSE`;
  const params = [ownerId];

  if (from) {
    where += ` AND p.paid_on >= $${params.length + 1}::DATE`;
    params.push(from);
  }
  if (to) {
    where += ` AND p.paid_on <= $${params.length + 1}::DATE`;
    params.push(to);
  }

  const sql = `
    SELECT 
      p.receipt_no,
      p.paid_on,
      p.amount,
      p.method,
      p.reference_no,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      u.unit_no,
      b.name as building_name,
      i.invoice_no,
      i.billing_month
    FROM payments p
    JOIN tenants t ON t.id = p.tenant_id
    JOIN invoices i ON i.id = p.invoice_id
    JOIN units u ON u.id = i.unit_id
    JOIN buildings b ON b.id = i.building_id
    ${where}
    ORDER BY p.paid_on DESC, p.id DESC;
  `;
  const res = await query(sql, params);
  return res.rows;
}

async function getDueReport(ownerId) {
  const sql = `
    SELECT 
      i.invoice_no,
      i.billing_month,
      i.due_date,
      i.total,
      i.paid_amount,
      (i.total - i.paid_amount) as due_amount,
      i.status,
      (CURRENT_DATE - i.due_date) as days_overdue,
      t.full_name as tenant_name,
      t.phone as tenant_phone,
      u.unit_no,
      b.name as building_name
    FROM invoices i
    JOIN tenants t ON t.id = i.tenant_id
    JOIN units u ON u.id = i.unit_id
    JOIN buildings b ON b.id = i.building_id
    WHERE i.owner_id = $1 AND i.status IN ('UNPAID', 'PARTIAL')
    ORDER BY days_overdue DESC, i.due_date ASC;
  `;
  const res = await query(sql, [ownerId]);
  return res.rows;
}

async function getProfitLossReport(ownerId, { from, to } = {}) {
  let invWhere = `WHERE owner_id = $1 AND status != 'CANCELLED'`;
  let expWhere = `WHERE owner_id = $1`;
  const params = [ownerId];

  if (from) {
    invWhere += ` AND billing_month >= $${params.length + 1}::DATE`;
    expWhere += ` AND expense_date >= $${params.length + 1}::DATE`;
    params.push(from);
  }
  if (to) {
    invWhere += ` AND billing_month <= $${params.length + 1}::DATE`;
    expWhere += ` AND expense_date <= $${params.length + 1}::DATE`;
    params.push(to);
  }

  const [revRes, expRes] = await Promise.all([
    query(`SELECT COALESCE(SUM(paid_amount), 0) as total_revenue FROM invoices ${invWhere}`, params),
    query(`SELECT COALESCE(SUM(amount), 0) as total_expenses FROM expenses ${expWhere}`, params),
  ]);

  const totalRevenue = Number(revRes.rows[0]?.total_revenue || 0);
  const totalExpenses = Number(expRes.rows[0]?.total_expenses || 0);
  const netIncome = totalRevenue - totalExpenses;

  return {
    total_revenue: totalRevenue,
    total_expenses: totalExpenses,
    net_operating_income: netIncome,
    margin_percent: totalRevenue > 0 ? Math.round((netIncome / totalRevenue) * 100) : 0,
  };
}

module.exports = {
  getDashboardKPIs,
  getDashboardCharts,
  getMonthlyCollectionReport,
  getDueReport,
  getProfitLossReport,
};
