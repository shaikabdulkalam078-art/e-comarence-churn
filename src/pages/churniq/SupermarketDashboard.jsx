import { useMemo } from 'react';
import { Activity, ArrowRight, BadgePercent, CalendarDays, CircleDollarSign, Clock3, Leaf, ShoppingBag, UsersRound } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link, useOutletContext } from 'react-router-dom';
import { assessChurnRisk } from '../../utils/churniqRisk.js';

const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);
const riskColors = { High: '#e68b75', Medium: '#d8b567', Low: '#66c4a0' };
const shortDate = (date) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(date);

function getDashboardData(customers, offers) {
  const allPurchases = customers.flatMap((customer) => customer.purchases.map((purchase) => ({ ...purchase, customer })));
  const allVisits = customers.flatMap((customer) => customer.visits.map((visitedAt) => ({ visitedAt, customer })));
  const assessments = customers.map((customer) => ({ customer, risk: assessChurnRisk(customer) }));
  const todayKey = new Date().toISOString().slice(0, 10);
  const riskDistribution = ['High', 'Medium', 'Low'].map((level) => ({
    name: level,
    value: assessments.filter(({ risk }) => risk.level === level).length,
    color: riskColors[level],
  }));
  const dates = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - 13 + index);
    return date;
  });
  const salesTrend = dates.map((date) => {
    const key = date.toISOString().slice(0, 10);
    return { label: shortDate(date), sales: allPurchases.filter((purchase) => purchase.purchased_at.slice(0, 10) === key).reduce((sum, purchase) => sum + Number(purchase.final_amount || 0), 0) };
  });
  const visitTrend = dates.map((date) => {
    const key = date.toISOString().slice(0, 10);
    return { label: shortDate(date), visits: allVisits.filter((visit) => visit.visitedAt.slice(0, 10) === key).length };
  });
  const products = new Map();
  for (const purchase of allPurchases) for (const item of purchase.items || []) {
    const category = item.category || 'Other';
    products.set(category, (products.get(category) || 0) + Number(item.quantity || 0));
  }
  const riskSorted = [...assessments].sort((a, b) => b.risk.score - a.risk.score);
  return {
    allPurchases,
    riskDistribution,
    salesTrend,
    visitTrend,
    topCategories: [...products].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, units]) => ({ name, units })),
    recentCustomers: [...customers].sort((a, b) => new Date(b.registered_at) - new Date(a.registered_at)).slice(0, 5),
    recentPurchases: [...allPurchases].sort((a, b) => new Date(b.purchased_at) - new Date(a.purchased_at)).slice(0, 5),
    highRisk: riskSorted.filter(({ risk }) => risk.level === 'High').slice(0, 5),
    recommended: riskSorted.slice(0, 4),
    totals: {
      customers: customers.length,
      visits: allVisits.filter((visit) => visit.visitedAt.slice(0, 10) === todayKey).length,
      sales: allPurchases.reduce((sum, purchase) => sum + Number(purchase.final_amount || 0), 0),
      repeat: customers.filter((customer) => customer.purchases.length > 1).length,
      high: riskDistribution[0].value,
      medium: riskDistribution[1].value,
      low: riskDistribution[2].value,
      pending: offers.filter((offer) => offer.status === 'Pending review').length,
    },
  };
}

function ChartPanel({ title, caption, children, className = '' }) {
  return <section className={`cq-chart-panel ${className}`}><div className="cq-panel-heading"><div><span className="cq-eyebrow">{caption}</span><h2>{title}</h2></div><span className="cq-chart-spark"><Activity size={15} /></span></div>{children}</section>;
}

function RiskTable({ customers }) {
  return <section className="cq-data-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow">FOLLOW-UP QUEUE</span><h2>High-risk customers</h2></div><Link to="/supermarket/churn">View assessments <ArrowRight size={14} /></Link></div>{customers.length ? <div className="cq-table-wrap"><table className="cq-table"><thead><tr><th>Customer</th><th>Days since purchase</th><th>Risk</th><th>Score</th></tr></thead><tbody>{customers.map(({ customer, risk }) => <tr key={customer.customer_code}><td><Link className="cq-risk-customer-link" to={`/supermarket/churn?customer=${encodeURIComponent(customer.customer_code)}`}><strong>{customer.full_name}</strong><small>{customer.customer_code}</small></Link></td><td>{risk.daysSinceLastPurchase ?? 'No bills'}</td><td><span className="cq-table-risk high">High</span></td><td>{risk.score}/100</td></tr>)}</tbody></table></div> : <div className="cq-empty-state small"><Leaf size={17} />No high-risk demo profiles in this snapshot.</div>}</section>;
}

