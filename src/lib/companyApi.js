import { supabase } from './supabase.js';

const customerColumns = [
  'id', 'company_id', 'name', 'email', 'phone', 'industry', 'company_name',
  'plan', 'status', 'joined_at', 'last_activity_at', 'monthly_revenue',
  'lifetime_value', 'purchase_count', 'engagement', 'activity', 'segment',
  'location', 'created_at', 'updated_at',
].join(', ');

function getClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

function mapCustomer(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email || '',
    phone: row.phone || '',
    industry: row.industry || 'Other',
    companyName: row.company_name || '',
    plan: row.plan || 'Starter',
    status: row.status || 'Active',
    joinedAt: row.joined_at,
    lastActivity: row.last_activity_at,
    monthlyRevenue: Number(row.monthly_revenue || 0),
    lifetimeValue: Number(row.lifetime_value || 0),
    purchases: Number(row.purchase_count || 0),
    engagement: Number(row.engagement || 0),
    activity: row.activity || 'Medium',
    segment: row.segment || 'Growth',
    location: row.location || '',
    churnProbability: 0,
    churnRisk: 'Low',
    factors: [],
  };
}

function mapCustomerToDb(customer) {
  return {
    name: customer.name,
    email: customer.email || null,
    phone: customer.phone || null,
    industry: customer.industry || 'Other',
    company_name: customer.companyName || null,
    plan: customer.plan || 'Starter',
    status: customer.status || 'Active',
    joined_at: customer.joinedAt,
    last_activity_at: customer.lastActivity || null,
    monthly_revenue: Number(customer.monthlyRevenue || 0),
    lifetime_value: Number(customer.lifetimeValue || 0),
    purchase_count: Number(customer.purchases || 0),
    engagement: Number(customer.engagement || 0),
    activity: customer.activity || 'Medium',
    segment: customer.segment || 'Growth',
    location: customer.location || null,
  };
}

function mapPrediction(row) {
  return {
    id: row.id,
    customerId: row.customer_id,
    churnProbability: Number(row.probability || 0),
    churnRisk: row.risk_level,
    modelVersion: row.model_version,
    generatedAt: row.generated_at,
    factors: (row.company_prediction_factors || []).map((factor) => ({
      name: factor.factor_name,
      impact: Number(factor.impact || 0),
      explanation: factor.explanation || '',
    })),
  };
}

function mapCampaign(row) {
  return {
    id: row.id,
    name: row.name,
    channel: row.channel,
    status: row.status,
    audience: row.audience?.label || 'General audience',
    audienceCount: Number(row.audience?.count || 0),
    converted: Number(row.audience?.converted || 0),
    revenue: Number(row.audience?.revenue || 0),
    startsAt: row.starts_at,
    endsAt: row.ends_at,
  };
}

function mapOffer(row) {
  return {
    id: row.id,
    name: row.name,
    discount: row.discount_percent != null
      ? `${Number(row.discount_percent)}%`
      : `₹${Number(row.discount_amount || 0).toLocaleString('en-IN')}`,
    audience: row.audience?.label || 'General audience',
    customerId: row.audience?.customer_id || '',
    used: Number(row.used_count || 0),
    limit: Number(row.usage_limit || 0),
    status: row.status === 'active' ? 'Active' : row.status === 'paused' ? 'Paused' : row.status === 'expired' ? 'Expired' : 'Draft',
  };
}

function mapSnapshot(row) {
  return {
    id: row.id,
    reportType: row.report_type,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    metrics: row.metrics || {},
    monthlyRows: row.monthly_rows || [],
    createdAt: row.generated_at,
  };
}

export async function getCompanyContextForUser(userId) {
  const client = getClient();
  const { data, error } = await client
    .from('company_memberships')
    .select('company_id,role,status,display_name,email,companies(id,name,slug,status)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map((membership) => ({
    companyId: membership.company_id,
    role: membership.role,
    status: membership.status,
    name: membership.companies?.name || 'Company workspace',
    slug: membership.companies?.slug || '',
    companyStatus: membership.companies?.status || 'active',
  }));
}

