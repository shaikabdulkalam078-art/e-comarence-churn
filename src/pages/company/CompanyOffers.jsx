import { useState } from 'react';
import { Gift, Plus } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { CompanyModal, CompanyPageHeader, CompanyPanel } from '../../components/company/CompanyComponents.jsx';

export default function CompanyOffers() {
  const { customers, offers, addOffer, updateOffer, canManageRetention } = useOutletContext();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', discount: '10%', audience: 'High-risk customer', customerId: '', limit: 20 });

  const submit = (event) => {
    event.preventDefault();
    const customer = customers.find((item) => item.id === form.customerId);
    addOffer({
      name: form.name,
      discount: form.discount,
      audience: customer ? `${customer.name} · ${customer.industry}` : form.audience,
      used: 0,
      limit: Number(form.limit),
      status: 'Draft',
    });
    setOpen(false);
    setForm({ name: '', discount: '10%', audience: 'High-risk customer', customerId: '', limit: 20 });
  };

  return (
    <div className="grid gap-6">
      <CompanyPageHeader eyebrow="Smart offers" title="Personalized retention offers" description="Create customer-specific offers, recommend discounts, and track usage and campaign results." actions={canManageRetention && <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950"><Plus size={15} /> Create offer</button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><p className="text-xs text-slate-500">Active offers</p><strong className="mt-3 block text-2xl text-white">{offers.filter((offer) => offer.status === 'Active').length}</strong></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><p className="text-xs text-slate-500">Offers used</p><strong className="mt-3 block text-2xl text-white">{offers.reduce((sum, offer) => sum + offer.used, 0)}</strong></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><p className="text-xs text-slate-500">Usage rate</p><strong className="mt-3 block text-2xl text-white">{Math.round(offers.reduce((sum, offer) => sum + offer.used, 0) / Math.max(1, offers.reduce((sum, offer) => sum + offer.limit, 0)) * 100)}%</strong></div>
      </div>
      <CompanyPanel title="Offer catalogue" description="Usage and conversion-ready demo campaign records">
        <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Offer</th><th>Audience</th><th>Discount</th><th>Usage</th><th>Result</th><th>Status</th><th></th></tr></thead><tbody>{offers.map((offer) => <tr key={offer.id} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0"><td className="px-5 py-4"><strong className="text-slate-100">{offer.name}</strong><small className="block text-slate-500">{offer.id}</small></td><td>{offer.audience}</td><td>{offer.discount}</td><td>{offer.used} / {offer.limit}</td><td>{Math.round(offer.used / Math.max(1, offer.limit) * 100)}% used</td><td><span className="rounded-full border border-white/10 px-2 py-1 text-[9px]">{offer.status}</span></td><td>{canManageRetention && <button type="button" onClick={() => updateOffer(offer.id, { status: offer.status === 'Active' ? 'Paused' : 'Active' })} className="text-[10px] font-bold text-churn-300">{offer.status === 'Active' ? 'Pause' : 'Activate'}</button>}</td></tr>)}</tbody></table></div>
      </CompanyPanel>
      {open && <CompanyModal title="Create smart offer" description="Create a demo customer-specific offer." onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="grid gap-4">
          <label className="grid gap-2 text-[10px] font-medium text-slate-400">Offer name<input required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-3 text-xs text-white" /></label>
          <div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-[10px] font-medium text-slate-400">Discount<select value={form.discount} onChange={(event) => setForm((current) => ({ ...current, discount: event.target.value }))} className="rounded-xl border border-white/10 bg-churn-900 px-3 py-3 text-xs text-white"><option>5%</option><option>10%</option><option>15%</option><option>20%</option></select></label><label className="grid gap-2 text-[10px] font-medium text-slate-400">Offer limit<input type="number" min="1" value={form.limit} onChange={(event) => setForm((current) => ({ ...current, limit: event.target.value }))} className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-3 text-xs text-white" /></label></div>
          <label className="grid gap-2 text-[10px] font-medium text-slate-400">Customer-specific audience<select value={form.customerId} onChange={(event) => setForm((current) => ({ ...current, customerId: event.target.value }))} className="rounded-xl border border-white/10 bg-churn-900 px-3 py-3 text-xs text-white"><option value="">Use a general audience</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.industry}</option>)}</select></label>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-white/10 px-4 py-3 text-xs text-slate-300">Cancel</button><button type="submit" className="flex items-center gap-2 rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950"><Gift size={14} /> Create offer</button></div>
        </form>
      </CompanyModal>}
    </div>
  );
}
