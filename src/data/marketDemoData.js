const daysAgo = (days, hour = 12) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 30, 0, 0);
  return date.toISOString();
};

export const demoCustomers = [
  {
    customer_code: 'DEMO-1001',
    full_name: 'Asha Sharma',
    mobile: '+91 98765 43210',
    registered_at: daysAgo(86),
    visits: [daysAgo(0), daysAgo(2), daysAgo(8), daysAgo(15), daysAgo(25), daysAgo(39)],
    purchases: [
      { id: 'DEMO-BILL-1001', receipt_number: 'DEMO-BILL-1001', purchased_at: daysAgo(2, 17), subtotal: 1240, discount_amount: 0, final_amount: 1240, items: [{ product_name: 'Organic spinach', quantity: 2, unit_price: 80 }, { product_name: 'Whole milk', quantity: 2, unit_price: 64 }, { product_name: 'Basmati rice', quantity: 4, unit_price: 238 }] },
      { id: 'DEMO-BILL-1004', receipt_number: 'DEMO-BILL-1004', purchased_at: daysAgo(0, 10), subtotal: 460, discount_amount: 0, final_amount: 460, items: [{ product_name: 'Farm eggs', quantity: 2, unit_price: 95 }, { product_name: 'Organic spinach', quantity: 2, unit_price: 80 }, { product_name: 'Whole milk', quantity: 1, unit_price: 110 }] },
      { id: 'DEMO-BILL-1002', receipt_number: 'DEMO-BILL-1002', purchased_at: daysAgo(8, 11), subtotal: 890, discount_amount: 40, final_amount: 850, items: [{ product_name: 'Alphonso mangoes', quantity: 3, unit_price: 180 }, { product_name: 'Greek yogurt', quantity: 2, unit_price: 85 }] },
      { id: 'DEMO-BILL-1003', receipt_number: 'DEMO-BILL-1003', purchased_at: daysAgo(15, 15), subtotal: 560, discount_amount: 0, final_amount: 560, items: [{ product_name: 'Farm eggs', quantity: 2, unit_price: 95 }, { product_name: 'Sourdough bread', quantity: 2, unit_price: 185 }] },
    ],
  },
  {
    customer_code: 'DEMO-1002',
    full_name: 'Rohan Mehta',
    mobile: '+91 99887 76655',
    registered_at: daysAgo(148),
    visits: [daysAgo(11), daysAgo(24), daysAgo(38), daysAgo(54)],
    purchases: [
      { id: 'DEMO-BILL-2001', receipt_number: 'DEMO-BILL-2001', purchased_at: daysAgo(11, 13), subtotal: 1760, discount_amount: 0, final_amount: 1760, items: [{ product_name: 'Cold-pressed olive oil', quantity: 1, unit_price: 780 }, { product_name: 'Almonds', quantity: 2, unit_price: 340 }, { product_name: 'Dark chocolate', quantity: 2, unit_price: 150 }] },
      { id: 'DEMO-BILL-2002', receipt_number: 'DEMO-BILL-2002', purchased_at: daysAgo(24, 18), subtotal: 1120, discount_amount: 0, final_amount: 1120, items: [{ product_name: 'Arabica coffee', quantity: 2, unit_price: 360 }, { product_name: 'Oat milk', quantity: 2, unit_price: 200 }] },
    ],
  },
  {
    customer_code: 'DEMO-1003',
    full_name: 'Priya Iyer',
    mobile: '+91 91234 56780',
    registered_at: daysAgo(220),
    visits: [daysAgo(47), daysAgo(72), daysAgo(105)],
    purchases: [
      { id: 'DEMO-BILL-3001', receipt_number: 'DEMO-BILL-3001', purchased_at: daysAgo(47, 10), subtotal: 690, discount_amount: 0, final_amount: 690, items: [{ product_name: 'Fresh oranges', quantity: 3, unit_price: 90 }, { product_name: 'Honey', quantity: 1, unit_price: 420 }] },
      { id: 'DEMO-BILL-3002', receipt_number: 'DEMO-BILL-3002', purchased_at: daysAgo(72, 16), subtotal: 980, discount_amount: 0, final_amount: 980, items: [{ product_name: 'Green tea', quantity: 2, unit_price: 310 }, { product_name: 'Cashews', quantity: 1, unit_price: 360 }] },
    ],
  },
];

