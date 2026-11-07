import { supabase } from './supabase.js';

const pageSize = 1000;

function getClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your local environment.');
  }
  return supabase;
}

export async function getRetailMarketForUser(userId) {
  const client = getClient();
  const { data: memberships, error: membershipError } = await client
    .from('retail_market_members')
    .select('market_id')
    .eq('user_id', userId)
    .limit(2);

  if (membershipError) throw membershipError;
  if (!memberships?.length) return null;
  if (memberships.length > 1) {
    throw new Error('This staff account belongs to more than one market. Select a market with an administrator before continuing.');
  }

  const { data: market, error: marketError } = await client
    .from('retail_markets')
    .select('id, name')
    .eq('id', memberships[0].market_id)
    .single();

  if (marketError) throw marketError;
  return market;
}

export async function createRetailCustomer(marketId, { fullName, mobile }) {
  const client = getClient();
  const { data, error } = await client
    .from('retail_customers')
    .insert({
      market_id: marketId,
      full_name: fullName,
      mobile,
    })
    .select('customer_code, full_name, mobile, registered_at')
    .single();

  if (error) throw error;
  return data;
}

export async function getRetailCustomerProfile(marketId, customerCode) {
  const client = getClient();
  const { data: customer, error: customerError } = await client
    .from('retail_customers')
    .select('id, customer_code, full_name, mobile, registered_at')
    .eq('market_id', marketId)
    .eq('customer_code', customerCode.trim())
    .maybeSingle();

  if (customerError) throw customerError;
  if (!customer) {
    const error = new Error('Customer not found.');
    error.code = 'PGRST116';
    throw error;
  }

  const [visitsResult, purchasesResult] = await Promise.all([
    client.from('retail_visits')
      .select('id, visited_at')
      .eq('market_id', marketId)
      .eq('customer_id', customer.id)
      .order('visited_at', { ascending: false }),
    client.from('retail_purchases')
      .select('id, receipt_number, purchased_at, subtotal, discount_amount, final_amount')
      .eq('market_id', marketId)
      .eq('customer_id', customer.id)
      .eq('status', 'recorded')
      .order('purchased_at', { ascending: false }),
  ]);
  if (visitsResult.error) throw visitsResult.error;
  if (purchasesResult.error) throw purchasesResult.error;

  const purchases = purchasesResult.data || [];
  const purchaseIds = purchases.map((purchase) => purchase.id);
  let items = [];
  if (purchaseIds.length) {
    const { data, error } = await client
      .from('retail_purchase_items')
      .select('id, purchase_id, product_name, quantity, unit_price, line_total')
      .eq('market_id', marketId)
      .in('purchase_id', purchaseIds);
    if (error) throw error;
    items = data || [];
  }
  const itemsByPurchase = new Map();
  for (const item of items) {
    const purchaseItems = itemsByPurchase.get(item.purchase_id) || [];
    purchaseItems.push(item);
    itemsByPurchase.set(item.purchase_id, purchaseItems);
  }

  return {
    ...customer,
    visits: visitsResult.data || [],
    purchases: purchases.map((purchase) => ({
      ...purchase,
      items: itemsByPurchase.get(purchase.id) || [],
    })),
  };
}

async function getMarketRows(client, table, columns, marketId, sortColumn) {
  const rows = [];
  let offset = 0;
  while (true) {
    let request = client
      .from(table)
      .select(columns)
      .eq('market_id', marketId)
      .range(offset, offset + pageSize - 1);
    if (sortColumn) request = request.order(sortColumn, { ascending: false });
    const { data, error } = await request;
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < pageSize) break;
    offset += pageSize;
  }
  return rows;
}

