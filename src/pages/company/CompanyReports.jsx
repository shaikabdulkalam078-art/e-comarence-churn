import { useState } from 'react';
import { Download, FileDown, Save } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { companyMonthlyTrend } from '../../data/companyDemoData.js';
import { CompanyPageHeader, CompanyPanel } from '../../components/company/CompanyComponents.jsx';
import { downloadCsv } from '../../utils/downloadCsv.js';
import { getCompanyMetrics } from '../../utils/companyUtils.js';

const snapshotStorageKey = 'churniqCompanyReportSnapshots';

function readSnapshots() {
  try {
    const snapshots = JSON.parse(localStorage.getItem(snapshotStorageKey) || '[]');
    return Array.isArray(snapshots) ? snapshots : [];
  } catch {
    return [];
  }
}

export default function CompanyReports() {
  const {
    customers, dashboardMetrics, liveMode, reportSnapshots,
    saveReportSnapshot, dataError,
  } = useOutletContext();
  const [snapshots, setSnapshots] = useState(readSnapshots);
  const [snapshotError, setSnapshotError] = useState('');
  const metrics = dashboardMetrics || getCompanyMetrics(customers);
  const staticRows = companyMonthlyTrend.map((item) => ({
    month: item.month,
    retained_percent: item.retained,
    churn_percent: 100 - item.retained,
    revenue_inr: item.revenue,
  }));
  const liveLatest = liveMode ? reportSnapshots[0] : null;
  const reportRows = liveMode
    ? (liveLatest?.monthlyRows || [])
    : staticRows;

  const download = (name, rows) => downloadCsv(name, rows);
  const saveSnapshot = async () => {
    if (liveMode) {
      const saved = await saveReportSnapshot({
        reportType: 'combined',
        metrics,
        monthlyRows: staticRows,
      });
      if (!saved) setSnapshotError(dataError || 'Could not save the report snapshot.');
      else setSnapshotError('');
      return;
    }
    try {
      const snapshot = {
        id: `REPORT-${Date.now()}`,
        createdAt: new Date().toISOString(),
        metrics,
        monthlyRows: reportRows,
      };
      const nextSnapshots = [snapshot, ...snapshots].slice(0, 20);
      localStorage.setItem(snapshotStorageKey, JSON.stringify(nextSnapshots));
      setSnapshots(nextSnapshots);
      setSnapshotError('');
    } catch (error) {
      setSnapshotError(`Could not save the report snapshot: ${error.message}`);
    }
  };
  const latestSnapshot = liveMode ? liveLatest : snapshots[0];

  return (
    <div className="grid gap-6">
      <CompanyPageHeader
        eyebrow="Reports"
        title="Customer reports"
        description="Download monthly churn, retention, and revenue reports as CSV."
        actions={<button type="button" onClick={saveSnapshot} className="flex items-center gap-2 rounded-xl border border-churn-400/20 bg-churn-400/10 px-4 py-3 text-xs font-bold text-churn-300"><Save size={15} /> Save snapshot</button>}
      />
      {(snapshotError || (liveMode && dataError)) && <p role="alert" className="rounded-xl border border-red-300/20 bg-red-300/10 p-3 text-xs text-red-200">{snapshotError || dataError}</p>}
      {latestSnapshot && <p role="status" className="rounded-xl border border-churn-400/20 bg-churn-400/[0.055] px-4 py-3 text-xs text-slate-400">Latest local snapshot saved at {new Date(latestSnapshot.createdAt).toLocaleString('en-IN')}.</p>}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          ['Monthly churn report', `${metrics.churnRate.toFixed(1)}% current churn`, 'monthly-churn.csv', reportRows.map((row) => ({ month: row.month, churn_percent: row.churn_percent }))],
          ['Customer retention report', `${metrics.retentionRate.toFixed(1)}% current retention`, 'customer-retention.csv', reportRows.map((row) => ({ month: row.month, retained_percent: row.retained_percent }))],
          ['Revenue report', `₹${metrics.monthlyRevenue.toLocaleString('en-IN')} monthly`, 'revenue.csv', reportRows.map((row) => ({ month: row.month, revenue_inr: row.revenue_inr }))],
        ].map(([title, note, filename, rows]) => <article key={title} className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-churn-400/10 text-churn-300"><FileDown size={18} /></span><h2 className="mt-4 text-sm font-semibold text-white">{title}</h2><p className="mt-2 text-xs text-slate-500">{note}</p><button type="button" onClick={() => download(filename, rows)} className="mt-5 flex items-center gap-2 text-[10px] font-bold text-churn-300"><Download size={14} /> Download CSV</button></article>)}
      </div>
      <CompanyPanel title="Monthly report preview" description="The CSV download uses the same monthly data shown below">
        {liveMode && reportRows.length === 0 ? (
          <div className="grid min-h-44 place-items-center p-6 text-center text-xs text-slate-500">No report snapshot has been saved for this Company yet.</div>
        ) : (
          <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="border-b border-white/[0.07] text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Month</th><th>Retained</th><th>Churn</th><th>Revenue</th></tr></thead><tbody>{reportRows.map((row) => <tr key={row.month} className="border-b border-white/[0.05] text-xs text-slate-300 last:border-0"><td className="px-5 py-4 font-medium text-slate-100">{row.month}</td><td>{row.retained_percent}%</td><td>{row.churn_percent}%</td><td>₹{row.revenue_inr.toLocaleString('en-IN')}</td></tr>)}</tbody></table></div>
        )}
      </CompanyPanel>
    </div>
  );
}
