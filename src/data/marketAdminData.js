import { demoCustomers } from './marketDemoData.js';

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

function createDemoMarketData() {
  const customers = demoCustomers.map((customer) => ({
    id: `sample-${customer.customer_code.toLowerCase()}`,
    customerCode: customer.customer_code,
    name: customer.full_name,
    phone: customer.mobile,
    email: `${customer.customer_code.toLowerCase()}@example.invalid`,
    location: 'Sample market area',
    preferredLanguage: 'English',
    preferredContactMethod: 'none',
    emailConsent: false,
    smsConsent: false,
    emailOptOut: false,
    smsOptOut: false,
    registeredAt: customer.registered_at.slice(0, 10),
    archived: false,
  }));
  const visits = demoCustomers.flatMap((customer) => customer.visits.map((visitedAt, index) => ({
    id: `sample-visit-${customer.customer_code.toLowerCase()}-${index + 1}`,
    customerId: `sample-${customer.customer_code.toLowerCase()}`,
    date: visitedAt.slice(0, 10),
    time: visitedAt.slice(11, 16),
    recordedBy: 'Sample data',
    note: 'Fictional demo visit',
    status: 'recorded',
  })));
  const purchases = demoCustomers.flatMap((customer) => customer.purchases.map((purchase) => ({
    id: `sample-${purchase.id}`,
    customerId: `sample-${customer.customer_code.toLowerCase()}`,
    date: purchase.purchased_at.slice(0, 10),
    time: purchase.purchased_at.slice(11, 16),
    receiptNumber: purchase.receipt_number,
    items: purchase.items.map((item) => ({
      product: item.product_name,
      category: item.category || 'Market goods',
      quantity: item.quantity,
      unitPrice: item.unit_price,
    })),
    discount: purchase.discount_amount,
    total: purchase.final_amount,
    status: 'recorded',
    note: 'Fictional demo purchase',
  })));

  return {
    ...createEmptyMarketData(),
    customers,
    visits,
    purchases,
    offers: [
      { id: 'sample-offer-welcome', title: 'Market welcome', code: 'WELCOME5', description: 'Enjoy 5% off eligible market essentials.', discount: '5%', active: true },
      { id: 'sample-offer-regular', title: 'Everyday favourites', code: 'MARKET10', description: 'Save on your next eligible everyday basket.', discount: '10%', active: true },
      { id: 'sample-offer-comeback', title: 'A little welcome back', code: 'BACK15', description: 'A sample offer for a future market visit.', discount: '15%', active: true },
    ],
    settings: {
      ...createEmptyMarketData().settings,
      marketName: 'ChurnIQ Market · Demo Outlet',
      marketLocation: 'Sample market area',
      categories: ['Fresh produce', 'Groceries', 'Dairy & bakery', 'Home care', 'Personal care', 'Pet supplies'],
    },
  };
}

export function addDemoCustomerToMarketData(customer) {
  const data = loadMarketData();
  if (data.customers.some((record) => record.customerCode === customer.customer_code)) return;

  const record = {
    id: `sample-${customer.customer_code.toLowerCase()}`,
    customerCode: customer.customer_code,
    name: customer.full_name,
    phone: customer.mobile,
    email: '',
    location: '',
    preferredLanguage: 'English',
    preferredContactMethod: 'none',
    emailConsent: false,
    smsConsent: false,
    emailOptOut: false,
    smsOptOut: false,
    registeredAt: customer.registered_at.slice(0, 10),
    archived: false,
  };
  saveMarketData({
    ...data,
    customers: [...data.customers, record],
    audit: [...data.audit, {
      id: createRecordId('AUD'),
      action: `Demo customer registered (${record.customerCode})`,
      date: new Date().toISOString(),
    }],
  });
}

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
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return saveMarketData(createDemoMarketData());
    return normalizeData(JSON.parse(saved));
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
