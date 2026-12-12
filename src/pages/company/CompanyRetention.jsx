import { useState } from 'react';
import { Activity, ArrowRight, CheckCircle2, Mail, Phone, PhoneCall, Sparkles } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { CompanyModal, CompanyPageHeader, CompanyPanel, CompanyRiskBadge } from '../../components/company/CompanyComponents.jsx';

export default function CompanyRetention() {
  const { customers, campaigns, updateCampaign, canManageRetention } = useOutletContext();
  const [contactCustomer, setContactCustomer] = useState(null);
  const highRisk = customers.filter((customer) => customer.churnRisk === 'High').sort((a, b) => b.churnProbability - a.churnProbability).slice(0, 8);

  return (
    <div className="grid gap-6">
      <CompanyPageHeader eyebrow="Retention management" title="Retain customers with context" description="Identify high-risk customers, choose personalized actions, and track campaign performance." />
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <CompanyPanel title="High-risk follow-up queue" description="Prioritized by predicted churn probability">
          <div className="grid gap-3 p-5">{highRisk.map((customer) => <div key={customer.id} className="flex flex-col gap-3 rounded-xl border border-white/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between"><div><strong className="text-xs text-slate-100">{customer.name}</strong><p className="mt-1 text-[10px] text-slate-500">{customer.industry} · {customer.companyName}</p></div><div className="flex items-center gap-3"><CompanyRiskBadge risk={customer.churnRisk} /><span className="text-xs font-bold text-red-200">{Math.round(customer.churnProbability * 100)}%</span></div><button type="button" onClick={() => setContactCustomer(customer)} className="flex items-center gap-2 rounded-lg border border-churn-400/20 px-3 py-2 text-[10px] font-bold text-churn-300"><PhoneCall size={13} /> Contact customer</button></div>)}</div>
        </CompanyPanel>
        <CompanyPanel title="Personalized next actions" description="Recommended by customer risk and behavior">
          <div className="grid gap-3 p-5">
            {[
              { icon: PhoneCall, title: 'Proactive success call', text: 'Contact high-risk enterprise customers before renewal.' },
              { icon: Sparkles, title: 'Feature adoption', text: 'Send a guided workflow to customers with low engagement.' },
              { icon: Activity, title: 'Renewal incentive', text: 'Offer a loyalty credit to customers with a delayed renewal.' },
            ].map(({ icon: Icon, title, text }) => <div key={title} className="flex gap-3 rounded-xl border border-white/[0.07] p-4"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-churn-400/10 text-churn-300"><Icon size={16} /></span><div><strong className="text-xs text-slate-200">{title}</strong><p className="mt-1 text-[10px] leading-4 text-slate-500">{text}</p></div></div>)}
          </div>
        </CompanyPanel>
      </div>
      <CompanyPanel title="Retention campaigns" description="Track audience, conversion, and recovered revenue">
        <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left"><thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Campaign</th><th>Channel</th><th>Audience</th><th>Converted</th><th>Revenue</th><th>Status</th><th></th></tr></thead><tbody>{campaigns.map((campaign) => <tr key={campaign.id} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0"><td className="px-5 py-4"><strong className="text-slate-100">{campaign.name}</strong><small className="block text-slate-500">{campaign.id}</small></td><td>{campaign.channel}</td><td>{campaign.audience}</td><td>{campaign.converted}</td><td>₹{campaign.revenue.toLocaleString('en-IN')}</td><td><span className={`rounded-full border px-2 py-1 text-[9px] ${campaign.status === 'Active' ? 'border-churn-400/20 bg-churn-400/10 text-churn-300' : 'border-white/10 text-slate-500'}`}>{campaign.status}</span></td><td>{canManageRetention && <button type="button" onClick={() => updateCampaign(campaign.id, { status: campaign.status === 'Active' ? 'Paused' : 'Active' })} className="flex items-center gap-1 text-[10px] font-bold text-churn-300">{campaign.status === 'Active' ? 'Pause' : 'Activate'} <ArrowRight size={12} /></button>}</td></tr>)}</tbody></table></div>
      </CompanyPanel>
      <div className="flex items-start gap-3 rounded-xl border border-churn-400/15 bg-churn-400/[0.055] p-4 text-xs leading-5 text-slate-400"><CheckCircle2 size={17} className="shrink-0 text-churn-400" />Retention actions are sample recommendations. Production campaigns should require staff approval and consent-aware delivery.</div>
      {contactCustomer && (
        <CompanyModal title={`Contact ${contactCustomer.name}`} description="Choose a contact method for this demo customer." onClose={() => setContactCustomer(null)}>
          <div className="grid gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] p-4 text-xs text-slate-300"><Phone size={16} className="text-churn-300" /><span><strong className="block text-slate-100">Phone</strong><small className="text-slate-500">{contactCustomer.phone || 'No phone available'}</small></span></div>
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] p-4 text-xs text-slate-300"><Mail size={16} className="text-churn-300" /><span><strong className="block text-slate-100">Email</strong><small className="text-slate-500">{contactCustomer.email || 'No email available'}</small></span></div>
            <div className="flex flex-wrap justify-end gap-3 pt-2">
              {contactCustomer.phone && <a href={`tel:${contactCustomer.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950"><Phone size={14} /> Call customer</a>}
              {contactCustomer.email && <a href={`mailto:${contactCustomer.email}?subject=Retention follow-up`} className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-xs font-bold text-slate-300"><Mail size={14} /> Send email</a>}
            </div>
          </div>
        </CompanyModal>
      )}
    </div>
  );
}