export async function getCompanyPredictions(companyId) {
  const client = getClient();
  const { data, error } = await client
    .from('company_churn_predictions')
    .select('id,customer_id,probability,risk_level,model_version,generated_at,company_prediction_factors(factor_name,impact,explanation)')
    .eq('company_id', companyId)
    .order('generated_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapPrediction);
}

export async function getCompanyCustomers(companyId, filters = {}) {
  const client = getClient();
  let request = client
    .from('company_customers')
    .select(customerColumns)
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  const search = String(filters.search || '').trim();
  if (search) {
    const safeSearch = search.replace(/[,%()]/g, ' ');
    request = request.or(`name.ilike.%${safeSearch}%,email.ilike.%${safeSearch}%,company_name.ilike.%${safeSearch}%`);
  }
  if (filters.industry && filters.industry !== 'All') {
    request = request.eq('industry', filters.industry);
  }

  const [customersResult, predictions] = await Promise.all([
    request,
    getCompanyPredictions(companyId),
  ]);
  if (customersResult.error) throw customersResult.error;

  const latestByCustomer = new Map();
  for (const prediction of predictions) {
    if (!latestByCustomer.has(prediction.customerId)) {
      latestByCustomer.set(prediction.customerId, prediction);
    }
  }

  let customers = (customersResult.data || []).map((row) => {
    const customer = mapCustomer(row);
    const prediction = latestByCustomer.get(row.id);
    if (prediction) {
      customer.churnProbability = prediction.churnProbability;
      customer.churnRisk = prediction.churnRisk;
      customer.factors = prediction.factors;
    }
    return customer;
  });

  if (filters.risk && filters.risk !== 'All') {
    customers = customers.filter((customer) => customer.churnRisk === filters.risk);
  }
  return customers;
}

export async function getCompanyCustomerProfile(companyId, customerId) {
  const client = getClient();
  const [customerResult, activityResult, purchasesResult] = await Promise.all([
    client.from('company_customers').select(customerColumns).eq('company_id', companyId).eq('id', customerId).maybeSingle(),
    client.from('company_customer_activity').select('id,event_type,event_at,details').eq('company_id', companyId).eq('customer_id', customerId).order('event_at', { ascending: false }),
    client.from('company_purchases').select('id,amount,purchased_at,status,details').eq('company_id', companyId).eq('customer_id', customerId).order('purchased_at', { ascending: false }),
  ]);
  if (customerResult.error) throw customerResult.error;
  if (activityResult.error) throw activityResult.error;
  if (purchasesResult.error) throw purchasesResult.error;
  if (!customerResult.data) return null;

  const predictions = await getCompanyPredictions(companyId);
  const prediction = predictions.find((item) => item.customerId === customerId);
  const customer = mapCustomer(customerResult.data);
  if (prediction) {
    customer.churnProbability = prediction.churnProbability;
    customer.churnRisk = prediction.churnRisk;
    customer.factors = prediction.factors;
  }
  return {
    ...customer,
    activityEvents: activityResult.data || [],
    purchases: purchasesResult.data || [],
  };
}

export async function createCompanyCustomer(companyId, customer) {
  const client = getClient();
  const { data, error } = await client
    .from('company_customers')
    .insert({ company_id: companyId, ...mapCustomerToDb(customer) })
    .select(customerColumns)
    .single();
  if (error) throw error;
  return mapCustomer(data);
}

export async function createCompanyCustomersBulk(companyId, customers) {
  const client = getClient();
  const rows = customers.map((customer) => ({ company_id: companyId, ...mapCustomerToDb(customer) }));
  const { data, error } = await client
    .from('company_customers')
    .insert(rows)
    .select(customerColumns);
  if (error) throw error;
  return (data || []).map(mapCustomer);
}

export async function updateCompanyCustomer(companyId, customerId, patch) {
  const client = getClient();
  const { data, error } = await client
    .from('company_customers')
    .update(mapCustomerToDb(patch))
    .eq('company_id', companyId)
    .eq('id', customerId)
    .select(customerColumns)
    .single();
  if (error) throw error;
  return mapCustomer(data);
}

export async function deleteCompanyCustomer(companyId, customerId) {
  const client = getClient();
  const { error } = await client
    .from('company_customers')
    .delete()
    .eq('company_id', companyId)
    .eq('id', customerId);
  if (error) throw error;
}

export async function getCompanyDashboardData(companyId) {
  const client = getClient();
  const [customersResult, purchasesResult, predictions] = await Promise.all([
    client.from('company_customers').select(customerColumns).eq('company_id', companyId),
    client.from('company_purchases').select('amount,status').eq('company_id', companyId).eq('status', 'completed'),
    getCompanyPredictions(companyId),
  ]);
  if (customersResult.error) throw customersResult.error;
  if (purchasesResult.error) throw purchasesResult.error;

  const customers = (customersResult.data || []).map(mapCustomer);
  const totalCustomers = customers.length;
  const activeCustomers = customers.filter((customer) => customer.status === 'Active').length;
  const lostCustomers = customers.filter((customer) => customer.status === 'Inactive').length;
  const latestPredictionByCustomer = new Map();
  for (const prediction of predictions) {
    if (!latestPredictionByCustomer.has(prediction.customerId)) {
      latestPredictionByCustomer.set(prediction.customerId, prediction);
    }
  }
  const atRiskCustomers = [...latestPredictionByCustomer.values()].filter((prediction) =>
    prediction.churnRisk === 'High' || prediction.churnRisk === 'Medium'
  ).length;
  const monthlyRevenue = customers.reduce((sum, customer) => sum + customer.monthlyRevenue, 0);
  const purchaseRevenue = (purchasesResult.data || []).reduce((sum, purchase) => sum + Number(purchase.amount || 0), 0);
  return {
    totalCustomers,
    activeCustomers,
    lostCustomers,
    atRiskCustomers,
    monthlyRevenue,
    purchaseRevenue,
    churnRate: totalCustomers ? (lostCustomers / totalCustomers) * 100 : 0,
    retentionRate: totalCustomers ? ((totalCustomers - lostCustomers) / totalCustomers) * 100 : 0,
  };
}

export async function getCompanyCampaigns(companyId) {
  const client = getClient();
  const { data, error } = await client
    .from('company_retention_campaigns')
    .select('id,name,channel,status,audience,starts_at,ends_at')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapCampaign);
}

