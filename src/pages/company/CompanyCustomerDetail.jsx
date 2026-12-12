import { ArrowLeft, CalendarDays, Mail, MapPin, Phone, UserRound } from 'lucide-react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { CompanyKpiCard, CompanyPageHeader, CompanyPanel, CompanyRiskBadge } from '../../components/company/CompanyComponents.jsx';
import { formatCurrency, formatDate } from '../../utils/companyUtils.js';

export default function CompanyCustomerDetail() {
  const { customerId } = useParams();
  const { customers } = useOutletContext();
  const customer = customers.find((item) => item.id === customerId);
  if (!customer) return <CompanyPanel title="Customer not found"><div className="p-6 text-sm text-slate-400">This demo customer does not exist. <Link to="/company/customers" className="text-churn-300">Return to customers</Link>.</div></CompanyPanel>;

  return (
    <div className="grid gap-6">
      <Link to="/company/customers" className="flex items-center gap-2 text-xs text-slate-500 hover:text-churn-300"><ArrowLeft size={14} /> Customer directory</Link>
      <CompanyPageHeader eyebrow="Individual customer profile" title={customer.name} description={`${customer.companyName || 'Independent customer'} · ${customer.industry}`} actions={<CompanyRiskBadge risk={customer.churnRisk} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CompanyKpiCard label="Churn probability" value={`${Math.round(customer.churnProbability * 100)}%`} note={`${customer.churnRisk} risk`} icon={UserRound} tone={customer.churnRisk === 'High' ? 'red' : 'green'} />
        <CompanyKpiCard label="Monthly revenue" value={formatCurrency(customer.monthlyRevenue)} note={`${customer.plan} plan`} icon={CalendarDays} tone="gold" />
        <CompanyKpiCard label="Lifetime value" value={formatCurrency(customer.lifetimeValue)} note={`${customer.purchases} purchases`} icon={MapPin} tone="blue" />
        <CompanyKpiCard label="Engagement" value={`${customer.engagement}%`} note={`${customer.activity} activity`} icon={Phone} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <CompanyPanel title="Customer information" description="Profile and account details">
          <dl className="grid gap-4 p-5 text-xs sm:grid-cols-2">
            {[['Email', customer.email, Mail], ['Phone', customer.phone, Phone], ['Location', customer.location, MapPin], ['Joined', formatDate(customer.joinedAt), CalendarDays], ['Last activity', formatDate(customer.lastActivity), CalendarDays], ['Segment', customer.segment, UserRound]].map(([label, value, Icon]) => <div key={label} className="flex gap-3 rounded-xl border border-white/[0.07] p-4"><Icon size={15} className="shrink-0 text-churn-400" /><div><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-medium text-slate-200">{value || '—'}</dd></div></div>)}
          </dl>
        </CompanyPanel>
        <CompanyPanel title="Churn explanation" description="Understandable factors behind the demo prediction">
          <div className="grid gap-3 p-5">{customer.factors.map((factor, index) => <div key={factor} className="flex items-start gap-3 rounded-xl border border-white/[0.07] p-4"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-churn-400/10 text-[10px] font-bold text-churn-300">{index + 1}</span><div><strong className="block text-xs text-slate-200">{factor}</strong><p className="mt-1 text-[10px] leading-4 text-slate-500">This factor contributes to the explainable demo probability and should be validated by the company team.</p></div></div>)}</div>
        </CompanyPanel>
      </div>
      <CompanyPanel title="Recommended next steps" description="Personalized retention actions">
        <div className="grid gap-3 p-5 md:grid-cols-3">
          {customer.churnRisk === 'High' ? ['Schedule a customer success call', 'Offer a renewal incentive', 'Review recent support issues'].map((action) => <div key={action} className="rounded-xl border border-red-300/15 bg-red-300/[0.035] p-4 text-xs text-slate-300">{action}</div>) : ['Send a product adoption tip', 'Invite the customer to a webinar', 'Monitor engagement for 30 days'].map((action) => <div key={action} className="rounded-xl border border-churn-400/15 bg-churn-400/[0.035] p-4 text-xs text-slate-300">{action}</div>)}
        </div>
      </CompanyPanel>
    </div>
  );
}