export async function getRetailDashboardMetrics(marketId) {
  const client = getClient();
  const now = new Date();
  const [customers, visits, allPurchases, messages, items] = await Promise.all([
    getMarketRows(client, 'retail_customers', 'id, customer_code, full_name, mobile, registered_at', marketId, 'registered_at'),
    getMarketRows(client, 'retail_visits', 'id, customer_id, visited_at', marketId, 'visited_at'),
    getMarketRows(client, 'retail_purchases', 'id, customer_id, receipt_number, purchased_at, final_amount, status', marketId, 'purchased_at'),
    getMarketRows(client, 'retail_messages', 'id, customer_id, offer_id, status, created_at', marketId, 'created_at'),
    getMarketRows(client, 'retail_purchase_items', 'purchase_id, product_name, quantity', marketId),
  ]);
  const purchases = allPurchases.filter((purchase) => purchase.status === 'recorded');
  const customerById = new Map(customers.map((customer) => [customer.id, customer]));
  const todayKey = now.toISOString().slice(0, 10);
  const lastWeek = new Date(now);
  lastWeek.setDate(lastWeek.getDate() - 6);
  const trendDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(lastWeek);
    date.setDate(lastWeek.getDate() + index);
    return date.toISOString().slice(0, 10);
  });
  const salesByDay = new Map(trendDays.map((date) => [date, 0]));
  const visitsByDay = new Map(trendDays.map((date) => [date, 0]));
  const customerVisits = new Map();
  for (const visit of visits) {
    customerVisits.set(visit.customer_id, (customerVisits.get(visit.customer_id) || 0) + 1);
    const day = visit.visited_at.slice(0, 10);
    if (visitsByDay.has(day)) visitsByDay.set(day, visitsByDay.get(day) + 1);
  }
  for (const purchase of purchases) {
    const day = purchase.purchased_at.slice(0, 10);
    if (salesByDay.has(day)) salesByDay.set(day, salesByDay.get(day) + Number(purchase.final_amount || 0));
  }

  const latestVisitByCustomer = new Map();
  for (const visit of visits) {
    const previous = latestVisitByCustomer.get(visit.customer_id);
    if (!previous || visit.visited_at > previous) latestVisitByCustomer.set(visit.customer_id, visit.visited_at);
  }
  const inactiveCustomers = customers.filter((customer) => {
    const latestVisit = latestVisitByCustomer.get(customer.id);
    const lastActivity = latestVisit || customer.registered_at;
    return (now.getTime() - new Date(lastActivity).getTime()) / 86400000 > 30;
  });
  const recentVisits = visits.slice(0, 8).map((visit) => ({
    id: `visit-${visit.id}`,
    customerId: visit.customer_id,
    occurredAt: visit.visited_at,
    kind: 'visit',
  }));
  const recentPurchases = purchases.slice(0, 8).map((purchase) => ({
    id: `purchase-${purchase.id}`,
    customerId: purchase.customer_id,
    occurredAt: purchase.purchased_at,
    kind: 'purchase',
    amount: Number(purchase.final_amount || 0),
    receiptNumber: purchase.receipt_number,
  }));
  const activity = [...recentVisits, ...recentPurchases]
    .sort((first, second) => new Date(second.occurredAt) - new Date(first.occurredAt))
    .slice(0, 8);
  const productTotals = new Map();
  const purchaseById = new Map(purchases.map((purchase) => [purchase.id, purchase]));
  for (const item of items) {
    if (!purchaseById.has(item.purchase_id)) continue;
    productTotals.set(item.product_name, (productTotals.get(item.product_name) || 0) + Number(item.quantity || 0));
  }
  const pendingMessages = messages.filter((message) => message.status === 'pending_approval' && message.offer_id);
  const approvedMessages = messages.filter((message) => message.status === 'approved' && message.offer_id);
  const dateFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
  const totalSales = purchases.reduce((sum, purchase) => sum + Number(purchase.final_amount || 0), 0);
  return {
    totalCustomers: customers.length,
    todayVisits: visits.filter((visit) => visit.visited_at.slice(0, 10) === todayKey).length,
    todaySales: purchases.filter((purchase) => purchase.purchased_at.slice(0, 10) === todayKey)
      .reduce((sum, purchase) => sum + Number(purchase.final_amount || 0), 0),
    totalSales,
    repeatCustomers: [...customerVisits.values()].filter((count) => count > 1).length,
    inactiveCustomers: inactiveCustomers.length,
    pendingOffers: pendingMessages.length,
    approvedOffers: approvedMessages.length,
    salesTrend: trendDays.map((date) => ({ date, label: dateFormatter.format(new Date(`${date}T12:00:00`)), amount: salesByDay.get(date) })),
    visitsTrend: trendDays.map((date) => ({ date, label: dateFormatter.format(new Date(`${date}T12:00:00`)), visits: visitsByDay.get(date) })),
    topProducts: [...productTotals].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, quantity]) => ({ name, quantity })),
    recentCustomers: customers.slice(0, 5),
    inactiveCustomerList: inactiveCustomers.slice(0, 5),
    pendingOfferList: pendingMessages.slice(0, 5).map((message) => ({ ...message, customer: customerById.get(message.customer_id) || null })),
    recentActivity: activity.map((item) => ({
      ...item,
      customer: customerById.get(item.customerId) || null,
    })),
  };
}
