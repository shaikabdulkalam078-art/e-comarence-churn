import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marketCustomers } from '../src/data/marketCustomers.js';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = resolve(projectRoot, 'supabase', 'seed-data');

function toCsv(rows, columns) {
  const escapeCell = (value) => {
    if (value === null || value === undefined) return '';
    const text = String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };

  return [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => escapeCell(row[column])).join(',')),
  ].join('\n') + '\n';
}

const customers = marketCustomers.map((customer) => ({
  customer_id: customer.customerId,
  name: customer.name,
  email: customer.email,
  phone: customer.phone,
  location: customer.location,
  age: customer.age,
  signup_date: customer.signupDate,
  total_visits: customer.totalVisits,
  total_orders: customer.totalOrders,
  total_spending: customer.totalSpending,
  average_order_value: customer.averageOrderValue,
  last_visit_date: customer.lastVisitDate,
  days_since_last_purchase: customer.daysSinceLastPurchase,
  purchase_frequency: customer.purchaseFrequency,
  customer_activity: customer.customerActivity,
  preferred_category: customer.preferredCategory,
  churn_probability: customer.churnProbability,
  churn_risk: customer.churnRisk,
}));

const purchases = marketCustomers.flatMap((customer) =>
  customer.recentPurchases.map((purchase) => ({
    customer_id: customer.customerId,
    purchased_at: purchase.date,
    product: purchase.product,
    category: purchase.category,
    amount: purchase.amount,
  })),
);

const offers = marketCustomers.flatMap((customer) =>
  customer.recommendedOffers.map((offer, index) => ({
    customer_id: customer.customerId,
    position: index + 1,
    title: offer.title,
    description: offer.description,
    discount: offer.discount,
  })),
);

await mkdir(outputDirectory, { recursive: true });
await Promise.all([
  writeFile(resolve(outputDirectory, 'market_customers.csv'), toCsv(customers, [
    'customer_id', 'name', 'email', 'phone', 'location', 'age', 'signup_date',
    'total_visits', 'total_orders', 'total_spending', 'average_order_value',
    'last_visit_date', 'days_since_last_purchase', 'purchase_frequency',
    'customer_activity', 'preferred_category', 'churn_probability', 'churn_risk',
  ]), 'utf8'),
  writeFile(resolve(outputDirectory, 'market_purchases.csv'), toCsv(purchases, [
    'customer_id', 'purchased_at', 'product', 'category', 'amount',
  ]), 'utf8'),
  writeFile(resolve(outputDirectory, 'market_recommended_offers.csv'), toCsv(offers, [
    'customer_id', 'position', 'title', 'description', 'discount',
  ]), 'utf8'),
]);

console.log(`Created ${customers.length} market customers, ${purchases.length} purchases, and ${offers.length} offers in supabase/seed-data/.`);