const firstNames = [
  'Anaya', 'Arjun', 'Aarav', 'Diya', 'Ishaan', 'Meera', 'Kabir', 'Saanvi', 'Vivaan', 'Aditi',
  'Reyansh', 'Myra', 'Advait', 'Kiara', 'Dhruv', 'Tara', 'Neil', 'Ira', 'Kian', 'Riya',
  'Samar', 'Navya', 'Ayaan', 'Avni', 'Krish',
];
const lastNames = [
  'Kapoor', 'Reddy', 'Nair', 'Desai', 'Malhotra', 'Rao', 'Chopra', 'Bose', 'Kulkarni', 'Joshi',
  'Patel', 'Menon', 'Saxena', 'Pillai', 'Shah', 'Banerjee', 'Verma', 'Ghosh', 'Shetty', 'Bhat',
  'Mishra', 'Kaur', 'Iyer', 'Srinivasan', 'Naidu',
];
const products = [
  { name: 'Fresh tomatoes', price: 42, category: 'Fresh produce' },
  { name: 'Bananas', price: 58, category: 'Fresh produce' },
  { name: 'Organic spinach', price: 80, category: 'Fresh produce' },
  { name: 'Alphonso mangoes', price: 180, category: 'Fresh produce' },
  { name: 'Fresh oranges', price: 90, category: 'Fresh produce' },
  { name: 'Basmati rice', price: 238, category: 'Pantry' },
  { name: 'Whole wheat flour', price: 64, category: 'Pantry' },
  { name: 'Cold-pressed olive oil', price: 780, category: 'Pantry' },
  { name: 'Farm eggs', price: 95, category: 'Dairy & eggs' },
  { name: 'Whole milk', price: 64, category: 'Dairy & eggs' },
  { name: 'Greek yogurt', price: 85, category: 'Dairy & eggs' },
  { name: 'Cheddar cheese', price: 165, category: 'Dairy & eggs' },
  { name: 'Sourdough bread', price: 185, category: 'Bakery' },
  { name: 'Oat cookies', price: 110, category: 'Bakery' },
  { name: 'Arabica coffee', price: 360, category: 'Drinks' },
  { name: 'Green tea', price: 310, category: 'Drinks' },
  { name: 'Orange juice', price: 125, category: 'Drinks' },
  { name: 'Almonds', price: 340, category: 'Snacks' },
  { name: 'Cashews', price: 360, category: 'Snacks' },
  { name: 'Dark chocolate', price: 150, category: 'Snacks' },
  { name: 'Dishwashing liquid', price: 145, category: 'Home care' },
  { name: 'Laundry detergent', price: 265, category: 'Home care' },
  { name: 'Surface cleaner', price: 120, category: 'Home care' },
  { name: 'Paper towels', price: 95, category: 'Home essentials' },
  { name: 'Kitchen storage set', price: 320, category: 'Home essentials' },
  { name: 'Bath towels', price: 450, category: 'Home essentials' },
  { name: 'Hand wash', price: 99, category: 'Personal care' },
  { name: 'Shampoo', price: 220, category: 'Personal care' },
  { name: 'Toothpaste', price: 85, category: 'Personal care' },
  { name: 'Pet food', price: 285, category: 'Pet supplies' },
];
const makeDemoPurchase = (customerNumber, purchaseNumber, days, seed) => {
  const purchaseDate = daysAgo(days, 10 + (seed % 10));
  const itemCount = 2 + (seed % 3);
  const items = Array.from({ length: itemCount }, (_, itemIndex) => {
    const product = products[(seed * 7 + itemIndex * 11) % products.length];
    return {
      product_name: product.name,
      category: product.category,
      quantity: 1 + ((seed + itemIndex) % 3),
      unit_price: product.price,
    };
  });
  const subtotal = items.reduce((total, item) => total + item.quantity * item.unit_price, 0);
  const discountAmount = seed % 4 === 0 ? Math.round(subtotal * 0.05) : 0;
  const receiptNumber = `DEMO-BILL-${customerNumber}-${String(purchaseNumber).padStart(2, '0')}`;
  return {
    id: receiptNumber,
    receipt_number: receiptNumber,
    purchased_at: purchaseDate,
    subtotal,
    discount_amount: discountAmount,
    final_amount: subtotal - discountAmount,
    items,
  };
};
const makeDemoCustomer = (index) => {
  const customerNumber = index + 1004;
  const lastPurchaseDays = (index * 13) % 121;
  const purchaseCount = 1 + (index % 4);
  const purchases = Array.from({ length: purchaseCount }, (_, purchaseIndex) => (
    makeDemoPurchase(
      customerNumber,
      purchaseIndex + 1,
      lastPurchaseDays + purchaseIndex * (8 + (index % 11)),
      index * 5 + purchaseIndex,
    )
  ));
  const visitCount = 1 + ((index * 7) % 12);

  return {
    customer_code: `DEMO-${customerNumber}`,
    full_name: `${firstNames[index % firstNames.length]} ${lastNames[Math.floor(index / firstNames.length)]}`,
    mobile: `+91 90000 ${String(index + 1).padStart(5, '0')}`,
    registered_at: daysAgo(lastPurchaseDays + 30 + (index % 180), 9),
    visits: Array.from({ length: visitCount }, (_, visitIndex) => (
      daysAgo(lastPurchaseDays + visitIndex * (5 + (index % 13)), 9 + (visitIndex % 10))
    )),
    purchases,
  };
};

