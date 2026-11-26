import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Download, FileText, Search, ShoppingBag, UserRound } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Link, useSearchParams } from 'react-router-dom';
import { getCustomerByCode } from '../../data/churniqDemoStore.js';
import { assessChurnRisk } from '../../utils/churniqRisk.js';

const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);
const fullDate = (date) => date ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(date)) : 'Not recorded';
const daysSince = (date) => date ? Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86400000)) : null;

function downloadBill(customer, purchase) {
  const pdf = new jsPDF();
  pdf.setFillColor(8, 17, 25);
  pdf.rect(0, 0, 210, 297, 'F');
  pdf.setTextColor(222, 190, 122);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text('CHURNIQ MARKET', 18, 24);
  pdf.setTextColor(239, 242, 238);
  pdf.setFontSize(10);
  pdf.text('DEMO PURCHASE BILL · SAMPLE DATA', 18, 33);
  pdf.setDrawColor(53, 70, 76);
  pdf.line(18, 41, 192, 41);
  pdf.setFontSize(11);
  pdf.text(`Customer: ${customer.customer_code} · ${customer.full_name}`, 18, 54);
  pdf.text(`Bill: ${purchase.receipt_number}`, 18, 64);
  pdf.text(`Purchase date: ${fullDate(purchase.purchased_at)}`, 18, 74);
  let y = 93;
  pdf.setTextColor(222, 190, 122);
  pdf.text('PRODUCT', 18, y);
  pdf.text('QTY', 112, y);
  pdf.text('UNIT PRICE', 132, y);
  pdf.text('TOTAL', 176, y);
  y += 9;
  pdf.setTextColor(239, 242, 238);
  for (const item of purchase.items || []) {
    pdf.text(String(item.product_name).slice(0, 32), 18, y);
    pdf.text(String(item.quantity), 112, y);
    pdf.text(money(item.unit_price), 132, y);
    pdf.text(money(item.quantity * item.unit_price), 176, y);
    y += 9;
    if (y > 245) break;
  }
  y += 8;
  pdf.line(18, y, 192, y);
  pdf.text(`Subtotal: ${money(purchase.subtotal)}`, 135, y + 11);
  pdf.text(`Discount: - ${money(purchase.discount_amount)}`, 135, y + 21);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(222, 190, 122);
  pdf.text(`Final amount: ${money(purchase.final_amount)}`, 124, y + 34);
  pdf.save(`${purchase.receipt_number}.pdf`);
}

function BillModal({ customer, purchase, onClose }) {
  return <div className="cq-modal-backdrop" role="presentation" onClick={onClose}>
    <section className="cq-bill-modal" role="dialog" aria-modal="true" aria-label="Purchase bill" onClick={(event) => event.stopPropagation()}>
      <div className="cq-bill-head"><span className="cq-brand-mark"><ShoppingBag size={17} /></span><div><strong>CHURNIQ MARKET</strong><small>DEMO PURCHASE BILL</small></div><button type="button" onClick={onClose} aria-label="Close bill">×</button></div>
      <div className="cq-bill-meta"><span>Customer<strong>{customer.customer_code}</strong></span><span>Bill number<strong>{purchase.receipt_number}</strong></span><span>Purchase date<strong>{fullDate(purchase.purchased_at)}</strong></span></div>
      <div className="cq-bill-items"><div className="cq-bill-row header"><span>Product</span><span>Qty</span><span>Unit price</span><span>Total</span></div>{(purchase.items || []).map((item, index) => <div className="cq-bill-row" key={`${item.product_name}-${index}`}><span>{item.product_name}</span><span>{item.quantity}</span><span>{money(item.unit_price)}</span><span>{money(item.quantity * item.unit_price)}</span></div>)}</div>
      <div className="cq-bill-totals"><span>Subtotal<strong>{money(purchase.subtotal)}</strong></span><span>Discount<strong>− {money(purchase.discount_amount)}</strong></span><span className="final">Final amount<strong>{money(purchase.final_amount)}</strong></span></div>
      <div className="cq-bill-actions"><button className="cq-secondary-button" onClick={() => window.print()}><FileText size={15} /> Print bill</button><button className="cq-primary-button" onClick={() => downloadBill(customer, purchase)}><Download size={15} /> Download PDF</button></div>
    </section>
  </div>;
}

