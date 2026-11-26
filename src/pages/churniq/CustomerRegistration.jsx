import { useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Check, Copy, IdCard, UserRoundPlus } from 'lucide-react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { registerLocalCustomer } from '../../data/churniqDemoStore.js';

function validate(name, phone) {
  if (name.trim().length < 2 || name.trim().length > 100) return 'Enter a name between 2 and 100 characters.';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return 'Enter a valid phone number with 7 to 15 digits.';
  return '';
}

export default function CustomerRegistration() {
  const { setCustomers } = useOutletContext();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [customer, setCustomer] = useState(null);
  const [copied, setCopied] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    setError('');
    setCustomer(null);
    const validationError = validate(name, phone);
    if (validationError) return setError(validationError);
    try {
      const saved = registerLocalCustomer({ name, phone });
      setCustomer(saved);
      setCustomers((current) => [...current, saved]);
      setName('');
      setPhone('');
    } catch (saveError) {
      setError(saveError.message || 'Could not create this local demo record.');
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(customer.customer_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard access is unavailable. You can select and copy the ID from the card.');
    }
  };

  return (
    <div className="cq-content cq-narrow-content">
      <Link to="/supermarket" className="cq-back-link"><ArrowLeft size={15} /> Supermarket home</Link>
      <div className="cq-page-heading"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> CUSTOMER REGISTRATION</div><h1>A fresh start, made simple.</h1><p>Add the essentials and create a unique ID for this browser demo.</p></div><span className="cq-page-heading-icon"><UserRoundPlus size={21} /></span></div>
      <div className="cq-form-layout">
        <form className="cq-form-card" onSubmit={submit} noValidate>
          <div className="cq-form-card-heading"><span className="cq-step-number">01</span><div><h2>Customer details</h2><p>Only a name and phone number are needed.</p></div></div>
          <label className="cq-field">Customer name<input autoComplete="name" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Asha Sharma" required /></label>
          <label className="cq-field">Phone number<input autoComplete="tel" inputMode="tel" maxLength={24} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91 98765 43210" required /><small>Use 7–15 digits. Spaces and dashes are okay.</small></label>
          {error && <div className="cq-form-error" role="alert">{error}</div>}
          <div className="cq-form-note"><BadgeCheck size={16} /><span>DEMO MODE · Saved only in this browser’s local storage. No Supabase write is made.</span></div>
          <button type="submit" className="cq-primary-button cq-full-button"><IdCard size={16} /> Generate Customer ID <ArrowRight size={16} /></button>
        </form>
        <aside className="cq-form-aside"><span className="cq-aside-icon"><IdCard size={22} /></span><span className="cq-eyebrow">HOW IT WORKS</span><h3>Your customer card, in moments.</h3><p>This portfolio demo gives each locally registered profile a unique ID. It is not a permanent or database-issued customer number.</p><div className="cq-aside-divider" /><div className="cq-aside-step"><b>1</b><span>Enter customer name and phone number.</span></div><div className="cq-aside-step"><b>2</b><span>Generate and copy the demo ID.</span></div><div className="cq-aside-step"><b>3</b><span>Use the ID to explore the profile.</span></div></aside>
      </div>
      {customer && <section className="cq-created-card" aria-live="polite">
        <div className="cq-created-header"><span className="cq-created-check"><Check size={18} /></span><div><span className="cq-eyebrow">DEMO PROFILE CREATED</span><h2>Welcome, {customer.full_name.split(' ')[0]}.</h2></div><span className="cq-local-badge">LOCAL ONLY</span></div>
        <div className="cq-customer-id-card"><span className="cq-id-card-logo"><span className="cq-brand-mark"><IdCard size={17} /></span><strong>CHURNIQ <small>SUPERMARKET</small></strong></span><span className="cq-id-label">CUSTOMER ID</span><strong className="cq-id-value">{customer.customer_code}</strong><span className="cq-id-customer">{customer.full_name}</span><span className="cq-id-phone">{customer.mobile}</span><span className="cq-id-footer">PORTFOLIO DEMO · NOT A LIVE ACCOUNT</span></div>
        <div className="cq-created-actions"><button type="button" className="cq-secondary-button" onClick={copyId}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy customer ID'}</button><button type="button" className="cq-primary-button" onClick={() => navigate(`/supermarket/customers/search?id=${encodeURIComponent(customer.customer_code)}`)}>View customer profile <ArrowRight size={15} /></button></div>
      </section>}
    </div>
  );
}
