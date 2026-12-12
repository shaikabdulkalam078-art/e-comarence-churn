import { useEffect, useMemo, useState } from 'react';
import { Activity, BadgePercent, CalendarDays, CircleDollarSign, RefreshCw, ShoppingBasket, UsersRound } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { demoCustomers, getLocalDemoCustomers } from '../../data/marketDemoData.js';
import { getRetailDashboardMetrics } from '../../lib/retailMarket.js';

const emptyMetrics = {
  totalCustomers: 0, todayVisits: 0, todaySales: 0, totalSales: 0, repeatCustomers: 0,
  inactiveCustomers: 0, pendingOffers: 0, approvedOffers: 0, salesTrend: [], visitsTrend: [],
  topProducts: [], recentCustomers: [], inactiveCustomerList: [], pendingOfferList: [], recentActivity: [],
};
const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);

function getDemoMetrics() {
  const customers = [...demoCustomers, ...getLocalDemoCustomers()];
  const purchases = customers.flatMap((customer) => customer.purchases.map((purchase) => ({ ...purchase, customer })));
  const visits = customers.flatMap((customer) => customer.visits.map((visitedAt) => ({ visitedAt, customer })));
  const dates = Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 29 + index);
    return date.toISOString().slice(0, 10);
  });
  const salesTrend = dates.map((date) => ({ date, label: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00`)), amount: purchases.filter((purchase) => purchase.purchased_at.slice(0, 10) === date).reduce((sum, purchase) => sum + purchase.final_amount, 0) }));
  const visitsTrend = dates.map((date) => ({ date, label: salesTrend.find((item) => item.date === date).label, visits: visits.filter((visit) => visit.visitedAt.slice(0, 10) === date).length }));
  const products = new Map();
  for (const purchase of purchases) for (const item of purchase.items) products.set(item.product_name, (products.get(item.product_name) || 0) + item.quantity);
  const customerByCode = new Map(customers.map((customer) => [customer.customer_code, customer]));
  const recentActivity = [
    ...purchases.map((purchase) => ({ id: purchase.id, customer: purchase.customer, occurredAt: purchase.purchased_at, kind: 'purchase', amount: purchase.final_amount })),
    ...visits.map((visit, index) => ({ id: `demo-visit-${index}`, customer: visit.customer, occurredAt: visit.visitedAt, kind: 'visit' })),
  ].sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt)).slice(0, 6);
  const today = new Date().toISOString().slice(0, 10);
  return {
    ...emptyMetrics,
    totalCustomers: customers.length,
    todayVisits: visits.filter((visit) => visit.visitedAt.slice(0, 10) === today).length,
    todaySales: purchases.filter((purchase) => purchase.purchased_at.slice(0, 10) === today).reduce((sum, purchase) => sum + purchase.final_amount, 0),
    totalSales: purchases.reduce((sum, purchase) => sum + purchase.final_amount, 0),
    repeatCustomers: customers.filter((customer) => customer.visits.length > 1).length,
    inactiveCustomers: customers.filter((customer) => (Date.now() - new Date(customer.purchases[0]?.purchased_at || customer.registered_at).getTime()) / 86400000 > 30).length,
    pendingOffers: 1,
    approvedOffers: 1,
    salesTrend,
    visitsTrend,
    topProducts: [...products].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, quantity]) => ({ name, quantity })),
    recentCustomers: [...customers].sort((a, b) => b.registered_at.localeCompare(a.registered_at)).slice(0, 5),
    inactiveCustomerList: customers.filter((customer) => (Date.now() - new Date(customer.purchases[0]?.purchased_at || customer.registered_at).getTime()) / 86400000 > 30),
    pendingOfferList: [{ id: 'demo-offer-1', customer: customerByCode.get('DEMO-1003'), status: 'pending_approval' }],
    recentActivity,
  };
}

function ChartPanel({ title, data, dataKey, color, days, currency = false }) {
  return <section className="ci-dash-panel"><div className="ci-dash-panel-head"><div><span className="ci-eyebrow">LAST {days} DAYS</span><h3>{title}</h3></div><Activity size={16} /></div>
    {!data.length ? <div className="ci-dash-empty">No records in this period yet.</div> : <div className="ci-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 7, bottom: 0, left: -18 }}>
      <defs><linearGradient id={`fill-${dataKey}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.28} /><stop offset="95%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
      <CartesianGrid stroke="rgba(100,116,139,.13)" vertical={false} />
      <XAxis dataKey="label" tick={{ fill: '#718096', fontSize: 9 }} axisLine={false} tickLine={false} />
      <YAxis tick={{ fill: '#718096', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(value) => currency ? `₹${value}` : value} />
      <Tooltip contentStyle={{ background: '#fff', border: '1px solid #dfe7ec', borderRadius: 9, color: '#172b3a', fontSize: 10 }} formatter={(value) => currency ? formatCurrency(value) : value} />
      <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#fill-${dataKey})`} />
    </AreaChart></ResponsiveContainer></div>}
  </section>;
}

export default function MarketDashboardPage() {
  const { market, marketId, user, supabaseReady } = useOutletContext();
  const [metrics, setMetrics] = useState(emptyMetrics);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedMode, setSelectedMode] = useState(null);
  const [chartDays, setChartDays] = useState('7');

  useEffect(() => {
    let active = true;
    if (!marketId) {
      setMetrics(emptyMetrics);
      setIsLoading(false);
      setError('');
      return () => { active = false; };
    }
    setMetrics(emptyMetrics);
    setIsLoading(true);
    setError('');
    getRetailDashboardMetrics(marketId)
      .then((data) => { if (active) setMetrics(data); })
      .catch((loadError) => { if (active) setError(loadError.message || 'Unable to load market activity.'); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [marketId]);

  const demo = useMemo(getDemoMetrics, []);
  const mode = selectedMode || (marketId ? 'live' : 'demo');
  const data = mode === 'demo' ? demo : metrics;
  const chartData = {
    ...data,
    salesTrend: data.salesTrend.slice(-Number(chartDays)),
    visitsTrend: data.visitsTrend.slice(-Number(chartDays)),
  };
  const liveReady = Boolean(user && marketId && supabaseReady);
  const cards = [
    ['Total customers', data.totalCustomers, UsersRound],
    ["Today's visits", data.todayVisits, CalendarDays],
    ["Today's sales", formatCurrency(data.todaySales), CircleDollarSign],
    ['Recorded sales', formatCurrency(data.totalSales), CircleDollarSign],
    ['Repeat customers', data.repeatCustomers, RefreshCw],
    ['Inactive customers', data.inactiveCustomers, Activity],
    ['Pending offers', data.pendingOffers, BadgePercent],
    ['Approved offers', data.approvedOffers, BadgePercent],
  ];

  return <div className="ci-dashboard">
    <section className="ci-dash-welcome"><div><span className="ci-eyebrow"><Activity size={13} /> SHOP OWNER OVERVIEW</span><h2>{mode === 'demo' ? 'Your shop, at a glance.' : `Good day${market?.name ? `, ${market.name}` : ''}.`}</h2><p>{mode === 'demo' ? 'A simple view of customer visits, sales and follow-ups.' : 'A summary of recorded activity at your shop.'}</p></div>
      <div className="ci-dash-actions"><div className="ci-mode-switch" role="group" aria-label="Dashboard data mode"><button type="button" className={mode === 'demo' ? 'selected' : ''} onClick={() => setSelectedMode('demo')}>Demo</button><button type="button" className={mode === 'live' ? 'selected' : ''} onClick={() => setSelectedMode('live')} disabled={!liveReady}>Live data</button></div><Link to="/admin/customers/new" className="ci-button ci-button-primary"><UsersRound size={15} />Add customer</Link></div>
    </section>
    <div className={`ci-data-banner ${mode === 'demo' ? 'demo' : ''}`} role="status"><span />{mode === 'demo' ? 'SAMPLE DATA · Illustrative figures only; not real shop or customer records.' : liveReady ? 'LIVE DATA · Loaded only from your authorized shop account.' : 'Live records require a configured Supabase project and an authorized staff account.'}</div>
    {mode === 'live' && error && <div className="ci-error" role="alert">Dashboard data could not be loaded: {error}</div>}
    {mode === 'live' && liveReady && isLoading && <div className="ci-dash-loading"><span className="ci-spinner" /> Loading market records…</div>}
    <section className="ci-dash-metrics" aria-label="Shop performance summary">{cards.map(([label, value, Icon]) => <article key={label} className="ci-dash-metric"><div><span>{label}</span><Icon size={16} /></div><strong>{mode === 'live' && isLoading ? '…' : mode === 'live' && (!liveReady || error) ? '—' : value}</strong></article>)}</section>
    <div className="ci-chart-toolbar"><span className="ci-eyebrow">SHOP TRENDS</span><label>Show <select aria-label="Chart date range" value={chartDays} onChange={(event) => setChartDays(event.target.value)}><option value="7">7 days</option><option value="30">30 days</option></select></label></div>
    <section className="ci-dash-chart-grid" aria-label="Shop trends"><ChartPanel title="Sales trend" data={chartData.salesTrend} dataKey="amount" color="#14877f" days={chartDays} currency /><ChartPanel title="Customer visits" data={chartData.visitsTrend} dataKey="visits" color="#3977a6" days={chartDays} /></section>
    {mode === 'live' && liveReady && error ? <div className="ci-dash-empty">Could not load market data. Check your connection and try again.</div> : <section className="ci-dash-lower-grid">
      <div className="ci-dash-panel"><div className="ci-dash-panel-head"><div><span className="ci-eyebrow"><ShoppingBasket size={13} /> RECENT RECORDS</span><h3>Recent activity</h3></div></div>
        {data.recentActivity.length ? data.recentActivity.slice(0, 5).map((item) => <div className="ci-activity-row" key={item.id}><span className="ci-activity-icon">{item.kind === 'visit' ? <UsersRound size={14} /> : <ShoppingBasket size={14} />}</span><div><strong>{item.customer?.full_name || 'Customer record'}</strong><small>{item.kind === 'visit' ? 'Store visit' : `${item.receiptNumber || 'Purchase'} · ${formatCurrency(item.amount)}`}</small></div><time>{new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(item.occurredAt))}</time></div>) : <div className="ci-dash-empty">No purchases or visits recorded yet.</div>}
      </div>
      <div className="ci-dash-panel"><div className="ci-dash-panel-head"><div><span className="ci-eyebrow">TRANSACTIONS</span><h3>Recent purchases</h3></div><Link to="/admin/purchases" className="ci-dash-link">All purchases</Link></div>
        {data.recentActivity.filter((item) => item.kind === 'purchase').length ? data.recentActivity.filter((item) => item.kind === 'purchase').slice(0, 5).map((item) => <div className="ci-simple-row" key={`purchase-${item.id}`}><strong>{item.receiptNumber || item.customer?.customer_code || 'Purchase'}</strong><small>{formatCurrency(item.amount)}</small></div>) : <div className="ci-dash-empty">No recorded purchases yet.</div>}
      </div>
      <div className="ci-dash-panel"><div className="ci-dash-panel-head"><div><span className="ci-eyebrow">PRODUCTS</span><h3>Top sellers</h3></div></div>
        {data.topProducts.length ? data.topProducts.map((item, index) => <div className="ci-rank-row" key={item.name}><span>{String(index + 1).padStart(2, '0')}</span><strong>{item.name}</strong><small>{item.quantity} sold</small></div>) : <div className="ci-dash-empty">Product details will appear after itemized purchases are recorded.</div>}
      </div>
      <div className="ci-dash-panel"><div className="ci-dash-panel-head"><div><span className="ci-eyebrow">NEW FACES</span><h3>Recently registered</h3></div></div>
        {data.recentCustomers.length ? data.recentCustomers.map((customer) => <div className="ci-simple-row" key={customer.id || customer.customer_code}><strong>{customer.full_name}</strong><small>{customer.customer_code}</small></div>) : <div className="ci-dash-empty">No customer records yet.</div>}
      </div>
      <div className="ci-dash-panel"><div className="ci-dash-panel-head"><div><span className="ci-eyebrow">NEEDS ATTENTION</span><h3>Not visited recently</h3></div></div>
        {data.inactiveCustomerList.length ? data.inactiveCustomerList.map((customer) => <div className="ci-simple-row" key={customer.id || customer.customer_code}><strong>{customer.full_name}</strong><small>{customer.customer_code}</small></div>) : <div className="ci-dash-empty">No inactive customer records.</div>}
      </div>
      <div className="ci-dash-panel"><div className="ci-dash-panel-head"><div><span className="ci-eyebrow"><BadgePercent size={13} /> OFFER REVIEW</span><h3>Awaiting approval</h3></div><Link to="/admin/approvals" className="ci-dash-link">Review offers</Link></div>
        {data.pendingOfferList.length ? data.pendingOfferList.map((item) => <div className="ci-simple-row" key={item.id}><strong>{item.customer?.full_name || 'Customer offer'}</strong><small>{item.status === 'pending_approval' ? 'Pending approval' : item.status}</small></div>) : <div className="ci-dash-empty">No offers are awaiting approval.</div>}
      </div>
    </section>}
    {mode === 'demo' && <p className="ci-dash-footnote">* All dashboard numbers, charts, customers and offers shown here are sample presentation data. Switch to Live data to view your connected records.</p>}
  </div>;
}
