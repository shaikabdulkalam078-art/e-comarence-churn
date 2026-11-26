import { demoCustomers } from './marketDemoData.js';

const CUSTOMER_KEY = 'churniq.portfolio.demo-customers.v1';
const OFFER_KEY = 'churniq.portfolio.demo-offers.v1';
const ID_KEY = 'churniq.portfolio.demo-next-id.v1';

function readList(key, label) {
  const saved = window.localStorage.getItem(key);
  if (!saved) return [];
  const value = JSON.parse(saved);
  if (!Array.isArray(value)) throw new Error(`Saved ${label} data is not a list. Clear this demo's browser storage and try again.`);
  return value;
}

export function getLocalCustomers() {
  return readList(CUSTOMER_KEY, 'customer');
}

export function getLocalOffers() {
  return readList(OFFER_KEY, 'offer');
}

export function getAllCustomers() {
  return [...demoCustomers, ...getLocalCustomers()];
}

export function registerLocalCustomer({ name, phone }) {
  const normalizedPhone = phone.replace(/\D/g, '');
  if (getAllCustomers().some((customer) => customer.mobile.replace(/\D/g, '') === normalizedPhone)) {
    throw new Error('That phone number is already registered in this demo.');
  }

  const storedNext = Number(window.localStorage.getItem(ID_KEY)) || 1001;
  const usedIds = new Set(getAllCustomers().map((customer) => customer.customer_code));
  let next = storedNext;
  while (usedIds.has(`MKT-${next}`)) next += 1;
  const customer = {
    customer_code: `MKT-${next}`,
    full_name: name.trim(),
    mobile: phone.trim(),
    registered_at: new Date().toISOString(),
    visits: [],
    purchases: [],
    is_local_demo: true,
  };
  window.localStorage.setItem(CUSTOMER_KEY, JSON.stringify([...getLocalCustomers(), customer]));
  window.localStorage.setItem(ID_KEY, String(next + 1));
  return customer;
}

export function saveLocalOffers(offers) {
  window.localStorage.setItem(OFFER_KEY, JSON.stringify(offers));
}

export function getCustomerByCode(code) {
  return getAllCustomers().find((customer) => customer.customer_code.toLowerCase() === code.trim().toLowerCase()) || null;
}
