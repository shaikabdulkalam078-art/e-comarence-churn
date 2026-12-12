import { useEffect, useMemo, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2, Upload } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { CompanyModal, CompanyPageHeader, CompanyPanel, CompanyRiskBadge } from '../../components/company/CompanyComponents.jsx';
import { downloadCsv } from '../../utils/downloadCsv.js';
import { customerCsvRows, getRisk, parseCompanyCsv } from '../../utils/companyUtils.js';

const emptyForm = {
  name: '', email: '', phone: '', industry: 'SaaS', companyName: '', plan: 'Growth',
  status: 'Active', joinedAt: new Date().toISOString().slice(0, 10), lastActivity: new Date().toISOString().slice(0, 10),
  monthlyRevenue: 0, lifetimeValue: 0, purchases: 0, engagement: 50, activity: 'Medium',
  segment: 'Growth', churnProbability: 0.35, location: '',
};

export default function CompanyCustomers() {
  const {
    customers, addCustomer, updateCustomer, deleteCustomer, importCustomers,
    liveMode, searchCustomers, dataLoading, canManageCustomers,
  } = useOutletContext();
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('All');
  const [risk, setRisk] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [liveFiltered, setLiveFiltered] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const demoFiltered = useMemo(() => customers.filter((customer) => {
    const matchesSearch = `${customer.name} ${customer.email} ${customer.companyName}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (industry === 'All' || customer.industry === industry) && (risk === 'All' || customer.churnRisk === risk);
  }), [customers, search, industry, risk]);

  useEffect(() => {
    if (!liveMode) return;
    let active = true;
    setSearchLoading(true);
    searchCustomers({ search, industry, risk })
      .then((rows) => {
        if (active) setLiveFiltered(rows);
      })
      .catch((searchError) => {
        if (active) setError(searchError.message || 'Unable to search customers.');
      })
      .finally(() => {
        if (active) setSearchLoading(false);
      });
    return () => {
      active = false;
    };
  }, [liveMode, search, industry, risk, searchCustomers]);

  const filtered = liveMode ? liveFiltered : demoFiltered;

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (customer) => {
    setEditing(customer.id);
    setForm({ ...emptyForm, ...customer });
    setError('');
    setModalOpen(true);
  };

  const submit = (event) => {
    event.preventDefault();
    const probability = Number(form.churnProbability);
    const record = {
      ...form,
      monthlyRevenue: Number(form.monthlyRevenue),
      lifetimeValue: Number(form.lifetimeValue),
      purchases: Number(form.purchases),
      engagement: Number(form.engagement),
      churnProbability: probability,
      churnRisk: getRisk(probability),
      factors: form.factors || ['Recent engagement review needed', 'Confirm account status', 'Evaluate retention action'],
    };
    if (editing) updateCustomer(editing, record);
    else addCustomer(record);
    setModalOpen(false);
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const rows = parseCompanyCsv(await file.text());
      importCustomers(rows);
    } catch (importError) {
      setError(importError.message);
    }
    event.target.value = '';
  };

  const remove = (customer) => {
    if (window.confirm(`Delete ${customer.name}? This action cannot be undone.`)) deleteCustomer(customer.id);
  };

  return (
    <div className="grid gap-6">
      <CompanyPageHeader
        eyebrow="Customer management"
        title="Customer directory"
        description="Add, edit, import, filter, and review company customers without mixing Supermarket records."
        actions={
          <>
            {canManageCustomers && <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-xs font-bold text-slate-300 hover:bg-white/5"><Upload size={15} /> Import CSV<input type="file" accept=".csv,text/csv" onChange={handleImport} className="hidden" /></label>}
            <button type="button" onClick={() => downloadCsv('company-customers.csv', customerCsvRows(customers))} className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-xs font-bold text-slate-300 hover:bg-white/5"><Download size={15} /> Export</button>
            {canManageCustomers && <button type="button" onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950"><Plus size={15} /> Add customer</button>}
          </>
        }
      />
      {(error || (liveMode && dataLoading)) && <p role={error ? 'alert' : 'status'} className={`rounded-xl border p-3 text-xs ${error ? 'border-red-300/20 bg-red-300/10 text-red-200' : 'border-churn-400/20 bg-churn-400/10 text-churn-300'}`}>{error || 'Loading customer records…'}</p>}
      {liveMode && searchLoading && <p role="status" className="text-xs text-slate-500">Searching customers…</p>}
      <CompanyPanel title={`${filtered.length} customers`} description="Search and filter the isolated company customer list">
        <div className="grid gap-3 border-b border-white/[0.07] p-4 md:grid-cols-[1fr_180px_180px]">
          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-4"><Search size={16} className="text-slate-500" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or company" className="w-full bg-transparent py-3 text-xs text-white outline-none" /></label>
          <select value={industry} onChange={(event) => setIndustry(event.target.value)} className="rounded-xl border border-white/10 bg-churn-900 px-3 text-xs text-slate-300"><option>All</option>{[...new Set(customers.map((customer) => customer.industry))].map((item) => <option key={item}>{item}</option>)}</select>
          <select value={risk} onChange={(event) => setRisk(event.target.value)} className="rounded-xl border border-white/10 bg-churn-900 px-3 text-xs text-slate-300"><option>All</option><option>High</option><option>Medium</option><option>Low</option></select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left">
            <thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Customer</th><th>Industry</th><th>Plan</th><th>Revenue</th><th>Risk</th><th>Engagement</th><th className="px-5">Actions</th></tr></thead>
            <tbody>{filtered.map((customer) => <tr key={customer.id} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0">
              <td className="px-5 py-4"><Link to={`/company/customers/${customer.id}`} className="font-semibold text-slate-100 hover:text-churn-300">{customer.name}</Link><small className="block text-slate-500">{customer.email}</small></td>
              <td>{customer.industry}</td><td>{customer.plan}</td><td>{customer.monthlyRevenue ? `₹${Number(customer.monthlyRevenue).toLocaleString('en-IN')}` : '—'}</td><td><CompanyRiskBadge risk={customer.churnRisk} /></td><td>{customer.engagement}%</td>
              <td className="px-5">{canManageCustomers && <div className="flex gap-1"><button type="button" onClick={() => openEdit(customer)} aria-label={`Edit ${customer.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"><Edit3 size={14} /></button><button type="button" onClick={() => remove(customer)} aria-label={`Delete ${customer.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-300/10 hover:text-red-200"><Trash2 size={14} /></button></div>}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </CompanyPanel>
      {modalOpen && <CompanyModal title={editing ? 'Edit customer' : 'Add customer'} description="Customer fields are stored in the demo workspace only." onClose={() => setModalOpen(false)}>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {[
            ['name', 'Full name'], ['email', 'Email'], ['phone', 'Phone'], ['companyName', 'Company'],
            ['location', 'Location'], ['joinedAt', 'Joined date'], ['lastActivity', 'Last activity'],
          ].map(([key, label]) => <label key={key} className="grid gap-2 text-[10px] font-medium text-slate-400">{label}<input type={key === 'email' ? 'email' : key.includes('At') ? 'date' : 'text'} required={['name', 'email'].includes(key)} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-3 text-xs text-white outline-none" /></label>)}
          {[
            ['industry', 'Industry', ['SaaS', 'Telecom', 'Banking', 'E-commerce', 'Insurance', 'Subscription', 'Other']],
            ['plan', 'Plan', ['Starter', 'Growth', 'Professional', 'Enterprise']],
            ['status', 'Status', ['Active', 'At Risk', 'Inactive']],
            ['segment', 'Segment', ['Champion', 'Loyal', 'Growth', 'At Risk', 'Dormant']],
          ].map(([key, label, options]) => <label key={key} className="grid gap-2 text-[10px] font-medium text-slate-400">{label}<select value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="rounded-xl border border-white/10 bg-churn-900 px-3 py-3 text-xs text-white">{options.map((option) => <option key={option}>{option}</option>)}</select></label>)}
          <label className="grid gap-2 text-[10px] font-medium text-slate-400">Monthly revenue<input type="number" value={form.monthlyRevenue} onChange={(event) => setForm((current) => ({ ...current, monthlyRevenue: event.target.value }))} className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-3 text-xs text-white" /></label>
          <label className="grid gap-2 text-[10px] font-medium text-slate-400">Churn probability (0–1)<input type="number" min="0" max="1" step="0.01" value={form.churnProbability} onChange={(event) => setForm((current) => ({ ...current, churnProbability: event.target.value }))} className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-3 text-xs text-white" /></label>
          <div className="flex justify-end gap-3 sm:col-span-2"><button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-3 text-xs text-slate-300">Cancel</button><button type="submit" className="rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950">{editing ? 'Save changes' : 'Add customer'}</button></div>
        </form>
      </CompanyModal>}
    </div>
  );
}
