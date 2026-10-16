const STORAGE_KEY = 'churniq.market.admin.records.v1';
const MIGRATION_KEY = `${STORAGE_KEY}.migration.v2`;
const LEGACY_MARKET_DEMO_KEYS = [
  'churniqMarketCustomerId',
  'churniqMarketRegisteredCustomers',
  'churniqMarketRegisteredCustomerMeta',
  'churniqGeneratedMarketCustomerId',
  'churniqNextMarketCustomerNumber',
  'churniq-customer-id',
  'churniq-next-customer-number',
];

export const createEmptyMarketData = () => ({
  customers: [],
  visits: [],
  purchases: [],
  offers: [],
  messages: [],
  settings: {
    marketName: '',
    marketLocation: '',
    marketContact: '',
    categories: [],
    recentlyActiveDays: 7,
    needsAttentionDays: 14,
    inactivityDays: 30,
  },
  audit: [],
});

function migrateLegacyDemoKeys() {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('Browser storage is unavailable. Market records cannot be loaded.');
  }

  try {
    if (localStorage.getItem(MIGRATION_KEY) === '1') return;
    LEGACY_MARKET_DEMO_KEYS.forEach((key) => localStorage.removeItem(key));
    Object.keys(localStorage)
      .filter((key) => key.startsWith('churniqCustomerProfile:'))
      .forEach((key) => localStorage.removeItem(key));
    localStorage.setItem(MIGRATION_KEY, '1');
  } catch (error) {
    throw new Error(`Unable to complete the old demo-data cleanup: ${error.message}`);
  }
}

function normalizeData(value) {
  const empty = createEmptyMarketData();
  if (!value || typeof value !== 'object') return empty;
  return {
    ...empty,
    ...value,
    customers: Array.isArray(value.customers) ? value.customers : [],
    visits: Array.isArray(value.visits) ? value.visits : [],
    purchases: Array.isArray(value.purchases) ? value.purchases : [],
    offers: Array.isArray(value.offers) ? value.offers : [],
    messages: Array.isArray(value.messages) ? value.messages : [],
    audit: Array.isArray(value.audit) ? value.audit : [],
    settings: { ...empty.settings, ...(value.settings || {}) },
  };
}

export function loadMarketData() {
  migrateLegacyDemoKeys();
  try {
    return normalizeData(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch (error) {
    throw new Error(`Unable to read saved market records: ${error.message}`);
  }
}

export function saveMarketData(data) {
  const next = normalizeData(data);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    throw new Error(`Unable to save market records in this browser: ${error.message}`);
  }
  return next;
}

export function createRecordId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
