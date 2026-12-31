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

function getMonthBoundsFromYm(ym) {
  const [yStr, mStr] = ym.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const monthStart = `${yStr}-${mStr}-01`;
  let nextYear = year;
  let nextMonth = month + 1;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }
  const nextMonthStart = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

  let prevYear = year;
  let prevMonth = month - 1;
  if (prevMonth < 1) {
    prevMonth = 12;
    prevYear -= 1;
  }
  const prevYm = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
  const prevMonthStart = `${prevYm}-01`;

  return { year, month, ym, monthStart, nextMonthStart, prevYm, prevMonthStart };
}

function getRecentMonthsEndingAt(ym, count = 6) {
  const [yStr, mStr] = ym.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const months = [];
  for (let i = count - 1; i >= 0; i--) {
    const totalMonths = year * 12 + (month - 1) - i;
    const y = Math.floor(totalMonths / 12);
    const m = (totalMonths % 12) + 1;
    months.push(`${y}-${String(m).padStart(2, '0')}`);
  }
  return {
    months,
    firstMonthStart: `${months[0]}-01`,
  };
}

async function getDashboardOverview(ownerId, { month = null, buildingId = null } = {}) {
  const currentBounds = getDhakaMonthBounds();
  const selectedYm = month || currentBounds.ym;
  const bounds = getMonthBoundsFromYm(selectedYm);
  const { months: trendMonths, firstMonthStart } = getRecentMonthsEndingAt(selectedYm, 6);
  const { months: availableMonths } = getDhakaRecentMonths(12);

  const bFilterParams = buildingId ? [ownerId, buildingId] : [ownerId];

  // Batch 1 (3 queries): Portfolio/Units, Financials+Expenses+Dues, Attention counts
  const [unitsRes, finRes, attentionRes] = await Promise.all([
    query(
      `SELECT
         COUNT(DISTINCT b.id)::int AS total_buildings,
         COUNT(u.id)::int AS total_units,
         COUNT(CASE WHEN u.status = 'OCCUPIED' THEN 1 END)::int AS occupied_units,
         COUNT(CASE WHEN u.status = 'VACANT' THEN 1 END)::int AS vacant_units,
         COUNT(CASE WHEN u.status = 'MAINTENANCE' THEN 1 END)::int AS maintenance_units,
         COALESCE(SUM(CASE WHEN u.status = 'VACANT' THEN u.base_rent ELSE 0 END), 0) AS monthly_vacant_loss
       FROM buildings b
       LEFT JOIN units u ON u.building_id = b.id
       WHERE b.owner_id = $1 ${buildingId ? 'AND b.id = $2' : ''}`,
      bFilterParams
    ),
    query(
      `SELECT
         COALESCE(SUM(CASE WHEN billing_month = $2::DATE AND status != 'CANCELLED' THEN total ELSE 0 END), 0) AS month_billed,
         COALESCE(SUM(CASE WHEN billing_month = $2::DATE AND status != 'CANCELLED' THEN paid_amount ELSE 0 END), 0) AS month_collected,
         COALESCE(SUM(CASE WHEN billing_month = $3::DATE AND status != 'CANCELLED' THEN paid_amount ELSE 0 END), 0) AS prev_month_collected,
         COALESCE(SUM(CASE WHEN status IN ('UNPAID', 'PARTIAL') THEN (total - paid_amount) ELSE 0 END), 0) AS total_outstanding_dues,
         COUNT(CASE WHEN status IN ('UNPAID', 'PARTIAL') THEN 1 END)::int AS unpaid_invoices_count,
         COALESCE(SUM(CASE WHEN status IN ('UNPAID', 'PARTIAL') AND (CURRENT_DATE - due_date) < 0 THEN (total - paid_amount) ELSE 0 END), 0) AS bucket_not_due,
         COALESCE(SUM(CASE WHEN status IN ('UNPAID', 'PARTIAL') AND (CURRENT_DATE - due_date) BETWEEN 0 AND 30 THEN (total - paid_amount) ELSE 0 END), 0) AS bucket_1_30,
         COALESCE(SUM(CASE WHEN status IN ('UNPAID', 'PARTIAL') AND (CURRENT_DATE - due_date) BETWEEN 31 AND 60 THEN (total - paid_amount) ELSE 0 END), 0) AS bucket_31_60,
         COALESCE(SUM(CASE WHEN status IN ('UNPAID', 'PARTIAL') AND (CURRENT_DATE - due_date) BETWEEN 61 AND 90 THEN (total - paid_amount) ELSE 0 END), 0) AS bucket_61_90,
         COALESCE(SUM(CASE WHEN status IN ('UNPAID', 'PARTIAL') AND (CURRENT_DATE - due_date) > 90 THEN (total - paid_amount) ELSE 0 END), 0) AS bucket_90_plus
       FROM invoices
       WHERE owner_id = $1 ${buildingId ? 'AND building_id = $4' : ''}`,
      buildingId
        ? [ownerId, bounds.monthStart, bounds.prevMonthStart, buildingId]
        : [ownerId, bounds.monthStart, bounds.prevMonthStart]
    ),
    query(
      `SELECT
         (SELECT COALESCE(SUM(amount), 0)
            FROM expenses
            WHERE owner_id = $1 AND expense_date >= $2::DATE AND expense_date < $3::DATE
            ${buildingId ? 'AND building_id = $4' : ''}) AS month_expenses,
         (SELECT COUNT(*)::int
            FROM maintenance_requests
            WHERE owner_id = $1 AND status NOT IN ('RESOLVED', 'COMPLETED', 'CANCELLED', 'CLOSED')
            ${buildingId ? 'AND building_id = $4' : ''}) AS open_repairs,
         (SELECT COUNT(*)::int
            FROM maintenance_requests
            WHERE owner_id = $1 AND status NOT IN ('RESOLVED', 'COMPLETED', 'CANCELLED', 'CLOSED')
              AND priority IN ('EMERGENCY', 'URGENT')
            ${buildingId ? 'AND building_id = $4' : ''}) AS urgent_repairs,
         (SELECT COUNT(*)::int
            FROM agreements a
            JOIN units u ON u.id = a.unit_id
            WHERE a.owner_id = $1 AND a.status = 'ACTIVE'
              AND a.end_date >= CURRENT_DATE AND a.end_date <= CURRENT_DATE + 60
            ${buildingId ? 'AND u.building_id = $4' : ''}) AS expiring_agreements,
         (SELECT COUNT(DISTINCT t.id)::int
            FROM tenants t
            LEFT JOIN agreements a ON a.tenant_id = t.id AND a.status = 'ACTIVE'
            LEFT JOIN units u ON u.id = a.unit_id
            WHERE t.owner_id = $1 AND t.status = 'ACTIVE'
            ${buildingId ? 'AND u.building_id = $4' : ''}) AS active_tenants,
         (SELECT COUNT(DISTINCT t.id)::int
            FROM tenants t
            LEFT JOIN agreements a ON a.tenant_id = t.id AND a.status = 'ACTIVE'
            LEFT JOIN units u ON u.id = a.unit_id
            WHERE t.owner_id = $1 AND (t.status = 'PENDING' OR COALESCE(t.nid_verified, FALSE) = FALSE)
              AND t.status NOT IN ('REJECTED', 'FORMER')
            ${buildingId ? 'AND u.building_id = $4' : ''}) AS pending_nid`,
      buildingId
        ? [ownerId, bounds.monthStart, bounds.nextMonthStart, buildingId]
        : [ownerId, bounds.monthStart, bounds.nextMonthStart]
    ),
  ]);

  // Batch 2 (3 queries): 6-month trend, Top 5 unpaid invoices, Buildings + Recent tenants
  const [trendRes, topUnpaidRes, buildingsRes] = await Promise.all([
    query(
      `SELECT
         TO_CHAR(billing_month, 'YYYY-MM') AS month,
         COALESCE(SUM(total), 0) AS billed,
         COALESCE(SUM(paid_amount), 0) AS collected
       FROM invoices
       WHERE owner_id = $1
         AND billing_month >= $2::DATE
         AND billing_month < $3::DATE
         AND status != 'CANCELLED'
         ${buildingId ? 'AND building_id = $4' : ''}
       GROUP BY TO_CHAR(billing_month, 'YYYY-MM')
       ORDER BY month ASC`,
      buildingId
        ? [ownerId, firstMonthStart, bounds.nextMonthStart, buildingId]
        : [ownerId, firstMonthStart, bounds.nextMonthStart]
    ),
    query(
      `SELECT
         i.id,
         i.invoice_no,
         i.billing_month,
         i.due_date,
         i.total,
         i.paid_amount,
         (i.total - i.paid_amount) AS due_amount,
         i.status,
         GREATEST(0, (CURRENT_DATE - i.due_date))::int AS days_overdue,
         t.id AS tenant_id,
         t.full_name AS tenant_name,
         t.phone AS tenant_phone,
         u.unit_no,
         b.name AS building_name
       FROM invoices i
       JOIN tenants t ON t.id = i.tenant_id
       JOIN units u ON u.id = i.unit_id
       JOIN buildings b ON b.id = i.building_id
       WHERE i.owner_id = $1
         AND i.status IN ('UNPAID', 'PARTIAL')
         AND (i.total - i.paid_amount) > 0
         ${buildingId ? 'AND i.building_id = $2' : ''}
       ORDER BY (i.total - i.paid_amount) DESC, i.due_date ASC
       LIMIT 5`,
      bFilterParams
    ),
    query(
      `SELECT
         b.id,
         b.name,
         b.district,
         b.upazila,
         COUNT(u.id)::int AS total_units,
         COUNT(CASE WHEN u.status = 'OCCUPIED' THEN 1 END)::int AS occupied_units,
         COALESCE(SUM(CASE WHEN u.status = 'OCCUPIED' THEN u.base_rent ELSE 0 END), 0) AS monthly_rent_roll
       FROM buildings b
       LEFT JOIN units u ON u.building_id = b.id
       WHERE b.owner_id = $1 ${buildingId ? 'AND b.id = $2' : ''}
       GROUP BY b.id, b.name, b.district, b.upazila
       ORDER BY b.name ASC
       LIMIT 6`,
      bFilterParams
    ),
  ]);

  // Batch 3 (1 query): Recent 5 tenants
  const recentTenantsRes = await query(
    `SELECT DISTINCT ON (t.created_at, t.id)
       t.id,
       t.full_name,
       t.phone,
       t.status,
       t.nid_verified,
       t.created_at,
       u.unit_no
     FROM tenants t
     LEFT JOIN agreements a ON a.tenant_id = t.id AND a.status = 'ACTIVE'
     LEFT JOIN units u ON u.id = a.unit_id
     WHERE t.owner_id = $1 ${buildingId ? 'AND u.building_id = $2' : ''}
     ORDER BY t.created_at DESC, t.id DESC
     LIMIT 5`,
    bFilterParams
  );

  const uRow = unitsRes.rows[0] || {};
  const fRow = finRes.rows[0] || {};
  const aRow = attentionRes.rows[0] || {};

  const totalUnits = Number(uRow.total_units || 0);
  const occupiedUnits = Number(uRow.occupied_units || 0);
  const vacantUnits = Number(uRow.vacant_units || 0);
  const maintenanceUnits = Number(uRow.maintenance_units || 0);
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  const monthBilled = Number(fRow.month_billed || 0);
  const monthCollected = Number(fRow.month_collected || 0);
  const prevMonthCollected = Number(fRow.prev_month_collected || 0);
  const collectionRate = monthBilled > 0 ? Math.round((monthCollected / monthBilled) * 100) : 0;
  const monthExpenses = Number(aRow.month_expenses || 0);
  const netOperatingIncome = monthCollected - monthExpenses;

  const trendMap = {};
  for (const mStr of trendMonths) {
    trendMap[mStr] = { month: mStr, billed: 0, collected: 0, unpaid: 0 };
  }
  trendRes.rows.forEach((r) => {
    if (trendMap[r.month]) {
      const billed = Number(r.billed || 0);
      const collected = Number(r.collected || 0);
      trendMap[r.month] = {
        month: r.month,
        billed,
        collected,
        unpaid: Math.max(0, billed - collected),
      };
    }
  });

  const b0 = Number(fRow.bucket_not_due || 0);
  const b1 = Number(fRow.bucket_1_30 || 0);
  const b2 = Number(fRow.bucket_31_60 || 0);
  const b3 = Number(fRow.bucket_61_90 || 0);
  const b4 = Number(fRow.bucket_90_plus || 0);

  return {
    selected_month: selectedYm,
    prev_month: bounds.prevYm,
    available_months: [...availableMonths].reverse(),
    portfolio: {
      total_buildings: Number(uRow.total_buildings || 0),
      total_units: totalUnits,
      occupied_units: occupiedUnits,
      vacant_units: vacantUnits,
      maintenance_units: maintenanceUnits,
      occupancy_rate: occupancyRate,
      active_tenants: Number(aRow.active_tenants || 0),
      monthly_vacant_loss: Number(uRow.monthly_vacant_loss || 0),
    },
    financials: {
      month_billed: monthBilled,
      month_collected: monthCollected,
      collection_rate: collectionRate,
      prev_month_collected: prevMonthCollected,
      total_outstanding_dues: Number(fRow.total_outstanding_dues || 0),
      unpaid_invoices_count: Number(fRow.unpaid_invoices_count || 0),
      month_expenses: monthExpenses,
      net_operating_income: netOperatingIncome,
    },
    revenue_trend: Object.values(trendMap),
    aging: {
      bucket_not_due: b0,
      bucket_1_30: b1,
      bucket_31_60: b2,
      bucket_61_90: b3,
      bucket_90_plus: b4,
      total: b0 + b1 + b2 + b3 + b4,
    },
    attention: {
      unpaid_invoices: Number(fRow.unpaid_invoices_count || 0),
      open_repairs: Number(aRow.open_repairs || 0),
      urgent_repairs: Number(aRow.urgent_repairs || 0),
      expiring_agreements: Number(aRow.expiring_agreements || 0),
      pending_nid: Number(aRow.pending_nid || 0),
    },
    top_unpaid: topUnpaidRes.rows.map((r) => ({
      id: r.id,
      invoice_no: r.invoice_no,
      billing_month: r.billing_month,
      due_date: r.due_date,
      total: Number(r.total || 0),
      paid_amount: Number(r.paid_amount || 0),
      due_amount: Number(r.due_amount || 0),
      status: r.status,
      days_overdue: Number(r.days_overdue || 0),
      tenant_id: r.tenant_id,
      tenant_name: r.tenant_name,
      tenant_phone: r.tenant_phone,
      unit_no: r.unit_no,
      building_name: r.building_name,
    })),
    buildings: buildingsRes.rows.map((b) => ({
      id: b.id,
      name: b.name,
      district: b.district,
      upazila: b.upazila,
      total_units: Number(b.total_units || 0),
      occupied_units: Number(b.occupied_units || 0),
      monthly_rent_roll: Number(b.monthly_rent_roll || 0),
    })),
    recent_tenants: recentTenantsRes.rows,
  };
}

module.exports = {
  getDashboardOverview,
  getDashboardKPIs,
  getDashboardCharts,
  getMonthlyCollectionReport,
  getDueReport,
  getProfitLossReport,
};