export async function updateCompanyCampaign(companyId, campaignId, patch) {
  const client = getClient();
  const { data, error } = await client
    .from('company_retention_campaigns')
    .update({ status: patch.status })
    .eq('company_id', companyId)
    .eq('id', campaignId)
    .select('id,name,channel,status,audience,starts_at,ends_at')
    .single();
  if (error) throw error;
  return mapCampaign(data);
}

export async function getCompanyOffers(companyId) {
  const client = getClient();
  const { data, error } = await client
    .from('company_offers')
    .select('id,name,discount_percent,discount_amount,audience,usage_limit,used_count,status')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(mapOffer);
}

export async function createCompanyOffer(companyId, offer) {
  const client = getClient();
  const discount = String(offer.discount || '');
  const discountPercent = discount.endsWith('%') ? Number(discount.slice(0, -1)) : null;
  const discountAmount = discount.startsWith('₹') ? Number(discount.slice(1).replaceAll(',', '')) : null;
  const { data, error } = await client
    .from('company_offers')
    .insert({
      company_id: companyId,
      name: offer.name,
      discount_percent: discountPercent,
      discount_amount: discountAmount,
      audience: { label: offer.audience || 'General audience', customer_id: offer.customerId || null },
      usage_limit: Number(offer.limit || 0),
      used_count: 0,
      status: 'draft',
    })
    .select('id,name,discount_percent,discount_amount,audience,usage_limit,used_count,status')
    .single();
  if (error) throw error;
  return mapOffer(data);
}

export async function updateCompanyOffer(companyId, offerId, patch) {
  const client = getClient();
  const status = patch.status === 'Active' ? 'active' : patch.status === 'Paused' ? 'paused' : patch.status?.toLowerCase();
  const { data, error } = await client
    .from('company_offers')
    .update({ status })
    .eq('company_id', companyId)
    .eq('id', offerId)
    .select('id,name,discount_percent,discount_amount,audience,usage_limit,used_count,status')
    .single();
  if (error) throw error;
  return mapOffer(data);
}

export async function getCompanyReportSnapshots(companyId) {
  const client = getClient();
  const { data, error } = await client
    .from('company_report_snapshots')
    .select('id,report_type,period_start,period_end,metrics,monthly_rows,generated_at')
    .eq('company_id', companyId)
    .order('generated_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data || []).map(mapSnapshot);
}

export async function saveCompanyReportSnapshot(companyId, snapshot) {
  const client = getClient();
  const { data, error } = await client
    .from('company_report_snapshots')
    .insert({
      company_id: companyId,
      report_type: snapshot.reportType || 'combined',
      period_start: snapshot.periodStart || null,
      period_end: snapshot.periodEnd || null,
      metrics: snapshot.metrics || {},
      monthly_rows: snapshot.monthlyRows || [],
    })
    .select('id,report_type,period_start,period_end,metrics,monthly_rows,generated_at')
    .single();
  if (error) throw error;
  return mapSnapshot(data);
}

export async function getCompanyStaff(companyId) {
  const client = getClient();
  const { data, error } = await client
    .from('company_memberships')
    .select('user_id,role,status,display_name,email,created_at')
    .eq('company_id', companyId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((staff) => ({
    id: staff.user_id,
    name: staff.display_name || staff.email || 'Staff account',
    email: staff.email || '',
    role: staff.role === 'retention_manager' ? 'Retention Manager' : staff.role === 'analyst' ? 'Analyst' : 'Administrator',
    status: staff.status === 'active' ? 'Active' : staff.status === 'invited' ? 'Invited' : 'Disabled',
  }));
}

export async function createCompanyStaff(companyId, staff) {
  const client = getClient();
  const role = staff.role === 'Retention Manager'
    ? 'retention_manager'
    : staff.role === 'Analyst'
      ? 'analyst'
      : 'admin';
  const { data, error } = await client.functions.invoke('company-create-staff', {
    body: {
      company_id: companyId,
      email: staff.email,
      display_name: staff.name,
      role,
    },
  });
  if (error) throw error;
  return data;
}
