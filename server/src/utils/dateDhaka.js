const DHAKA_TZ = 'Asia/Dhaka';

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const dhakaYmdFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: DHAKA_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Returns today's date in Asia/Dhaka (UTC+6) as 'YYYY-MM-DD'.
 */
function getDhakaTodayStr(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return dhakaYmdFormatter.format(d);
}

/**
 * Formats a date string or Date object to 'YYYY-MM-DD' in Asia/Dhaka.
 * Plain 'YYYY-MM-DD' strings are returned as-is without timezone shifting.
 */
function formatDhakaDate(val) {
  if (!val) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    if (/^\d{4}-\d{2}$/.test(trimmed)) return `${trimmed}-01`;
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) return dhakaYmdFormatter.format(parsed);
    return trimmed;
  }
  if (val instanceof Date && !isNaN(val.getTime())) {
    return dhakaYmdFormatter.format(val);
  }
  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) return dhakaYmdFormatter.format(parsed);
  return String(val);
}

/**
 * Returns the current month bounds in Asia/Dhaka:
 * { year, month, ym: 'YYYY-MM', monthStart: 'YYYY-MM-01', nextMonthStart: 'YYYY-MM-01' }
 */
function getDhakaMonthBounds(date = new Date()) {
  const today = getDhakaTodayStr(date);
  const [yStr, mStr] = today.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const ym = `${yStr}-${mStr}`;
  const monthStart = `${ym}-01`;

  let nextYear = year;
  let nextMonth = month + 1;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }
  const nextMonthStart = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

  return { year, month, ym, monthStart, nextMonthStart };
}

/**
 * Returns the last `count` months ending with the current Asia/Dhaka month.
 */
function getDhakaRecentMonths(count = 6, date = new Date()) {
  const { year, month } = getDhakaMonthBounds(date);
  const months = [];

  for (let i = count - 1; i >= 0; i--) {
    let totalMonths = year * 12 + (month - 1) - i;
    const y = Math.floor(totalMonths / 12);
    const m = (totalMonths % 12) + 1;
    months.push(`${y}-${String(m).padStart(2, '0')}`);
  }

  return {
    months,
    firstMonthStart: `${months[0]}-01`,
  };
}

/**
 * Adds integer calendar days to a date string / Date in Asia/Dhaka and returns 'YYYY-MM-DD'.
 */
function addDaysToDateStr(dateVal, days = 0) {
  const ymd = formatDhakaDate(dateVal);
  const [y, m, d] = ymd.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + Number(days)));
  return utc.toISOString().slice(0, 10);
}

/**
 * Adds integer calendar years (and optional day offset) to a date in Asia/Dhaka and returns 'YYYY-MM-DD'.
 */
function addYearsToDateStr(dateVal, years = 1, dayOffset = 0) {
  const ymd = formatDhakaDate(dateVal);
  const [y, m, d] = ymd.split('-').map(Number);
  const utc = new Date(Date.UTC(y + Number(years), m - 1, d + Number(dayOffset)));
  return utc.toISOString().slice(0, 10);
}

/**
 * Formats a billing month ('YYYY-MM-DD', 'YYYY-MM', ISO string, or JS Date) safely in Asia/Dhaka.
 * style: 'short' => 'Dec 2026', 'iso' => '2026-12'
 * Never produces 'Sun Mar' or 'Mon Jun'.
 */
function formatDhakaBillingMonth(val, style = 'short') {
  if (!val) return 'N/A';
  const ymd = formatDhakaDate(val);
  const match = ymd.match(/^(\d{4})-(\d{2})/);
  if (!match) return String(val);

  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return `${year}-${match[2]}`;

  if (style === 'iso') {
    return `${year}-${match[2]}`;
  }
  return `${SHORT_MONTHS[monthIdx]} ${year}`;
}

module.exports = {
  DHAKA_TZ,
  getDhakaTodayStr,
  formatDhakaDate,
  getDhakaMonthBounds,
  getDhakaRecentMonths,
  addDaysToDateStr,
  addYearsToDateStr,
  formatDhakaBillingMonth,
};
