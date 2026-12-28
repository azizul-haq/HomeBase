const ENTITY_PREFIX_MAP = {
  building: { prefix: 'BLD', pad: 3 },
  floor: { prefix: 'FLR', pad: 3 },
  unit: { prefix: 'UNT', pad: 4 },
  tenant: { prefix: 'TEN', pad: 4 },
  agreement: { prefix: 'AGR', pad: 4 },
  meter: { prefix: 'MTR', pad: 4 },
  maintenance: { prefix: 'MNT', pad: 4 },
  complaint: { prefix: 'CMP', pad: 4 },
  notice: { prefix: 'NTC', pad: 4 },
  mechanic: { prefix: 'MEC', pad: 3 },
  expense: { prefix: 'EXP', pad: 4 },
  staff: { prefix: 'STF', pad: 3 },
  license: { prefix: 'LIC', pad: 3 },
  renewal: { prefix: 'RNW', pad: 4 },
  log: { prefix: 'LOG', pad: 4 },
};

function formatEntityId(type, id) {
  if (id === null || id === undefined || id === '') return '—';
  const cfg = ENTITY_PREFIX_MAP[String(type || '').toLowerCase()];
  if (!cfg) return `#${id}`;
  return `${cfg.prefix}-${String(id).padStart(cfg.pad, '0')}`;
}

/**
 * Parses formatted entity IDs like "BLD-006", "bld006", "AGR-34", "TEN 0030".
 * Returns a positive integer ID or null if the search string does not match the prefix.
 */
function parseEntityIdSearch(search, prefix) {
  if (!search || !prefix) return null;
  const trimmed = String(search).trim();
  const safePrefix = String(prefix).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = trimmed.match(new RegExp(`^${safePrefix}[-\\s]?0*(\\d+)$`, 'i'));
  if (!match) return null;
  const num = parseInt(match[1], 10);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

module.exports = {
  ENTITY_PREFIX_MAP,
  formatEntityId,
  parseEntityIdSearch,
};
