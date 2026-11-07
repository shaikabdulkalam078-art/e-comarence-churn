import { useMemo, useState } from 'react';
import { ArrowLeft, BadgePercent, Check, Clipboard, FileText, Search, ShoppingBag, Sparkles, UserRound } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Link, useOutletContext } from 'react-router-dom';
import { getRetailCustomerProfile } from '../../lib/retailMarket.js';
import { demoModeLabel, getDemoCustomer } from '../../data/marketDemoData.js';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);
const dateTime = (value) => value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Not recorded';
const daysSince = (value) => value ? Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86400000)) : null;
const MAX_DISCOUNT = Math.max(1, Number(import.meta.env.VITE_MARKET_MAX_DISCOUNT_AMOUNT) || 250);

function getCategory(visits, lastPurchase, registeredAt) {
  const days = daysSince(lastPurchase);
  if (days === null) {
    const registrationAge = daysSince(registeredAt);
    return registrationAge !== null && registrationAge <= 30 ? 'New' : 'Inactive';
  }
  if (days > 30) return 'Inactive';
  if (visits <= 1) return 'New';
  if (visits >= 8) return 'Loyal';
  return 'Regular';
}

function offerFor(days) {
  if (days === null) return { code: 'RETURN5', percent: 5, reason: 'A purchase has not been recorded yet.', minimum: 500 };
  if (days <= 7) return { code: 'LOYAL10', percent: 10, reason: 'A recent visit makes a small loyalty reward a relevant option.', minimum: 800 };
  if (days <= 15) return { code: 'RETURN5', percent: 5, reason: 'A small return-visit coupon may encourage another visit.', minimum: 500 };
  if (days <= 30) return { code: 'COMEBACK15', percent: 15, reason: 'A stronger comeback offer may be worth considering.', minimum: 700 };
  return { code: 'COMEBACK15', percent: 15, reason: 'This example win-back offer is based on the time since the last recorded purchase.', minimum: 700 };
}

function churnSignal(days) {
  if (days === null) return { label: 'New profile · no purchase data', level: 'new' };
  if (days > 60) return { label: 'Higher return gap', level: 'inactive' };
  if (days > 30) return { label: 'Growing return gap', level: 'new' };
  return { label: 'Recently active', level: 'loyal' };
}

function Bill({ customer, purchase, onClose }) {
  return (
    <div className="ci-modal-backdrop" role="presentation" onClick={onClose}>
      <section className="ci-bill" role="dialog" aria-modal="true" aria-label="Purchase bill" onClick={(event) => event.stopPropagation()}>
        <div className="ci-bill-header"><span>CHURNIQ MARKET</span><strong>Purchase bill</strong></div>
        <div className="ci-bill-meta"><span>Bill number<strong>{purchase.receipt_number}</strong></span><span>Customer ID<strong>{customer.customer_code}</strong></span><span>Date<strong>{dateTime(purchase.purchased_at)}</strong></span></div>
        <div className="ci-bill-lines"><div className="ci-bill-row ci-bill-columns"><span>Product</span><span>Qty</span><span>Unit price</span><span>Total</span></div>
          {purchase.items.map((item) => <div className="ci-bill-row" key={item.id || item.product_name}><span>{item.product_name}</span><span>{item.quantity}</span><span>{money(item.unit_price)}</span><span>{money(item.quantity * item.unit_price)}</span></div>)}
        </div>
        <div className="ci-bill-totals"><span>Subtotal <strong>{money(purchase.subtotal)}</strong></span><span>Discount <strong>− {money(purchase.discount_amount)}</strong></span><span className="ci-bill-final">Final amount <strong>{money(purchase.final_amount)}</strong></span></div>
        <div className="ci-bill-actions"><button className="ci-button ci-button-primary" onClick={() => window.print()}><FileText size={16} /> Print bill</button><button className="ci-button" onClick={onClose}>Close</button></div>
      </section>
    </div>
  );
}