export default function SupermarketDashboard() {
  const { customers, offers } = useOutletContext();
  const data = useMemo(() => getDashboardData(customers, offers), [customers, offers]);
  const metrics = [
    { label: 'Total customers', value: data.totals.customers.toLocaleString(), icon: UsersRound, note: 'Sample + local demo profiles', tone: 'emerald' },
    { label: "Today's visits", value: data.totals.visits, icon: CalendarDays, note: 'From sample activity', tone: 'gold' },
    { label: 'Total sales', value: money(data.totals.sales), icon: CircleDollarSign, note: 'Sample purchase records', tone: 'blue' },
    { label: 'Repeat customers', value: data.totals.repeat.toLocaleString(), icon: ShoppingBag, note: 'More than one sample bill', tone: 'emerald' },
    { label: 'High churn risk', value: data.totals.high.toLocaleString(), icon: Activity, note: 'Heuristic demo estimate', tone: 'coral' },
    { label: 'Medium churn risk', value: data.totals.medium.toLocaleString(), icon: Clock3, note: 'Heuristic demo estimate', tone: 'gold' },
    { label: 'Low churn risk', value: data.totals.low.toLocaleString(), icon: Leaf, note: 'Heuristic demo estimate', tone: 'emerald' },
    { label: 'Pending offers', value: data.totals.pending.toLocaleString(), icon: BadgePercent, note: 'Local drafts awaiting review', tone: 'blue' },
  ];

  return <div className="cq-content cq-dashboard-page">
    <div className="cq-page-heading dashboard-heading"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> SUPERMARKET INTELLIGENCE · DEMO</div><h1>Your store, in perspective.</h1><p>A clear snapshot of sample customer activity, spending, and simple churn signals.</p></div><Link to="/supermarket/customers/new" className="cq-primary-button">Add customer <ArrowRight size={15} /></Link></div>
    <div className="cq-demo-banner"><span><Activity size={16} /></span><div><strong>DEMO ANALYTICS · FICTIONAL DATA</strong><small>These charts include the built-in sample dataset and locally registered demo profiles only. No live Supabase data is mixed in.</small></div></div>
    <section className="cq-metric-grid">{metrics.map(({ label, value, icon: Icon, note, tone }) => <article className="cq-metric-card" key={label}><span className={`cq-metric-icon ${tone}`}><Icon size={17} /></span><span className="cq-metric-label">{label}</span><strong>{value}</strong><small>{note}</small></article>)}</section>
    <section className="cq-chart-grid">
      <ChartPanel title="Sales overview" caption="LAST 14 DAYS · INR"><div className="cq-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.salesTrend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}><defs><linearGradient id="cqSalesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#69c8a4" stopOpacity={0.28} /><stop offset="95%" stopColor="#69c8a4" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="rgba(210,225,222,.08)" vertical={false} /><XAxis dataKey="label" tick={{ fill: '#839394', fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#839394', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(value) => `₹${value}`} /><Tooltip contentStyle={{ background: '#101a1f', border: '1px solid #2a3d3c', borderRadius: 9, color: '#edf2ed' }} formatter={(value) => [money(value), 'Sales']} /><Area type="monotone" dataKey="sales" stroke="#69c8a4" strokeWidth={2} fill="url(#cqSalesFill)" /></AreaChart></ResponsiveContainer></div></ChartPanel>
      <ChartPanel title="Customer visit trends" caption="LAST 14 DAYS · VISITS"><div className="cq-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.visitTrend} margin={{ top: 8, right: 12, left: -15, bottom: 0 }}><defs><linearGradient id="cqVisitFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d8b567" stopOpacity={0.25} /><stop offset="95%" stopColor="#d8b567" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="rgba(210,225,222,.08)" vertical={false} /><XAxis dataKey="label" tick={{ fill: '#839394', fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#839394', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: '#101a1f', border: '1px solid #2a3d3c', borderRadius: 9, color: '#edf2ed' }} /><Area type="monotone" dataKey="visits" stroke="#d8b567" strokeWidth={2} fill="url(#cqVisitFill)" /></AreaChart></ResponsiveContainer></div></ChartPanel>
      <ChartPanel title="Churn risk distribution" caption="RULE-BASED · DEMO"><div className="cq-risk-chart-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.riskDistribution} dataKey="value" nameKey="name" innerRadius={66} outerRadius={91} paddingAngle={5} stroke="none">{data.riskDistribution.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={{ background: '#101a1f', border: '1px solid #2a3d3c', borderRadius: 9, color: '#edf2ed' }} /></PieChart></ResponsiveContainer><div className="cq-risk-chart-center"><strong>{customers.length}</strong><small>CUSTOMERS</small></div></div><div className="cq-risk-legend">{data.riskDistribution.map((item) => <span key={item.name}><i style={{ background: item.color }} />{item.name}<strong>{item.value}</strong></span>)}</div></ChartPanel>
      <ChartPanel title="Purchase behaviour" caption="UNITS SOLD BY CATEGORY"><div className="cq-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.topCategories} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}><CartesianGrid stroke="rgba(210,225,222,.08)" vertical={false} /><XAxis dataKey="name" tick={{ fill: '#839394', fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#839394', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: '#101a1f', border: '1px solid #2a3d3c', borderRadius: 9, color: '#edf2ed' }} /><Bar dataKey="units" name="Units" fill="#77b9b1" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></ChartPanel>
    </section>
    <section className="cq-dashboard-tables">
      <section className="cq-data-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow">CUSTOMER DIRECTORY</span><h2>Recent customers</h2></div><Link to="/supermarket/customers/search">Browse <ArrowRight size={14} /></Link></div><div className="cq-compact-list">{data.recentCustomers.map((customer) => <Link key={customer.customer_code} to={`/supermarket/customers/search?id=${encodeURIComponent(customer.customer_code)}`}><span className="cq-list-avatar">{customer.full_name.slice(0, 1)}</span><span><strong>{customer.full_name}</strong><small>{customer.customer_code}</small></span><ArrowRight size={14} /></Link>)}</div></section>
      <section className="cq-data-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow">BILLING ACTIVITY</span><h2>Recent purchases</h2></div><span className="cq-count-chip">{data.allPurchases.length} sample bills</span></div><div className="cq-compact-list">{data.recentPurchases.map(({ customer, ...purchase }) => <Link key={purchase.id} to={`/supermarket/customers/search?id=${encodeURIComponent(customer.customer_code)}`}><span className="cq-list-avatar gold"><ShoppingBag size={14} /></span><span><strong>{purchase.receipt_number}</strong><small>{customer.full_name} · {new Date(purchase.purchased_at).toLocaleDateString('en-IN')}</small></span><b>{money(purchase.final_amount)}</b></Link>)}</div></section>
      <RiskTable customers={data.highRisk} />
      <section className="cq-data-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow">NEXT BEST STEP</span><h2>Recommended offers</h2></div><Link to="/supermarket/offers">Manage <ArrowRight size={14} /></Link></div><div className="cq-compact-list">{data.recommended.map(({ customer, risk }) => <Link key={customer.customer_code} to={`/supermarket/offers?customer=${encodeURIComponent(customer.customer_code)}`}><span className="cq-list-avatar green"><BadgePercent size={14} /></span><span><strong>{risk.level === 'High' ? 'COMEBACK15' : risk.level === 'Medium' ? 'RETURN5' : 'LOYAL10'}</strong><small>{customer.full_name} · {risk.level.toLowerCase()} risk</small></span><ArrowRight size={14} /></Link>)}</div></section>
    </section>
    <p className="cq-dashboard-footnote">All risk levels and offer recommendations shown above are transparent demo heuristics, not trained ML outputs or live customer records.</p>
  </div>;
}
