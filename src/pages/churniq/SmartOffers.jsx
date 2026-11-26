import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BadgePercent, Check, Clock3, Download, Eye, Info, Leaf, ShieldCheck, Sparkles, X } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { assessChurnRisk } from '../../utils/churniqRisk.js';

const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);
const expiry = () => new Date(Date.now() + 14 * 86_400_000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const templates = {
  RETURN5: { code: 'RETURN5', percent: 5, minimum: 500, reason: 'A small return-visit reward can make the next shop feel worthwhile.' },
  LOYAL10: { code: 'LOYAL10', percent: 10, minimum: 800, reason: 'Recognize a regular shopper with a thank-you offer.' },
  COMEBACK15: { code: 'COMEBACK15', percent: 15, minimum: 700, reason: 'A thoughtful comeback offer may encourage another visit.' },
};
const suggestedTemplate = (customer) => {
  const level = customer ? assessChurnRisk(customer).level : 'Medium';
  return level === 'High' ? 'COMEBACK15' : level === 'Low' ? 'LOYAL10' : 'RETURN5';
};

function CouponCard({ offer, template, customer }) {
  return <div className="cq-coupon-card">
    <div className="cq-coupon-top"><span><Leaf size={14} /> CHURNIQ MARKET</span><span>DEMO COUPON</span></div>
    <div className="cq-coupon-copy"><small>JUST FOR YOU</small><strong>{offer?.percent ?? template.percent}%<i> OFF</i></strong><b>{offer?.code || template.code}</b><p>{customer ? `${customer.full_name}, we thought you might like this.` : 'A sample offer for a little something extra on your next shop.'}</p></div>
    <div className="cq-coupon-perforation" />
    <div className="cq-coupon-bottom"><span>MINIMUM SPEND <strong>{money(offer?.minimum ?? template.minimum)}</strong></span><span>EXPIRES <strong>{offer?.expiresAt ?? expiry()}</strong></span></div>
    <div className="cq-coupon-watermark">PREVIEW ONLY · NOT REDEEMABLE</div>
  </div>;
}

function couponPdf(offer, customer) {
  const pdf = new jsPDF();
  pdf.setFillColor(8, 17, 25);
  pdf.rect(0, 0, 210, 297, 'F');
  pdf.setDrawColor(73, 113, 96);
  pdf.setLineWidth(0.7);
  pdf.roundedRect(17, 22, 176, 250, 6, 6);
  pdf.setTextColor(222, 190, 122);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(15);
  pdf.text('CHURNIQ MARKET', 30, 45);
  pdf.setFontSize(9);
  pdf.setTextColor(159, 177, 166);
  pdf.text('A PERSONALIZED DEMO COUPON', 30, 55);
  pdf.setTextColor(238, 241, 230);
  pdf.setFontSize(23);
  pdf.text('A little something for you', 30, 84);
  pdf.setFontSize(40);
  pdf.setTextColor(103, 202, 164);
  pdf.text(`${offer.percent}% OFF`, 30, 126);
  pdf.setFontSize(18);
  pdf.setTextColor(222, 190, 122);
  pdf.text(offer.code, 30, 151);
  pdf.setFontSize(10);
  pdf.setTextColor(238, 241, 230);
  pdf.text(`Customer: ${customer.customer_code} · ${customer.full_name}`, 30, 178);
  pdf.text(`Minimum purchase: ${money(offer.minimum)}`, 30, 191);
  pdf.text(`Eligible products: ${offer.eligibleProducts}`, 30, 204, { maxWidth: 150 });
  pdf.text(`Valid until: ${offer.expiresAt}`, 30, 220);
  pdf.setFontSize(9);
  pdf.setTextColor(235, 169, 130);
  pdf.text('DEMO PREVIEW · NOT VALID FOR REDEMPTION · NO MESSAGE SENT', 30, 251);
  pdf.save(`${offer.code.toLowerCase()}-${customer.customer_code}-demo.pdf`);
}

export default function SmartOffers() {
  const { customers, offers, updateOffers } = useOutletContext();
  const [params] = useSearchParams();
  const initialCustomer = customers.find((item) => item.customer_code === params.get('customer'));
  const [customerId, setCustomerId] = useState(initialCustomer?.customer_code || '');
  const [templateCode, setTemplateCode] = useState(() => suggestedTemplate(initialCustomer));
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const customer = customers.find((item) => item.customer_code === customerId);
  const risk = useMemo(() => customer ? assessChurnRisk(customer) : null, [customer]);
  const suggestedCode = suggestedTemplate(customer);
  const template = templates[templateCode];
  const chosenOffer = offers.find((offer) => offer.id === selectedOfferId);
  const previewOffer = chosenOffer || (customer ? { ...template, minimum: template.minimum, expiresAt: expiry(), eligibleProducts: customer.purchases[0]?.items?.[0]?.product_name || 'Eligible supermarket products', status: 'Preview only' } : null);

  const createOffer = () => {
    setNotice('');
    setError('');
    if (!customer) return setError('Select a sample customer before creating an offer.');
    const preset = templates[templateCode];
    const next = {
      id: `demo-offer-${Date.now()}`,
      customer_code: customer.customer_code,
      customer_name: customer.full_name,
      code: preset.code,
      percent: preset.percent,
      minimum: preset.minimum,
      reason: preset.reason,
      eligibleProducts: customer.purchases[0]?.items?.[0]?.product_name || 'Eligible supermarket products',
      expiresAt: expiry(),
      status: 'Pending review',
      createdAt: new Date().toISOString(),
    };
    if (!updateOffers([next, ...offers])) return setError('The demo offer could not be saved to browser storage.');
    setSelectedOfferId(next.id);
    setPreviewOpen(true);
    setNotice(`${next.code} created as a local demo offer draft. It has not been approved or sent.`);
  };

  const updateStatus = (status) => {
    if (!chosenOffer) return setError('Create or select a demo offer first.');
    if (chosenOffer.status !== 'Pending review') return setError('Only a pending demo draft can be approved or rejected.');
    if (!updateOffers(offers.map((offer) => offer.id === chosenOffer.id ? { ...offer, status, reviewedAt: new Date().toISOString() } : offer))) return setError('The offer status could not be saved to browser storage.');
    setNotice(`Demo offer marked ${status.toLowerCase()}. No customer message was sent.`);
    setError('');
  };

  return <div className="cq-content">
    <Link to="/supermarket" className="cq-back-link"><ArrowLeft size={15} /> Supermarket home</Link>
    <div className="cq-page-heading"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> THOUGHTFUL RETENTION</div><h1>A good reason to return.</h1><p>Prepare, preview, and review sample offers—without sending anything to customers.</p></div><span className="cq-page-heading-icon"><BadgePercent size={21} /></span></div>
    <div className="cq-demo-banner cq-demo-banner-warning"><span><ShieldCheck size={16} /></span><div><strong>LOCAL DEMO OFFERS · NO MESSAGES SENT</strong><small>Approval state is saved in this browser only. Coupon downloads are labeled as previews and are not redeemable.</small></div></div>
    <div className="cq-offers-layout">
      <section className="cq-form-card cq-offer-builder">
        <div className="cq-form-card-heading"><span className="cq-step-number"><Sparkles size={16} /></span><div><h2>Offer builder</h2><p>Choose a customer and prepare a review draft.</p></div></div>
        <label className="cq-field">Sample customer<select value={customerId} onChange={(event) => { const selectedCustomer = customers.find((item) => item.customer_code === event.target.value); setCustomerId(event.target.value); setTemplateCode(suggestedTemplate(selectedCustomer)); setError(''); setSelectedOfferId(''); }}><option value="">Select a customer</option>{customers.slice(0, 100).map((item) => <option key={item.customer_code} value={item.customer_code}>{item.customer_code} · {item.full_name}</option>)}</select></label>
        {customer && risk && <div className="cq-offer-customer-note"><span className={`cq-risk-chip ${risk.level.toLowerCase()}`}>{risk.level} risk · demo</span><span>{customer.full_name} · {customer.customer_code}</span></div>}
        <label className="cq-field">Coupon template<select value={templateCode} onChange={(event) => { setTemplateCode(event.target.value); setSelectedOfferId(''); }}><option value="RETURN5">RETURN5 · 5% off · return visit</option><option value="LOYAL10">LOYAL10 · 10% off · loyalty reward</option><option value="COMEBACK15">COMEBACK15 · 15% off · comeback</option></select></label>
        {customer && <div className="cq-template-recommendation"><Sparkles size={15} /><span><strong>Rule-based suggestion: {suggestedCode}</strong><small>Based on the customer's demo return-gap estimate. You can choose a different template.</small></span></div>}
        <div className="cq-offer-terms"><span><small>MINIMUM SPEND</small><strong>{money(template.minimum)}</strong></span><span><small>EXPIRES</small><strong>{expiry()}</strong></span></div>
        {error && <p className="cq-form-error" role="alert">{error}</p>}
        {notice && <p className="cq-form-success" role="status">{notice}</p>}
        <button type="button" className="cq-primary-button cq-full-button" onClick={createOffer}><BadgePercent size={16} /> Create local demo offer <ArrowRight size={15} /></button>
      </section>
      <section className="cq-coupon-column">
        <CouponCard offer={previewOffer} template={template} customer={customer} />
        <div className="cq-offer-actions">
          <button type="button" className="cq-secondary-button" disabled={!customer} onClick={() => setPreviewOpen(true)}><Eye size={15} /> Preview coupon</button>
          <button type="button" className="cq-secondary-button" disabled={!customer} onClick={() => previewOffer && customer && couponPdf(previewOffer, customer)}><Download size={15} /> Download coupon PDF</button>
          <button type="button" className="cq-approve-button" disabled={!chosenOffer || chosenOffer.status !== 'Pending review'} onClick={() => updateStatus('Approved')}><Check size={15} /> Approve offer</button>
          <button type="button" className="cq-reject-button" disabled={!chosenOffer || chosenOffer.status !== 'Pending review'} onClick={() => updateStatus('Rejected')}><X size={15} /> Reject offer</button>
        </div>
        <p className="cq-offer-safety"><Info size={14} /> Offers are examples only. Approval is a local demo state; no WhatsApp, SMS, or email integration is configured.</p>
      </section>
    </div>
    <section className="cq-data-panel cq-offer-list-panel"><div className="cq-panel-heading"><div><span className="cq-eyebrow"><Clock3 size={14} /> LOCAL REVIEW QUEUE</span><h2>Offer drafts</h2></div><span className="cq-count-chip">{offers.length} saved in browser</span></div>
      {offers.length ? <div className="cq-offer-list">{offers.map((offer) => <button key={offer.id} type="button" className={`cq-offer-list-row${offer.id === selectedOfferId ? ' selected' : ''}`} onClick={() => { setSelectedOfferId(offer.id); setCustomerId(offer.customer_code); setTemplateCode(offer.code in templates ? offer.code : 'RETURN5'); setError(''); }}>
        <span className="cq-offer-list-icon"><BadgePercent size={17} /></span><span className="cq-offer-list-main"><strong>{offer.code} <small>{offer.percent}% off</small></strong><span>{offer.customer_name} · {offer.customer_code}</span></span><span className={`cq-offer-status status-${offer.status.toLowerCase().replaceAll(' ', '-')}`}>{offer.status}</span><ArrowRight size={15} />
      </button>)}</div> : <div className="cq-empty-state"><BadgePercent size={20} /><strong>No offer drafts yet</strong><p>Select a sample customer and create a draft for this local demo.</p></div>}
    </section>
    {previewOpen && customer && previewOffer && <div className="cq-modal-backdrop" role="presentation" onClick={() => setPreviewOpen(false)}><section className="cq-coupon-preview-modal" role="dialog" aria-modal="true" aria-label="Demo coupon preview" onClick={(event) => event.stopPropagation()}><button type="button" className="cq-coupon-preview-close" onClick={() => setPreviewOpen(false)} aria-label="Close coupon preview"><X size={17} /></button><CouponCard offer={previewOffer} template={template} customer={customer} /><p><Info size={14} /> Preview only. This coupon is not redeemable and no message has been sent.</p></section></div>}
  </div>;
}
