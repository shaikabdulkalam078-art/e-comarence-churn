import { AlertTriangle, X } from 'lucide-react';

export function CompanyPageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="company-fade flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.19em] text-churn-400">{eyebrow}</p>
        <h1 className="company-heading mt-2 text-4xl font-semibold text-white sm:text-[42px]">{title}</h1>
        {description && <p className="mt-3 max-w-3xl text-[15px] leading-7 text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function CompanyKpiCard({ label, value, note, icon: Icon, tone = 'green' }) {
  const tones = {
    green: 'border-churn-400/20 bg-churn-400/10 text-churn-300',
    gold: 'border-amber-300/20 bg-amber-300/10 text-amber-200',
    red: 'border-red-300/20 bg-red-300/10 text-red-200',
    blue: 'border-sky-300/20 bg-sky-300/10 text-sky-200',
  };
  return (
    <article className="company-kpi company-fade rounded-2xl border border-white/10 p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-slate-400">{label}</span>
        {Icon && <span className={`grid h-9 w-9 place-items-center rounded-xl border ${tones[tone]}`}><Icon size={17} /></span>}
      </div>
      <strong className="company-heading mt-4 block text-[29px] font-semibold text-white">{value}</strong>
      {note && <p className="mt-2 text-[12px] text-slate-500">{note}</p>}
    </article>
  );
}

export function CompanyRiskBadge({ risk }) {
  const styles = {
    High: 'border-red-300/20 bg-red-300/10 text-red-200',
    Medium: 'border-amber-300/20 bg-amber-300/10 text-amber-200',
    Low: 'border-churn-400/20 bg-churn-400/10 text-churn-300',
  };
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${styles[risk] || styles.Low}`}>{risk}</span>;
}

export function CompanyPanel({ title, description, action, children, className = '' }) {
  return (
    <section className={`company-panel company-fade rounded-2xl border border-white/10 ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4">
          <div><h2 className="company-heading text-[15px] font-semibold text-white">{title}</h2>{description && <p className="mt-1 text-[12px] text-slate-500">{description}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function CompanyEmptyState({ title, description }) {
  return (
    <div className="grid min-h-44 place-items-center px-6 text-center">
      <div><AlertTriangle className="mx-auto text-slate-600" size={22} /><h3 className="mt-3 text-sm font-semibold text-slate-300">{title}</h3><p className="mt-1 text-xs text-slate-500">{description}</p></div>
    </div>
  );
}

export function CompanyModal({ title, description, onClose, children }) {
  return (
    <div className="company-modal-shell fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" className="company-modal-panel w-full max-w-xl rounded-2xl border border-white/10 bg-churn-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div><h2 className="text-lg font-semibold text-white">{title}</h2>{description && <p className="mt-1 text-xs text-slate-400">{description}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white"><X size={17} /></button>
        </div>
        <div className="company-modal-body mt-5">{children}</div>
      </section>
    </div>
  );
}