export default function CustomerLookupPage() {
  const { marketId, supabaseReady, user } = useOutletContext();
  const [query, setQuery] = useState('');
  const [customer, setCustomer] = useState(null);
  const [source, setSource] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bill, setBill] = useState(null);
  const [offerStatus, setOfferStatus] = useState('Draft');
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const totalSpent = useMemo(() => customer?.purchases?.reduce((sum, item) => sum + Number(item.final_amount || 0), 0) || 0, [customer]);
  const lastPurchase = customer?.purchases?.[0]?.purchased_at;
  const days = daysSince(lastPurchase);
  const offer = offerFor(days);
  const churn = churnSignal(days);
  const expiryDate = new Date(Date.now() + 14 * 86400000);
  const expiryLabel = expiryDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const eligibleProduct = customer?.purchases?.[0]?.items?.[0]?.product_name || 'Eligible market products';
  const latestBill = Number(customer?.purchases?.[0]?.final_amount || 0);
  const savings = latestBill >= offer.minimum ? Math.min(latestBill * offer.percent / 100, MAX_DISCOUNT) : 0;

  const search = async (event) => {
    event.preventDefault();
    const id = query.trim();
    setError('');
    setCustomer(null);
    setSource('');
    setOfferStatus('Draft');
    if (!id) {
      setError('Enter a customer ID to search.');
      return;
    }

    let demoCustomer;
    try {
      demoCustomer = getDemoCustomer(id);
    } catch (demoError) {
      setError(demoError.message || 'Could not load local demo records.');
      return;
    }
    if (demoCustomer) {
      setCustomer(demoCustomer);
      setSource('demo');
      return;
    }
    if (!marketId || !user || !supabaseReady) {
      setError('That is not a demo ID. Sign in as authorized market staff to search real customer records.');
      return;
    }

    setLoading(true);
    try {
      const record = await getRetailCustomerProfile(marketId, id);
      setCustomer(record);
      setSource('live');
    } catch (loadError) {
      setError(loadError.code === 'PGRST116'
        ? 'No customer found with that ID in this market.'
        : `Customer search failed: ${loadError.message || 'Please try again.'}`);
    } finally {
      setLoading(false);
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(customer.customer_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not access the clipboard. Select and copy the customer ID instead.');
    }
  };

  const downloadCoupon = () => {
    const pdf = new jsPDF();
    pdf.setFillColor(12, 20, 33);
    pdf.rect(0, 0, 210, 297, 'F');
    pdf.setDrawColor(193, 159, 93);
    pdf.setLineWidth(1);
    pdf.roundedRect(18, 30, 174, 235, 5, 5);
    pdf.setTextColor(222, 192, 127);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text('CHURNIQ MARKET', 30, 52);
    pdf.setTextColor(244, 241, 233);
    pdf.setFontSize(24);
    pdf.text('A little something for you', 30, 83);
    pdf.setTextColor(222, 192, 127);
    pdf.setFontSize(34);
    pdf.text(`${offer.percent}% OFF`, 30, 119);
    pdf.setTextColor(244, 241, 233);
    pdf.setFontSize(18);
    pdf.text(offer.code, 30, 148);
    pdf.setTextColor(222, 192, 127);
    pdf.setFontSize(9);
    pdf.text('PREVIEW ONLY - NOT VALID UNTIL STAFF APPROVAL', 30, 158);
    pdf.setFontSize(11);
    pdf.setTextColor(244, 241, 233);
    pdf.text(`Customer ID: ${customer.customer_code}`, 30, 178);
    pdf.text(`Minimum purchase: INR ${offer.minimum.toFixed(2)}`, 30, 192);
    pdf.text(`Expiry: ${expiryLabel}`, 30, 206);
    pdf.setFontSize(9);
    pdf.text(`Maximum discount INR ${MAX_DISCOUNT.toFixed(2)}. Example only; staff approval and valid terms are required.`, 30, 230, { maxWidth: 145 });
    pdf.save(`churniq-${offer.code.toLowerCase()}-${customer.customer_code}.pdf`);
  };

  const markForReview = () => {
    if (!window.confirm('Create a local demo offer draft? Nothing will be saved to Supabase or sent.')) return;
    setOfferStatus('Pending Approval');
    window.alert('Offer saved as a local preview only. It has not been approved, saved to the database, or sent.');
  };

  return (
    <div className="ci-experience">
      <div className="ci-page-heading">
        <div><span className="ci-eyebrow"><Search size={14} /> CUSTOMER RECORDS</span><h2>Find a customer</h2><p>Search a demo profile or, when signed in, a real customer in your market.</p></div>
        <Link className="ci-text-link" to="/"><ArrowLeft size={15} /> Back to home</Link>
      </div>
      <form className="ci-search-panel" onSubmit={search}>
        <label htmlFor="customer-id">Customer ID</label>
        <div className="ci-search-row"><input id="customer-id" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try DEMO-1001" autoComplete="off" />
          <button type="submit" className="ci-button ci-button-primary" disabled={loading}><Search size={16} />{loading ? 'Searching…' : 'Search customer'}</button>
        </div>
        <small>Explore 500 sample profiles with IDs DEMO-1001–DEMO-1500. You can also search an exact sample customer name or phone number.</small>
        {error && <p className="ci-error" role="alert">{error}</p>}
      </form>

      {customer && (
        <div className="ci-profile-stack">
          <section className="ci-profile-card">
            <div className="ci-customer-identity"><span className="ci-avatar"><UserRound size={23} /></span><div><span className="ci-eyebrow">{source === 'demo' ? demoModeLabel : 'LIVE MARKET DATA'}</span><h3>{customer.full_name}</h3><span>{customer.customer_code} · {customer.mobile}</span></div>
              <button className="ci-button ci-copy-button" onClick={copyId}><Clipboard size={15} />{copied ? 'Copied' : 'Copy ID'}</button>
            </div>
            <div className="ci-metrics">
              <div><small>First purchase</small><strong>{dateTime(customer.purchases.at(-1)?.purchased_at)}</strong></div>
              <div><small>Most recent purchase</small><strong>{dateTime(lastPurchase)}</strong></div>
              <div><small>Total visits</small><strong>{customer.visits.length}</strong></div>
              <div><small>Total spent</small><strong>{money(totalSpent)}</strong></div>
              <div><small>Average bill</small><strong>{money(customer.purchases.length ? totalSpent / customer.purchases.length : 0)}</strong></div>
              <div><small>Days since purchase</small><strong>{days === null ? 'No purchases' : days}</strong></div>
            </div>
            <span className={`ci-category ${getCategory(customer.visits.length, lastPurchase, customer.registered_at).toLowerCase()}`}>{getCategory(customer.visits.length, lastPurchase, customer.registered_at)} customer</span>
            <span className={`ci-churn-signal ${churn.level}`}>Simple churn signal: {churn.label}</span>
          </section>

          <section className="ci-panel">
            <div className="ci-section-heading"><div><span className="ci-eyebrow"><ShoppingBag size={14} /> TRANSACTION RECORDS</span><h3>Purchase history</h3></div><span>{customer.purchases.length} bills</span></div>
            {customer.purchases.length ? <div className="ci-purchase-list">{customer.purchases.map((purchase) => <article className="ci-purchase-row" key={purchase.id}>
              <div><strong>{purchase.receipt_number}</strong><span>{dateTime(purchase.purchased_at)}</span><small>{purchase.items.map((item) => `${item.product_name} × ${item.quantity} @ ${money(item.unit_price)}`).join(' · ')}</small></div>
              <strong>{money(purchase.final_amount)}</strong><button className="ci-button ci-button-small" onClick={() => setBill(purchase)}>View bill</button>
            </article>)}</div> : <div className="ci-empty">No purchases are recorded for this customer.</div>}
          </section>

          <section className="ci-panel ci-offer-panel">
            <div className="ci-section-heading"><div><span className="ci-eyebrow"><Sparkles size={14} /> RULE-BASED EXAMPLE</span><h3>Suggested offer</h3></div><span className={`ci-status ${offerStatus.toLowerCase().replaceAll(' ', '-')}`}>Demo · {offerStatus}</span></div>
            <p className="ci-demo-note">Simple return-gap estimate based on days since the last purchase; it is not a trained prediction. Offers are examples only, not approved discounts or customer messages.</p>
            <div className="ci-offer-content"><div><span className="ci-offer-code">{offer.code}</span><h4>{offer.percent}% off eligible products</h4><p>{offer.reason}</p><small>Minimum purchase {money(offer.minimum)} · Example eligibility: {eligibleProduct} · Expires {expiryLabel} · Max discount {money(MAX_DISCOUNT)}</small></div><div className="ci-savings"><small>Estimated savings*</small><strong>{money(savings)}</strong><small>*Based on last bill; minimum purchase must be met</small></div></div>
            <div className="ci-offer-actions"><button className="ci-button ci-button-primary" onClick={markForReview}><BadgePercent size={15} />Create Offer</button><button className="ci-button" onClick={() => setPreviewOpen((open) => !open)}>Preview Coupon</button><button className="ci-button" onClick={downloadCoupon}>Download coupon PDF</button><button className="ci-button" onClick={() => { if (window.confirm('Mark this demo preview as approved? This does not approve or send a real offer.')) setOfferStatus('Approved'); }} disabled={offerStatus !== 'Pending Approval'}><Check size={15} />Approve Offer</button><button className="ci-button ci-button-danger" onClick={() => { if (window.confirm('Reject this demo offer preview?')) setOfferStatus('Rejected'); }}>Reject Offer</button></div>
            {previewOpen && <div className="ci-coupon-preview"><span>CHURNIQ MARKET · DEMO COUPON PREVIEW</span><strong>{offer.percent}% OFF</strong><b>{offer.code}</b><small>PREVIEW ONLY · NOT VALID UNTIL STAFF APPROVAL</small><small>Customer {customer.customer_code} · Minimum purchase {money(offer.minimum)} · Max discount {money(MAX_DISCOUNT)}</small><small>Expires {expiryLabel} · Eligible: {eligibleProduct}</small></div>}
            <p className="ci-whatsapp-note">WhatsApp is not connected. Coupons are downloaded only; nothing is sent.</p>
          </section>
        </div>
      )}
      {bill && <Bill customer={customer} purchase={bill} onClose={() => setBill(null)} />}
    </div>
  );
}