export default function CustomerSearch() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('id') || '');
  const [customer, setCustomer] = useState(null);
  const [error, setError] = useState('');
  const [bill, setBill] = useState(null);
  const [searched, setSearched] = useState(false);
  useEffect(() => {
    const id = searchParams.get('id');
    if (!id) return;
    setQuery(id);
    setSearched(true);
    try {
      const result = getCustomerByCode(id);
      setCustomer(result);
      setError(result ? '' : 'No matching sample customer was found. Check the ID and try again.');
    } catch (searchError) {
      setCustomer(null);
      setError(searchError.message || 'Could not load demo customer data.');
    }
  }, [searchParams]);
  const search = (event) => {
    event.preventDefault();
    setSearched(true);
    setError('');
    setCustomer(null);
    if (!query.trim()) return setError('Enter a customer ID to search.');
    try {
      const result = getCustomerByCode(query);
      if (!result) return setError('No matching sample customer was found. Check the ID and try again.');
      setCustomer(result);
    } catch (searchError) {
      setError(searchError.message || 'Could not load demo customer data.');
    }
  };
  const totalSpent = customer?.purchases.reduce((sum, purchase) => sum + Number(purchase.final_amount || 0), 0) || 0;
  const recentPurchase = customer?.purchases[0];
  const risk = customer ? assessChurnRisk(customer) : null;

  return <div className="cq-content">
    <Link to="/supermarket" className="cq-back-link"><ArrowLeft size={15} /> Supermarket home</Link>
    <div className="cq-page-heading"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> CUSTOMER DIRECTORY</div><h1>Find an existing customer.</h1><p>Search sample records by their customer ID to see profile details and bills.</p></div><span className="cq-page-heading-icon"><Search size={21} /></span></div>
    <form className="cq-search-panel" onSubmit={search}><label htmlFor="cq-customer-search">Customer ID</label><div className="cq-search-controls"><div className="cq-search-input"><Search size={17} /><input id="cq-customer-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try DEMO-1001 or MKT-1001" autoComplete="off" /></div><button className="cq-primary-button" type="submit"><Search size={16} /> Search customer</button></div><div className="cq-sample-ids"><span>TRY A SAMPLE</span>{['DEMO-1001', 'DEMO-1002', 'DEMO-1003'].map((id) => <button key={id} type="button" onClick={() => { setQuery(id); setError(''); setSearched(true); try { setCustomer(getCustomerByCode(id)); } catch (searchError) { setCustomer(null); setError(searchError.message || 'Could not load demo customer data.'); } }}>{id}</button>)}</div>{error && <p className="cq-form-error" role="alert">{error}</p>}</form>
    {customer && <div className="cq-customer-results">
      <section className="cq-profile-card">
        <div className="cq-profile-top"><div className="cq-customer-identity"><span className="cq-customer-avatar"><UserRound size={21} /></span><div><span className="cq-eyebrow">{customer.is_local_demo ? 'LOCAL DEMO CUSTOMER' : 'FICTIONAL SAMPLE CUSTOMER'}</span><h2>{customer.full_name}</h2><span className="cq-profile-id">{customer.customer_code} <i /> {customer.mobile}</span></div></div><span className={`cq-risk-chip ${risk.level.toLowerCase()}`}>{risk.level} RISK · DEMO</span></div>
        <div className="cq-metrics-grid">
          <div><small>First purchase</small><strong>{fullDate(customer.purchases.at(-1)?.purchased_at)}</strong></div>
          <div><small>Last purchase</small><strong>{fullDate(recentPurchase?.purchased_at)}</strong></div>
          <div><small>Total visits</small><strong>{customer.visits.length}<small> visits</small></strong></div>
          <div><small>Total spent</small><strong>{money(totalSpent)}</strong></div>
          <div><small>Average bill value</small><strong>{money(customer.purchases.length ? totalSpent / customer.purchases.length : 0)}</strong></div>
          <div><small>Days since last purchase</small><strong>{daysSince(recentPurchase?.purchased_at) ?? '—'}{recentPurchase && <small> days</small>}</strong></div>
        </div>
        <div className="cq-profile-footer"><span><CalendarDays size={14} /> Customer since {fullDate(customer.registered_at)}</span><Link to={`/supermarket/churn?customer=${encodeURIComponent(customer.customer_code)}`}>View churn assessment <ArrowRight size={14} /></Link></div>
      </section>
      <section className="cq-data-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow"><ShoppingBag size={14} /> CUSTOMER PURCHASES</span><h2>Purchase history</h2></div><span className="cq-count-chip">{customer.purchases.length} bills</span></div>
        {customer.purchases.length ? <div className="cq-purchase-list">{customer.purchases.map((purchase) => <article className="cq-purchase-card" key={purchase.id}><div className="cq-purchase-main"><span className="cq-purchase-icon"><FileText size={17} /></span><div><strong>{purchase.receipt_number}</strong><small>{fullDate(purchase.purchased_at)} · {(purchase.items || []).length} products</small><span className="cq-purchase-products">{(purchase.items || []).map((item) => `${item.product_name} × ${item.quantity} @ ${money(item.unit_price)}`).join(' · ')}</span></div></div><div className="cq-purchase-total"><strong>{money(purchase.final_amount)}</strong><button className="cq-secondary-button" onClick={() => setBill(purchase)}>View bill</button></div></article>)}</div> : <div className="cq-empty-state"><ShoppingBag size={20} /><strong>No purchase records yet</strong><p>This local demo profile has no sample bills.</p></div>}
      </section>
    </div>}
    {searched && !customer && !error && <div className="cq-empty-state"><Search size={21} /><strong>No customer selected</strong><p>Enter a sample ID to search.</p></div>}
    {bill && customer && <BillModal customer={customer} purchase={bill} onClose={() => setBill(null)} />}
  </div>;
}
