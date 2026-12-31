const reportsRepo = require('./reports.repository');

function convertToCSV(rows, fallbackHeaders = []) {
  if (!rows || rows.length === 0) {
    if (fallbackHeaders && fallbackHeaders.length > 0) {
      return fallbackHeaders.join(',');
    }
    return 'No data available';
  }
  const headers = Object.keys(rows[0]);
  const csvLines = [headers.join(',')];

  for (const row of rows) {
    const values = headers.map((header) => {
      let val = row[header];
      if (val === null || val === undefined) val = '';
      if (typeof val === 'string') {
        // L2: Neutralize CSV formula injection (=, +, -, @, tab, CR)
        if (/^[=+\-@\t\r]/.test(val)) {
          val = `'${val}`;
        }
        if (val.includes(',') || val.includes('"') || val.includes('\n') || val.includes('\r')) {
          val = `"${val.replace(/"/g, '""')}"`;
        }
      }
      return val;
    });
    csvLines.push(values.join(','));
  }

  return csvLines.join('\n');
}

async function getOverview(ownerId, queryParams = {}) {
  const rawMonth = typeof queryParams.month === 'string' ? queryParams.month.trim() : '';
  const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : null;
  const parsedBuildingId =
    queryParams.building_id && queryParams.building_id !== 'ALL'
      ? parseInt(queryParams.building_id, 10)
      : null;
  const buildingId = Number.isInteger(parsedBuildingId) && parsedBuildingId > 0 ? parsedBuildingId : null;
  return reportsRepo.getDashboardOverview(ownerId, { month, buildingId });
}

async function getSummary(ownerId) {
  return reportsRepo.getDashboardKPIs(ownerId);
}

async function getCharts(ownerId) {
  return reportsRepo.getDashboardCharts(ownerId);
}

async function getMonthlyCollection(ownerId, queryParams) {
  const rows = await reportsRepo.getMonthlyCollectionReport(ownerId, queryParams);
  if (queryParams.format === 'csv') {
    const fallback = ['receipt_no', 'paid_on', 'amount', 'method', 'reference_no', 'tenant_name', 'tenant_phone', 'unit_no', 'building_name', 'invoice_no', 'billing_month'];
    return {
      isCsv: true,
      filename: `monthly-collection-${new Date().toISOString().slice(0, 10)}.csv`,
      data: convertToCSV(rows, fallback),
    };
  }
  return { isCsv: false, data: rows };
}

async function getDueReport(ownerId, queryParams = {}) {
  const rows = await reportsRepo.getDueReport(ownerId);
  if (queryParams.format === 'csv') {
    const fallback = ['invoice_no', 'billing_month', 'due_date', 'total', 'paid_amount', 'due_amount', 'status', 'days_overdue', 'tenant_name', 'tenant_phone', 'unit_no', 'building_name'];
    return {
      isCsv: true,
      filename: `due-report-${new Date().toISOString().slice(0, 10)}.csv`,
      data: convertToCSV(rows, fallback),
    };
  }
  return { isCsv: false, data: rows };
}

async function getProfitLoss(ownerId, queryParams) {
  return reportsRepo.getProfitLossReport(ownerId, queryParams);
}

module.exports = {
  getOverview,
  getSummary,
  getCharts,
  getMonthlyCollection,
  getDueReport,
  getProfitLoss,
  convertToCSV,
};
