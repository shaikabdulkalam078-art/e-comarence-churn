import { useState } from 'react';
import { Plus, ShieldCheck, UsersRound } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { CompanyModal, CompanyPageHeader, CompanyPanel } from '../../components/company/CompanyComponents.jsx';

const permissionRows = [
  ['Customers', 'Full', 'View + edit', 'View'],
  ['Predictions', 'Full', 'View', 'View'],
  ['Retention', 'Full', 'Full', 'View'],
  ['Offers', 'Full', 'Full', 'View'],
  ['Reports', 'Full', 'Export', 'View'],
  ['Staff management', 'Full', 'None', 'None'],
];

export default function CompanySettings() {
  const { staff, addStaff, authUser, liveMode, role, canManageStaff } = useOutletContext();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'Analyst' });

  const submit = (event) => {
    event.preventDefault();
    addStaff({ ...form, status: 'Invited' });
    setOpen(false);
    setForm({ name: '', email: '', role: 'Analyst' });
  };

  return (
    <div className="grid gap-6">
      <CompanyPageHeader eyebrow="Company & staff management" title="Workspace settings" description="Manage company staff, roles, permissions, and secure access." actions={canManageStaff && <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950"><Plus size={15} /> Add staff</button>} />
      {liveMode && !canManageStaff && <div role="status" className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-4 text-xs text-amber-200">Your {role} role can view staff information but cannot create or change staff accounts.</div>}
      <div className="rounded-xl border border-churn-400/15 bg-churn-400/[0.055] p-4 text-xs leading-5 text-slate-400"><strong className="text-churn-300">Security boundary:</strong> live permissions must be stored in a company membership table and enforced by PostgreSQL RLS. Never trust user-editable metadata for authorization.</div>
      <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <CompanyPanel title="Company administrator" description="Current demo account">
          <div className="p-5"><div className="flex items-center gap-4 rounded-xl border border-white/[0.07] p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-churn-400/10 text-churn-300"><ShieldCheck size={20} /></span><div><strong className="block text-sm text-slate-100">{authUser?.email || 'Demo administrator'}</strong><p className="mt-1 text-[10px] text-slate-500">{authUser ? 'Authenticated Supabase account' : 'Demo workspace owner'}</p></div></div><p className="mt-4 text-[10px] leading-5 text-slate-500">The live administrator role will come from a trusted company membership record, not from an editable frontend claim.</p></div>
        </CompanyPanel>
        <CompanyPanel title="Staff accounts" description="Demo invitations and role assignments">
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Staff</th><th>Role</th><th>Status</th></tr></thead><tbody>{staff.map((member) => <tr key={member.id} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0"><td className="px-5 py-4"><strong className="text-slate-100">{member.name}</strong><small className="block text-slate-500">{member.email}</small></td><td>{member.role}</td><td><span className="rounded-full border border-white/10 px-2 py-1 text-[9px]">{member.status}</span></td></tr>)}</tbody></table></div>
        </CompanyPanel>
      </div>
      <CompanyPanel title="Role-based permissions" description="Expected live authorization matrix">
        <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Capability</th><th>Administrator</th><th>Retention manager</th><th>Analyst</th></tr></thead><tbody>{permissionRows.map((row) => <tr key={row[0]} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0">{row.map((cell, index) => <td key={`${row[0]}-${index}`} className={index === 0 ? 'px-5 py-4 font-medium text-slate-100' : 'py-4'}>{cell}</td>)}</tr>)}</tbody></table></div>
      </CompanyPanel>
      {open && <CompanyModal title="Create staff account" description="Demo invitation only. Live accounts require a trusted onboarding workflow." onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="grid gap-4">
          <label className="grid gap-2 text-[10px] font-medium text-slate-400">Full name<input required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-3 text-xs text-white" /></label>
          <label className="grid gap-2 text-[10px] font-medium text-slate-400">Work email<input type="email" required value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} className="rounded-xl border border-white/10 bg-white/[0.035] px-3 py-3 text-xs text-white" /></label>
          <label className="grid gap-2 text-[10px] font-medium text-slate-400">Role<select value={form.role} onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))} className="rounded-xl border border-white/10 bg-churn-900 px-3 py-3 text-xs text-white"><option>Administrator</option><option>Retention Manager</option><option>Analyst</option></select></label>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-white/10 px-4 py-3 text-xs text-slate-300">Cancel</button><button type="submit" className="flex items-center gap-2 rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950"><UsersRound size={14} /> Add staff</button></div>
        </form>
      </CompanyModal>}
    </div>
  );
}
