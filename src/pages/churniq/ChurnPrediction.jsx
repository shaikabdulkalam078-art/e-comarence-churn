import { useMemo, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, BadgeAlert, CheckCircle2, Clock3, Gauge, Info, ShoppingBag, Sparkles } from 'lucide-react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { assessChurnRisk } from '../../utils/churniqRisk.js';

const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);

export default function ChurnPrediction() {
  const { customers } = useOutletContext();
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState(params.get('customer') || '');
  const [customer, setCustomer] = useState(() => customers.find((item) => item.customer_code === params.get('customer')) || null);
  const [error, setError] = useState('');
  const assessment = useMemo(() => customer ? assessChurnRisk(customer) : null, [customer]);
  const runAnalysis = (event) => {
    event.preventDefault();
    const match = customers.find((item) => item.customer_code.toLowerCase() === selectedId.trim().toLowerCase());
    if (!match) {
      setCustomer(null);
      setError('Choose a customer ID from the sample list.');
      return;
    }
    setError('');
    setCustomer(match);
  };

  return <div className="cq-content">
    <Link to="/supermarket" className="cq-back-link"><ArrowLeft size={15} /> Supermarket home</Link>
    <div className="cq-page-heading"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> EXPLAINABLE CUSTOMER SIGNALS</div><h1>Understand the return gap.</h1><p>Explore an understandable rule-based churn estimate for a sample customer.</p></div><span className="cq-page-heading-icon"><Sparkles size={21} /></span></div>
    <div className="cq-demo-banner cq-demo-banner-warning"><span><Info size={16} /></span><div><strong>DEMO PREDICTION MODE · NOT MACHINE LEARNING</strong><small>This is transparent rule-based example logic, not a trained model and not a production prediction.</small></div></div>
    <form className="cq-analysis-picker" onSubmit={runAnalysis}><label htmlFor="cq-risk-customer">Select a sample customer</label><div><select id="cq-risk-customer" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Choose customer ID</option>{customers.slice(0, 100).map((item) => <option key={item.customer_code} value={item.customer_code}>{item.customer_code} · {item.full_name}</option>)}</select><button className="cq-primary-button" type="submit"><Activity size={16} /> Analyse customer</button></div>{error && <p className="cq-form-error" role="alert">{error}</p>}</form>
    {assessment && customer && <div className="cq-risk-layout">
      <section className={`cq-risk-result risk-${assessment.level.toLowerCase()}`}>
        <div className="cq-risk-result-top"><span className="cq-result-customer"><span className="cq-customer-avatar"><Gauge size={19} /></span><span><small>CUSTOMER</small><strong>{customer.full_name}</strong><em>{customer.customer_code}</em></span></span><span className="cq-demo-label">RULE-BASED DEMO</span></div>
        <div className="cq-risk-main"><div><span className="cq-eyebrow">CHURN RISK CLASSIFICATION</span><h2>{assessment.level}<span> RISK</span></h2><p>{assessment.level === 'High' ? 'A return visit may be less likely without a thoughtful reason to come back.' : assessment.level === 'Medium' ? 'There are some signals worth keeping an eye on.' : 'Recent behaviour looks relatively steady in this simple demo.'}</p></div><div className="cq-score-ring" style={{ '--score': `${assessment.score}%` }}><span><strong>{assessment.score}</strong><small>DEMO SCORE</small></span></div></div>
        <div className="cq-score-scale"><span>LOW</span><div><i style={{ left: `${assessment.score}%` }} /></div><span>HIGH</span></div>
        <div className="cq-risk-footnote"><Info size={14} /> A heuristic estimate based on visit and purchase recency, history depth, and simple purchase-frequency change.</div>
      </section>
      <div className="cq-risk-side">
        <section className="cq-data-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow"><Activity size={14} /> BEHAVIOUR SNAPSHOT</span><h2>Signals considered</h2></div></div><div className="cq-signal-list"><div><Clock3 size={16} /><span>Days since last purchase</span><strong>{assessment.daysSinceLastPurchase ?? 'No history'}</strong></div><div><ShoppingBag size={16} /><span>Recorded purchases</span><strong>{assessment.purchaseCount}</strong></div><div><Activity size={16} /><span>Visits on record</span><strong>{assessment.visitCount}</strong></div><div><Gauge size={16} /><span>Average bill value</span><strong>{money(assessment.averageBill)}</strong></div><div><Sparkles size={16} /><span>Recent vs previous 30 days</span><strong>{assessment.newestWindowPurchases} / {assessment.previousWindowPurchases}</strong></div></div></section>
        <section className="cq-data-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow"><BadgeAlert size={14} /> WHY THIS RESULT?</span><h2>Plain-language reasons</h2></div></div><ul className="cq-reasons">{assessment.reasons.map((reason) => <li key={reason}><span><CheckCircle2 size={14} /></span>{reason}</li>)}</ul></section>
      </div>
      <section className="cq-retain-action"><span className="cq-retain-icon"><Sparkles size={19} /></span><div><span className="cq-eyebrow">SUGGESTED RETENTION ACTION</span><h3>{assessment.action}</h3><p>Human review is important. This recommendation is a demo suggestion, not an instruction to contact the customer.</p></div><Link to={`/supermarket/offers?customer=${encodeURIComponent(customer.customer_code)}`} className="cq-secondary-button">Explore offers <ArrowRight size={14} /></Link></section>
    </div>}
  </div>;
}