demoCustomers.push(...Array.from({ length: 497 }, (_, index) => makeDemoCustomer(index)));
for (const customer of demoCustomers) {
  customer.visits.sort((first, second) => new Date(second) - new Date(first));
  customer.purchases.sort((first, second) => new Date(second.purchased_at) - new Date(first.purchased_at));
}

const localDemoCustomerKey = 'churniq-market-demo-customers';

export function getLocalDemoCustomers() {
  const saved = window.localStorage.getItem(localDemoCustomerKey);
  if (!saved) return [];
  const customers = JSON.parse(saved);
  if (!Array.isArray(customers)) throw new Error('Saved demo customer data is invalid. Clear the ChurnIQ demo data in browser storage and try again.');
  return customers;
}

export function registerDemoCustomer({ fullName, mobile }) {
  const customers = getLocalDemoCustomers();
  const normalizedMobile = mobile.replace(/\D/g, '');
  const existing = [...demoCustomers, ...customers].some((customer) => customer.mobile.replace(/\D/g, '') === normalizedMobile);
  if (existing) throw new Error('This phone number is already used by a demo customer.');
  const customerNumbers = [...demoCustomers, ...customers]
    .map((customer) => Number(customer.customer_code.replace('DEMO-', '')))
    .filter(Number.isFinite);
  const customer = {
    customer_code: `DEMO-${Math.max(1003, ...customerNumbers) + 1}`,
    full_name: fullName,
    mobile,
    registered_at: new Date().toISOString(),
    visits: [],
    purchases: [],
  };
  window.localStorage.setItem(localDemoCustomerKey, JSON.stringify([...customers, customer]));
  return customer;
}

export function getDemoCustomer(customerCode) {
  const query = customerCode.trim().toLowerCase();
  const normalizedPhone = query.replace(/\D/g, '');
  const allCustomers = [...demoCustomers, ...getLocalDemoCustomers()];
  return allCustomers.find((customer) => (
    customer.customer_code.toLowerCase() === query
    || customer.full_name.toLowerCase() === query
    || customer.mobile.replace(/\D/g, '') === normalizedPhone
  )) || null;
}

export const demoModeLabel = 'SAMPLE DATA · Fictional customer records';
