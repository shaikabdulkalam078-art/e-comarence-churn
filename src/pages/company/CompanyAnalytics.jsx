import { Activity, CircleDollarSign, UsersRound } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CompanyEmptyState, CompanyKpiCard, CompanyPageHeader, CompanyPanel } from '../../components/company/CompanyComponents.jsx';
import { formatCurrency } from '../../utils/companyUtils.js';

const tooltipStyle = { background: '#132229', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, color: '#fff', fontSize: 12 };

export default function CompanyAnalytics() {
  const { customers } = useOutletContext();
  const segments = [...new Set(customers.map((customer) => customer.segment))].map((segment) => ({ segment, value: customers.filter((customer) => customer.segment === segment).length }));
  const industries = [...new Set(customers.map((customer) => customer.industry))].map((industry) => ({
    industry,
    revenue: customers.filter((customer) => customer.industry === industry).reduce((sum, customer) => sum + customer.monthlyRevenue, 0),
    engagement: Math.round(customers.filter((customer) => customer.industry === industry).reduce((sum, customer) => sum + customer.engagement, 0) / customers.filter((customer) => customer.industry === industry).length),
  }));
  const avgClv = customers.reduce((sum, customer) => sum + customer.lifetimeValue, 0) / customers.length;
  const avgEngagement = customers.reduce((sum, customer) => sum + customer.engagement, 0) / customers.length;
  const colors = ['#70cba5', '#d7b76e', '#5da6c8', '#ed927c', '#9b91d5'];

  if (!customers.length) {
    return (
      <div className="grid gap-6">
        <CompanyPageHeader eyebrow="Customer analytics" title="Behaviour and segmentation" description="Understand purchase history, engagement, activity, lifetime value, and customer segments." />
        <CompanyPanel title="No customer analytics yet"><CompanyEmptyState title="No customer records" description="Add customers or complete the live database setup to generate analytics." /></CompanyPanel>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <CompanyPageHeader eyebrow="Customer analytics" title="Behaviour and segmentation" description="Understand purchase history, engagement, activity, lifetime value, and customer segments." />
      <div className="grid gap-4 sm:grid-cols-3">
        <CompanyKpiCard label="Average lifetime value" value={formatCurrency(avgClv)} note="Across all demo customers" icon={CircleDollarSign} tone="gold" />
        <CompanyKpiCard label="Average engagement" value={`${avgEngagement.toFixed(1)}%`} note="Weighted demo activity score" icon={Activity} />
        <CompanyKpiCard label="Customer segments" value={segments.length} note="Behavioral groups" icon={UsersRound} tone="blue" />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <CompanyPanel title="Revenue by industry" description="Monthly revenue contribution">
          <div className="h-80 p-4"><ResponsiveContainer width="100%" height="100%"><BarChart data={industries}><CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} /><XAxis dataKey="industry" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} /><Bar dataKey="revenue" fill="#70cba5" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </CompanyPanel>
        <CompanyPanel title="Customer segmentation" description="Behavioral segment distribution">
          <div className="h-80 p-4"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={segments} dataKey="value" nameKey="segment" innerRadius={70} outerRadius={105} paddingAngle={4}>{segments.map((item, index) => <Cell key={item.segment} fill={colors[index % colors.length]} />)}</Pie><Tooltip contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer></div>
        </CompanyPanel>
      </div>
      <CompanyPanel title="Industry engagement" description="Average engagement and customer activity">
        <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Industry</th><th>Customers</th><th>Engagement</th><th>Monthly revenue</th><th>Behaviour</th></tr></thead><tbody>{industries.map((item) => <tr key={item.industry} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0"><td className="px-5 py-4 font-medium text-slate-100">{item.industry}</td><td>{customers.filter((customer) => customer.industry === item.industry).length}</td><td>{item.engagement}%</td><td>{formatCurrency(item.revenue)}</td><td>{item.engagement >= 65 ? 'Highly engaged' : item.engagement >= 45 ? 'Stable' : 'Needs attention'}</td></tr>)}</tbody></table></div>
      </CompanyPanel>
    </div>
  );
}
