export function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export function formatDate(value) {
  if (!value) return '—';
  const datePart = String(value).match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
  const date = datePart
    ? new Date(`${datePart}T00:00:00`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function getRisk(value) {
  const probability = Number(value || 0);
  if (probability >= 0.72) return 'High';
  if (probability >= 0.42) return 'Medium';
  return 'Low';
}

export function getCompanyMetrics(customers) {
  const totalCustomers = customers.length;
  const activeCustomers = customers.filter((customer) => customer.status === 'Active').length;
  const lostCustomers = customers.filter((customer) => customer.status === 'Inactive').length;
  const atRiskCustomers = customers.filter((customer) => customer.churnRisk === 'High' || customer.churnRisk === 'Medium').length;
  const monthlyRevenue = customers.reduce((sum, customer) => sum + Number(customer.monthlyRevenue || 0), 0);
  const churnRate = totalCustomers ? (lostCustomers / totalCustomers) * 100 : 0;
  const retentionRate = totalCustomers ? ((totalCustomers - lostCustomers) / totalCustomers) * 100 : 0;
  return { totalCustomers, activeCustomers, lostCustomers, atRiskCustomers, monthlyRevenue, churnRate, retentionRate };
}

export function parseCompanyCsv(text) {
  const rows = parseCsvRows(text.replace(/^\uFEFF/, ''));
  if (rows.length < 2) throw new Error('The CSV needs a header row and at least one customer row.');
  const headers = rows[0].map((header) => header.trim().toLowerCase());
  return rows.slice(1).map((row, index) => {
    const record = Object.fromEntries(headers.map((header, column) => [header, (row[column] || '').trim()]));
    if (!record.name || !record.email) throw new Error(`Row ${index + 2} needs a name and email.`);
    const probability = parseProbability(record.churn_probability || record.churnprobability);
    return {
      id: `CSV-${Date.now()}-${index}`,
      name: record.name,
      email: record.email,
      phone: record.phone || '',
      industry: record.industry || 'Other',
      companyName: record.company || record.company_name || '',
      plan: record.plan || 'Starter',
      status: record.status || 'Active',
      joinedAt: record.joined_at || new Date().toISOString().slice(0, 10),
      lastActivity: record.last_activity || new Date().toISOString().slice(0, 10),
      monthlyRevenue: parseNumber(record.monthly_revenue),
      lifetimeValue: parseNumber(record.lifetime_value),
      purchases: parseNumber(record.purchases),
      engagement: parseNumber(record.engagement, 50),
      activity: record.activity || 'Medium',
      segment: record.segment || 'Growth',
      churnProbability: probability,
      churnRisk: getRisk(probability),
      factors: ['Imported customer record', 'Review engagement history', 'Confirm current account status'],
      location: record.location || '',
    };
  });
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (character === '"') {
      if (quoted && next === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      row.push(value);
      value = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && next === '\n') index += 1;
      row.push(value);
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }

  if (quoted) throw new Error('The CSV contains an unfinished quoted value.');
  row.push(value);
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

function parseNumber(value, fallback = 0) {
  if (value === '' || value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseProbability(value) {
  const parsed = parseNumber(value, 0.35);
  return Math.min(0.95, Math.max(0.05, parsed));
}

export function customerCsvRows(customers) {
  return customers.map((customer) => ({
    customer_id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    industry: customer.industry,
    company: customer.companyName,
    plan: customer.plan,
    status: customer.status,
    monthly_revenue: customer.monthlyRevenue,
    churn_probability: customer.churnProbability,
    churn_risk: customer.churnRisk,
  }));
}
