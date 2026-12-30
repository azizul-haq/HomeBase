const { parseEntityIdSearch } = require('./entityId');

/**
 * Standard Query Helper for Server-side Search, Filter, Sort & Pagination
 *
 * @param {Object} options
 * @param {string} options.baseSelect - "SELECT u.*, b.name as building_name"
 * @param {string} options.fromClause - "FROM units u JOIN buildings b ON b.id = u.building_id"
 * @param {Array<string>} [options.whereClauses] - Pre-existing WHERE conditions (e.g. ["u.owner_id = $1"])
 * @param {Array<any>} [options.initialParams] - Initial query parameters (e.g. [ownerId])
 * @param {Object} options.queryParams - Request query parameters (req.query)
 * @param {Array<string>} [options.searchColumns] - Columns for ILIKE search (e.g. ["u.unit_no", "b.name"])
 * @param {Object} [options.filterMappings] - Key to column mappings { status: "u.status", building_id: "u.building_id" }
 * @param {Array<string>} options.sortWhitelist - Allowed sortBy column keys
 * @param {string} options.defaultSort - Default sort column (e.g. "u.created_at")
 * @param {string} options.defaultOrder - Default sort direction ("asc" | "desc")
 * @returns {{ sql: string, countSql: string, params: Array<any>, page: number, limit: number }}
 */
function buildPaginatedQuery({
  baseSelect,
  fromClause,
  whereClauses = [],
  initialParams = [],
  queryParams = {},
  searchColumns = [],
  idSearch = [],
  filterMappings = {},
  sortWhitelist = [],
  sortMap = {},
  defaultSort = 'id',
  defaultOrder = 'desc',
  countColumn = null,
}) {
  const params = [...initialParams];
  const conditions = [...whereClauses];
  let paramIndex = params.length + 1;

  // 1. Search term ILIKE across searchColumns + formatted Entity ID matching
  const search = queryParams.search ? String(queryParams.search).trim() : '';
  if (search && (searchColumns.length > 0 || idSearch)) {
    const searchConditions = [];
    if (searchColumns.length > 0) {
      for (const col of searchColumns) {
        searchConditions.push(`CAST(${col} AS TEXT) ILIKE $${paramIndex}`);
      }
      params.push(`%${search}%`);
      paramIndex++;
    }

    const idRules = Array.isArray(idSearch) ? idSearch : idSearch ? [idSearch] : [];
    for (const rule of idRules) {
      if (!rule || !rule.column || !rule.prefix) continue;
      const parsedId = parseEntityIdSearch(search, rule.prefix);
      if (parsedId !== null) {
        searchConditions.push(`${rule.column} = $${paramIndex}`);
        params.push(parsedId);
        paramIndex++;
      }
    }

    if (searchConditions.length > 0) {
      conditions.push(`(${searchConditions.join(' OR ')})`);
    }
  }

  // 2. Dynamic Filters (ignore special configuration keys)
  const SPECIAL_FILTER_KEYS = ['dateColumn', 'rentColumn', 'from', 'to', 'min_rent', 'max_rent', 'page', 'limit', 'sortBy', 'order', 'search'];
  for (const [filterKey, column] of Object.entries(filterMappings)) {
    if (SPECIAL_FILTER_KEYS.includes(filterKey)) continue;
    const val = queryParams[filterKey];
    if (val !== undefined && val !== null && val !== '' && val !== 'ALL') {
      if (Array.isArray(val)) {
        conditions.push(`${column} = ANY($${paramIndex})`);
        params.push(val);
      } else {
        conditions.push(`${column} = $${paramIndex}`);
        params.push(val);
      }
      paramIndex++;
    }
  }

  // 3. Date Range Filters (from, to) if specified
  if (queryParams.from && filterMappings.dateColumn) {
    conditions.push(`${filterMappings.dateColumn} >= $${paramIndex}`);
    params.push(queryParams.from);
    paramIndex++;
  }
  if (queryParams.to && filterMappings.dateColumn) {
    conditions.push(`${filterMappings.dateColumn} <= $${paramIndex}`);
    params.push(queryParams.to);
    paramIndex++;
  }

  // 4. Numeric Range Filters (min_rent, max_rent) if configured
  if (queryParams.min_rent !== undefined && queryParams.min_rent !== '' && filterMappings.rentColumn) {
    conditions.push(`${filterMappings.rentColumn} >= $${paramIndex}`);
    params.push(Number(queryParams.min_rent));
    paramIndex++;
  }
  if (queryParams.max_rent !== undefined && queryParams.max_rent !== '' && filterMappings.rentColumn) {
    conditions.push(`${filterMappings.rentColumn} <= $${paramIndex}`);
    params.push(Number(queryParams.max_rent));
    paramIndex++;
  }

  const whereString = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Count query for total records (supports DISTINCT to avoid Cartesian inflation)
  const countTarget = countColumn ? `COUNT(DISTINCT ${countColumn})` : 'COUNT(*)';
  const countSql = `SELECT ${countTarget} as total ${fromClause} ${whereString};`;

  // 5. Sorting (strictly whitelisted & table-qualified to prevent SQL injection and PG 42702 ambiguity)
  const COMMON_QUALIFIED_COLS = new Set([
    'id', 'created_at', 'updated_at', 'status', 'name', 'priority', 'cost',
    'amount', 'total', 'due_date', 'billing_month', 'expense_date', 'paid_on',
    'unit_no', 'base_rent', 'vacant_since', 'full_name', 'start_date', 'end_date',
    'monthly_rent', 'action', 'entity', 'total_floors', 'issue_date', 'paid_amount',
  ]);
  let sortBy = queryParams.sortBy && sortWhitelist.includes(queryParams.sortBy)
    ? queryParams.sortBy
    : defaultSort;
  if (sortMap && sortMap[sortBy]) {
    sortBy = sortMap[sortBy];
  } else if (!sortBy.includes('.') && defaultSort.includes('.') && COMMON_QUALIFIED_COLS.has(sortBy)) {
    const defaultAlias = defaultSort.split('.')[0];
    sortBy = `${defaultAlias}.${sortBy}`;
  }

  const order = queryParams.order && ['asc', 'desc'].includes(queryParams.order.toLowerCase())
    ? queryParams.order.toUpperCase()
    : defaultOrder.toUpperCase();

  // 6. Pagination
  let page = parseInt(queryParams.page, 10);
  if (isNaN(page) || page < 1) page = 1;

  let limit = parseInt(queryParams.limit, 10);
  if (isNaN(limit) || limit < 1) limit = 10;
  if (limit > 100) limit = 100;

  const offset = (page - 1) * limit;

  // Add limit & offset to query
  const limitIndex = paramIndex++;
  const offsetIndex = paramIndex++;
  params.push(limit, offset);

  const sql = `
    ${baseSelect}
    ${fromClause}
    ${whereString}
    ORDER BY ${sortBy} ${order}
    LIMIT $${limitIndex} OFFSET $${offsetIndex};
  `;

  return {
    sql,
    countSql,
    params,
    countParams: params.slice(0, params.length - 2), // without limit and offset
    page,
    limit,
  };
}

/**
 * Builds standard pagination response metadata
 */
function buildPaginationMeta(total, page, limit) {
  const totalRecords = parseInt(total, 10) || 0;
  const totalPages = Math.ceil(totalRecords / limit) || 1;
  return {
    page,
    limit,
    total: totalRecords,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

module.exports = {
  buildPaginatedQuery,
  buildPaginationMeta,
};
