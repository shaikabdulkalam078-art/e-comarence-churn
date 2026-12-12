import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { CompanyEmptyState, CompanyPageHeader, CompanyPanel, CompanyRiskBadge } from '../../components/company/CompanyComponents.jsx';

export default function CompanyPredictions() {
  const { customers, predictions, liveMode } = useOutletContext();
  const source = liveMode ? predictions.map((prediction) => {
    const customer = customers.find((item) => item.id === prediction.customerId);
    return {
      ...customer,
      id: prediction.customerId,
      name: customer?.name || 'Customer',
      companyName: customer?.companyName || '',
      industry: customer?.industry || 'Other',
      churnProbability: prediction.churnProbability,
      churnRisk: prediction.churnRisk,
      factors: prediction.factors,
    };
  }) : customers;
  const sorted = [...source].sort((a, b) => b.churnProbability - a.churnProbability);
  const [selectedId, setSelectedId] = useState(sorted[0]?.id);
  const selected = source.find((customer) => customer.id === selectedId) || sorted[0];

  return (
    <div className="grid gap-6">
      <CompanyPageHeader eyebrow="Explainable AI churn prediction" title="Prediction workspace" description="Demo probabilities classify customers as Low, Medium, or High risk and expose the factors behind each score." />
      <div className="rounded-xl border border-churn-400/15 bg-churn-400/[0.055] p-4 text-xs leading-5 text-slate-400"><strong className="text-churn-300">Demo model:</strong> probabilities are deterministic sample scores. Production predictions require approved feature data and a reviewed model pipeline.</div>
      {!source.length && <CompanyPanel title="No predictions yet"><CompanyEmptyState title="No churn predictions" description="Generate predictions from the approved server-side model or add demo data." /></CompanyPanel>}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <CompanyPanel title="Customer churn probabilities" description="Sorted by highest predicted risk">
          <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Customer</th><th>Industry</th><th>Risk</th><th>Probability</th><th></th></tr></thead><tbody>{sorted.map((customer) => <tr key={customer.id} className={`border-b border-white/[0.05] text-xs text-slate-300 last:border-0 ${selected?.id === customer.id ? 'bg-churn-400/[0.045]' : ''}`}><td className="px-5 py-4"><strong className="block text-slate-100">{customer.name}</strong><small className="text-slate-500">{customer.companyName}</small></td><td>{customer.industry}</td><td><CompanyRiskBadge risk={customer.churnRisk} /></td><td>{Math.round(customer.churnProbability * 100)}%</td><td><button type="button" onClick={() => setSelectedId(customer.id)} className="text-[10px] font-bold text-churn-300">Explain</button></td></tr>)}</tbody></table></div>
        </CompanyPanel>
        {selected && <CompanyPanel title="Prediction explanation" description={`Explainable result for ${selected.name}`}>
          <div className="p-5">
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5"><div><p className="text-[10px] uppercase tracking-wider text-slate-500">Churn probability</p><strong className="mt-2 block text-4xl text-white">{Math.round(selected.churnProbability * 100)}%</strong></div><CompanyRiskBadge risk={selected.churnRisk} /></div>
            <div className="mt-5 grid gap-3">{selected.factors.map((factor, index) => <div key={factor} className="flex gap-3 rounded-xl border border-white/[0.07] p-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-churn-400/10 text-churn-300"><Sparkles size={14} /></span><div><strong className="text-xs text-slate-200">{factor}</strong><p className="mt-1 text-[10px] leading-4 text-slate-500">Impact factor {index + 1} · Review with the latest customer activity.</p></div></div>)}</div>
          </div>
        </CompanyPanel>}
      </div>
    </div>
  );
}
