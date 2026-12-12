import { useState } from 'react';
import { Activity, ArrowRight, Building2, CircleDollarSign, TrendingUp, UsersRound } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { companyMonthlyTrend } from '../../data/companyDemoData.js';
import { CompanyKpiCard, CompanyPageHeader, CompanyPanel, CompanyRiskBadge } from '../../components/company/CompanyComponents.jsx';
import { formatCurrency, getCompanyMetrics } from '../../utils/companyUtils.js';

const tooltipStyle = { background: '#132229', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, color: '#fff', fontSize: 12 };

export default function CompanyDashboard() {
  const { customers, dashboardMetrics } = useOutletContext();
  const [period, setPeriod] = useState('12M');
  const metrics = dashboardMetrics || getCompanyMetrics(customers);
  const atRisk = customers.filter((customer) => customer.churnRisk !== 'Low').sort((a, b) => b.churnProbability - a.churnProbability).slice(0, 6);
  const riskData = ['High', 'Medium', 'Low'].map((risk) => ({
    name: risk,
    value: customers.filter((customer) => customer.churnRisk === risk).length,
  }));
  const colors = ['#ed927c', '#d7b76e', '#70cba5'];
  const industryData = [...new Set(customers.map((customer) => customer.industry))].map((industry) => ({
    industry,
    customers: customers.filter((customer) => customer.industry === industry).length,
  }));
  const visibleTrend = period === '6M' ? companyMonthlyTrend.slice(-6) : period === '3M' ? companyMonthlyTrend.slice(-3) : companyMonthlyTrend;

  return (
    <div className="grid gap-6">
      <CompanyPageHeader
        eyebrow="Company intelligence"
        title="Customer retention overview"
        description="A complete, explainable view of customer health, churn risk, revenue, and retention opportunities."
        actions={<Link to="/company/customers" className="company-button flex items-center gap-2 rounded-xl bg-churn-400 px-5 py-3 text-[13px] font-bold text-churn-950">Manage customers <ArrowRight size={16} /></Link>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CompanyKpiCard label="Total customers" value={metrics.totalCustomers} note={`${metrics.activeCustomers} active`} icon={UsersRound} />
        <CompanyKpiCard label="Churn risk" value={metrics.atRiskCustomers} note="Medium + high risk" icon={Activity} tone="red" />
        <CompanyKpiCard label="Monthly revenue" value={formatCurrency(metrics.monthlyRevenue)} note="Current demo run-rate" icon={CircleDollarSign} tone="gold" />
        <CompanyKpiCard label="Retention rate" value={`${metrics.retentionRate.toFixed(1)}%`} note={`${metrics.churnRate.toFixed(1)}% churn rate`} icon={TrendingUp} tone="blue" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <CompanyPanel title="Revenue & retention trend" description="Monthly run-rate and retained customer percentage" action={
          <div className="flex rounded-lg border border-white/10 bg-black/10 p-1">
            {['3M', '6M', '12M'].map((item) => <button type="button" key={item} onClick={() => setPeriod(item)} className={`rounded-md px-2.5 py-1 text-[10px] font-bold ${period === item ? 'bg-churn-400 text-churn-950' : 'text-slate-500 hover:text-slate-300'}`}>{item}</button>)}
          </div>
        }>
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleTrend}>
                <defs><linearGradient id="companyRevenue" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#70cba5" stopOpacity=".28" /><stop offset="95%" stopColor="#70cba5" stopOpacity="0" /></linearGradient></defs>
                <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="revenue" stroke="#70cba5" fill="url(#companyRevenue)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CompanyPanel>
        <CompanyPanel title="Risk distribution" description="Customers by explainable churn risk">
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={riskData} dataKey="value" nameKey="name" innerRadius={64} outerRadius={92} paddingAngle={4}>
                  {riskData.map((entry, index) => <Cell key={entry.name} fill={colors[index]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="-mt-2 flex justify-center gap-4 text-[10px] text-slate-400">{riskData.map((item, index) => <span key={item.name} className="flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ background: colors[index] }} />{item.name} {item.value}</span>)}</div>
          </div>
        </CompanyPanel>
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <CompanyPanel title="Customers requiring attention" description="Highest probability customers in the current demo workspace" action={<Link to="/company/predictions" className="flex items-center gap-1 text-[10px] font-bold text-churn-300">View predictions <ArrowRight size={13} /></Link>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Customer</th><th>Industry</th><th>Risk</th><th>Probability</th><th></th></tr></thead>
              <tbody>{atRisk.map((customer) => <tr key={customer.id} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0"><td className="px-5 py-4"><strong className="block text-slate-200">{customer.name}</strong><small className="text-slate-500">{customer.email}</small></td><td>{customer.industry}</td><td><CompanyRiskBadge risk={customer.churnRisk} /></td><td>{Math.round(customer.churnProbability * 100)}%</td><td><Link to={`/company/customers/${customer.id}`} className="text-churn-300">View</Link></td></tr>)}</tbody>
            </table>
          </div>
        </CompanyPanel>
        <CompanyPanel title="Customer mix" description="Demo customer distribution by industry">
          <div className="h-64 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={industryData}>
                <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
                <XAxis dataKey="industry" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="customers" fill="#70cba5" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CompanyPanel>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-3 text-[10px] text-slate-500"><Building2 size={14} className="text-churn-400" /> Demo workspace · Company records are isolated from Supermarket records.</div>
    </div>
  );
}
