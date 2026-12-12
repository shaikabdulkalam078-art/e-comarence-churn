const industries = ['SaaS', 'Telecom', 'Banking', 'E-commerce', 'Insurance', 'Subscription'];
const plans = ['Starter', 'Growth', 'Professional', 'Enterprise'];
const statuses = ['Active', 'Active', 'Active', 'At Risk', 'Inactive'];
const segments = ['Champion', 'Loyal', 'Growth', 'At Risk', 'Dormant'];
const firstNames = ['Aarav', 'Priya', 'Rohan', 'Sneha', 'Ishaan', 'Nisha', 'Kabir', 'Ananya', 'Vivaan', 'Meera', 'Aditya', 'Tanvi'];
const lastNames = ['Sharma', 'Patel', 'Reddy', 'Kumar', 'Iyer', 'Nair', 'Gupta', 'Menon', 'Joshi', 'Kapoor', 'Rao', 'Singh'];
const companies = ['NovaWorks', 'CloudPeak', 'BlueArc', 'Vertex Labs', 'Northstar', 'Orbit Systems', 'BrightDesk', 'DataFlow', 'Pulse Retail', 'SecureBank'];
const factorSets = [
  ['Low recent engagement', 'Reduced product usage', 'Support tickets increasing'],
  ['Payment delay', 'Lower login frequency', 'No recent purchase'],
  ['Contract nearing renewal', 'Fewer active users', 'Declining feature adoption'],
  ['Positive engagement', 'Regular purchases', 'Recent support resolution'],
];

function toLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createCustomer(index) {
  const industry = industries[index % industries.length];
  const status = statuses[index % statuses.length];
  const probability = Number((0.12 + ((index * 17) % 78) / 100).toFixed(2));
  const risk = probability >= 0.72 ? 'High' : probability >= 0.42 ? 'Medium' : 'Low';
  const segment = risk === 'High' ? 'At Risk' : probability < 0.25 ? 'Champion' : segments[index % segments.length];
  const monthlyRevenue = 1200 + ((index * 1379) % 14800);
  const engagement = 22 + ((index * 19) % 76);
  const lastActivityDays = 2 + ((index * 13) % 95);
  const joined = new Date(2022 + (index % 4), index % 12, 1 + (index % 27));
  const lastActivity = new Date(Date.now() - lastActivityDays * 86400000);

  return {
    id: `C-${String(index + 1).padStart(4, '0')}`,
    name: `${firstNames[index % firstNames.length]} ${lastNames[(index * 3) % lastNames.length]}`,
    email: `${firstNames[index % firstNames.length].toLowerCase()}.${lastNames[(index * 3) % lastNames.length].toLowerCase()}${index + 1}@example.com`,
    phone: `+91 987${String((index * 7919 + 12000) % 100000).padStart(5, '0')}`,
    industry,
    companyName: companies[(index * 3) % companies.length],
    plan: plans[index % plans.length],
    status,
    joinedAt: toLocalDateString(joined),
    lastActivity: toLocalDateString(lastActivity),
    monthlyRevenue,
    lifetimeValue: monthlyRevenue * (7 + (index % 18)),
    purchases: 2 + (index % 24),
    engagement,
    activity: lastActivityDays <= 14 ? 'High' : lastActivityDays <= 45 ? 'Medium' : 'Low',
    segment,
    churnProbability: probability,
    churnRisk: risk,
    factors: factorSets[risk === 'High' ? 0 : risk === 'Medium' ? 1 : 3],
    location: ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'][index % 6],
  };
}

export const companyCustomers = Array.from({ length: 36 }, (_, index) => createCustomer(index));

export const companyMonthlyTrend = [
  { month: 'Jan', retained: 88, revenue: 121000 },
  { month: 'Feb', retained: 89, revenue: 128000 },
  { month: 'Mar', retained: 87, revenue: 126000 },
  { month: 'Apr', retained: 91, revenue: 134000 },
  { month: 'May', retained: 92, revenue: 139000 },
  { month: 'Jun', retained: 90, revenue: 137000 },
  { month: 'Jul', retained: 93, revenue: 145000 },
  { month: 'Aug', retained: 94, revenue: 151000 },
  { month: 'Sep', retained: 92, revenue: 148000 },
  { month: 'Oct', retained: 95, revenue: 158000 },
  { month: 'Nov', retained: 96, revenue: 164000 },
  { month: 'Dec', retained: 95, revenue: 169000 },
];

export const companyCampaigns = [
  { id: 'CMP-101', name: 'Win-back Enterprise Accounts', channel: 'Email', status: 'Active', audience: 18, converted: 7, revenue: 82000 },
  { id: 'CMP-102', name: 'SaaS Feature Adoption', channel: 'In-app', status: 'Active', audience: 24, converted: 11, revenue: 48000 },
  { id: 'CMP-103', name: 'Renewal Success Calls', channel: 'Phone', status: 'Completed', audience: 12, converted: 9, revenue: 112000 },
];

export const companyOffers = [
  { id: 'OFF-01', name: 'Renewal loyalty credit', discount: '15%', audience: 'High-risk renewals', used: 14, limit: 40, status: 'Active' },
  { id: 'OFF-02', name: 'Quarterly upgrade incentive', discount: '10%', audience: 'Growth segment', used: 31, limit: 75, status: 'Active' },
  { id: 'OFF-03', name: 'Feature onboarding bundle', discount: '20%', audience: 'Low engagement', used: 8, limit: 30, status: 'Draft' },
];

export const companyStaff = [
  { id: 'STAFF-1', name: 'Priya Nair', email: 'priya@demo.churniq', role: 'Administrator', status: 'Active' },
  { id: 'STAFF-2', name: 'Arjun Rao', email: 'arjun@demo.churniq', role: 'Retention Manager', status: 'Active' },
  { id: 'STAFF-3', name: 'Maya Shah', email: 'maya@demo.churniq', role: 'Analyst', status: 'Invited' },
];
