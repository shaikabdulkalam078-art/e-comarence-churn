import { useState } from 'react';
import { ArrowRight, BadgeCheck, BadgePercent, Check, Copy, Download, IdCard, ShoppingBasket, Sparkles, UserRoundPlus } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Link, useOutletContext } from 'react-router-dom';
import { createRetailCustomer } from '../../lib/retailMarket.js';
import { registerDemoCustomer } from '../../data/marketDemoData.js';
import { addDemoCustomerToMarketData } from '../../data/marketAdminData.js';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const dateTime = (value) => value
  ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : 'No purchase recorded yet';

function normalizePhone(value) {
  return value.trim().replace(/[^\d+]/g, '');
}

function validateCustomer(name, phone) {
  const normalizedName = name.trim();
  const normalizedPhone = normalizePhone(phone);

  if (normalizedName.length < 2 || normalizedName.length > 100) {
    return { error: 'Enter a customer name between 2 and 100 characters.' };
  }
  if (!/^\+?[1-9]\d{6,14}$/.test(normalizedPhone)) {
    return { error: 'Enter a valid phone number with 7 to 15 digits, including the country code when applicable.' };
  }

  return { normalizedName, normalizedPhone };
}

function downloadCustomerCard(customer, marketName) {
  const document = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a6' });
  document.setFillColor(25, 27, 30);
  document.rect(0, 0, 105, 148, 'F');
  document.setFillColor(201, 174, 124);
  document.roundedRect(9, 9, 87, 130, 4, 4, 'F');
  document.setFillColor(36, 37, 39);
  document.roundedRect(10, 10, 85, 128, 3.5, 3.5, 'F');
  document.setTextColor(222, 201, 165);
  document.setFont('helvetica', 'bold');
  document.setFontSize(10);
  document.text('CHURNIQ MARKET', 18, 27);
  document.setDrawColor(127, 105, 69);
  document.line(18, 34, 87, 34);
  document.setTextColor(245, 239, 225);
  document.setFontSize(18);
  document.text('CUSTOMER CARD', 18, 51);
  document.setTextColor(169, 166, 157);
  document.setFont('helvetica', 'normal');
  document.setFontSize(9);
  document.text('CUSTOMER ID', 18, 70);
  document.setTextColor(222, 201, 165);
  document.setFont('helvetica', 'bold');
  document.setFontSize(19);
  document.text(customer.customer_code, 18, 80);
  document.setTextColor(245, 239, 225);
  document.setFontSize(12);
  document.text(customer.full_name, 18, 95, { maxWidth: 68 });
  document.setTextColor(169, 166, 157);
  document.setFont('helvetica', 'normal');
  document.setFontSize(9);
  document.text(customer.mobile, 18, 103);
  document.text(marketName || 'Your local market', 18, 119, { maxWidth: 68 });
  document.save(`churniq-customer-${customer.customer_code}.pdf`);
}

export default function CustomerRegistrationPage() {
  const { market, marketId, marketLoading, user } = useOutletContext();
  const [selectedMode, setSelectedMode] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [customer, setCustomer] = useState(null);
  const [copied, setCopied] = useState(false);
  const demoMode = selectedMode === null ? !marketId : selectedMode === 'demo';

  const copyCustomerId = async () => {
    try {
      await navigator.clipboard.writeText(customer.customer_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not access the clipboard. Select and copy the customer ID instead.');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setCustomer(null);

    const validation = validateCustomer(name, phone);
    if (validation.error) {
      setError(validation.error);
      return;
    }
    if (!demoMode && !marketId) {
      setError('Sign in with a staff account assigned to this market before registering a customer.');
      return;
    }

    setIsSaving(true);
    try {
      const savedCustomer = demoMode
        ? registerDemoCustomer({ fullName: validation.normalizedName, mobile: validation.normalizedPhone })
        : await createRetailCustomer(marketId, validation);
      if (demoMode) {
        try {
          addDemoCustomerToMarketData(savedCustomer);
        } catch (syncError) {
          setError(`Customer ${savedCustomer.customer_code} was created, but could not be added to the demo workspace: ${syncError.message}`);
        }
      }
      setCustomer(savedCustomer);
      setName('');
      setPhone('');
    } catch (saveError) {
      if (saveError.code === '23505' && String(saveError.message || '').includes('mobile')) {
        setError('A customer with that phone number is already registered in this market.');
      } else if (saveError.code === '23505') {
        setError('The database detected a duplicate customer ID. No record was added; please try again.');
      } else if (saveError.code === '42501') {
        setError('The database denied this registration. Confirm that your staff account is a member of this market.');
      } else {
        setError(`Customer registration failed: ${saveError.message || 'Unknown database error.'}`);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="market-page">
      <section className="market-page-heading">
        <div>
          <span className="market-eyebrow"><UserRoundPlus size={13} /> CUSTOMER RECORDS</span>
          <h2>Register a new customer</h2>
          <p>Create a secure customer record for {market?.name || 'your market'}.</p>
        </div>
        <div className="market-record-badge"><IdCard size={17} /> Staff entry</div>
      </section>

      <div className="ci-registration-mode">
        <div><strong>{demoMode ? 'DEMO REGISTRATION' : 'LIVE MARKET REGISTRATION'}</strong><span>{demoMode ? 'This sample record is stored in this browser only. It is not saved to Supabase.' : 'Records are saved to the authorized market in Supabase.'}</span></div>
        <div className="ci-mode-switch" role="group" aria-label="Registration data mode">
          <button type="button" className={demoMode ? 'selected' : ''} onClick={() => { setSelectedMode('demo'); setError(''); setCustomer(null); }}>Demo</button>
          <button type="button" className={!demoMode ? 'selected' : ''} onClick={() => { setSelectedMode('live'); setError(''); setCustomer(null); }} disabled={!marketId}>Live</button>
        </div>
      </div>
      {!user && <div className="market-alert" role="status">Sign in with market staff access for live registration. Demo mode creates a local sample record only.</div>}
      {user && !marketLoading && !marketId && <div className="market-alert" role="status">This account has no market access yet. Ask an administrator to enable live registration, or use clearly labelled demo mode.</div>}

      <div className="market-registration-layout">
        <section className="market-form-card">
          <div className="market-section-heading">
            <div>
              <span className="market-eyebrow">CUSTOMER DETAILS</span>
              <h3>Basic information</h3>
            </div>
            <span className="market-required-note">* Required</span>
          </div>

          <form className="market-registration-form" onSubmit={handleSubmit} noValidate>
            <label>
              <span>Customer name <em>*</em></span>
              <input
                autoComplete="name"
                maxLength={100}
                name="customerName"
                placeholder="e.g. Asha Sharma"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={(!demoMode && !marketId) || isSaving}
                required
              />
            </label>
            <label>
              <span>Phone number <em>*</em></span>
              <input
                autoComplete="tel"
                inputMode="tel"
                maxLength={24}
                name="phone"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                disabled={(!demoMode && !marketId) || isSaving}
                required
              />
              <small>Enter 7–15 digits. Include the country code when you have it.</small>
            </label>

            {error && <div className="market-form-error" role="alert">{error}</div>}

            <div className="market-form-footnote">
              <BadgeCheck size={16} />
              <span>{demoMode ? 'A unique demo ID is created locally. This sample is not written to Supabase.' : 'The database creates a unique customer ID. Promotional consent is off by default.'}</span>
            </div>

            <button type="submit" className="market-primary-button market-submit-button" disabled={(!demoMode && (!marketId || marketLoading)) || isSaving}>
              <UserRoundPlus size={16} />
              {isSaving ? (demoMode ? 'Creating demo customer…' : 'Saving customer…') : demoMode ? 'Generate Demo Customer ID' : 'Generate Customer ID'}
            </button>
          </form>
        </section>

        <aside className="market-registration-aside">
          <div className="market-aside-icon"><IdCard size={21} /></div>
          <h3>{demoMode ? 'A safe demo profile' : 'Simple, secure records'}</h3>
          <p>{demoMode ? 'This sample profile stays in this browser’s separate demo list. It is not sent to Supabase or mixed with real market records.' : 'Customer information is stored in your market’s protected Supabase records and is available only to authorized staff.'}</p>
          <div className="market-aside-divider" />
          <div className="market-aside-step"><span>01</span><p>Enter the customer’s name and phone number.</p></div>
          <div className="market-aside-step"><span>02</span><p>{demoMode ? 'Generate a clearly marked demo customer ID.' : 'Save to create a database-issued customer ID.'}</p></div>
          <div className="market-aside-step"><span>03</span><p>Download a printable customer card for the customer.</p></div>
        </aside>
      </div>

      {customer && (
        <section className="market-success-card" aria-live="polite">
          <div className="market-success-heading">
            <span className="market-success-icon"><BadgeCheck size={19} /></span>
            <div>
              <span className="market-eyebrow">{demoMode ? 'DEMO RECORD · NOT SAVED TO SUPABASE' : 'CUSTOMER REGISTERED'}</span>
              <h3>Welcome to ChurnIQ Market, {customer.full_name.split(' ')[0]}!</h3>
            </div>
          </div>
          <p className="ci-welcome-quote">“Your home for everyday essentials, fresh finds, and a little something extra on every visit.”</p>
          <div className="market-customer-card-preview">
            <div>
              <span>CHURNIQ MARKET · CUSTOMER CARD</span>
              <strong>{customer.customer_code}</strong>
              <p>{customer.full_name}</p>
              <small>{customer.mobile}</small>
            </div>
            <IdCard size={31} />
          </div>
          <div className="market-registration-actions">
            <button type="button" className="market-secondary-button" onClick={copyCustomerId}>
              {copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Customer ID copied' : 'Copy Customer ID'}
            </button>
            <button type="button" className="market-secondary-button" onClick={() => downloadCustomerCard(customer, market?.name)}>
              <Download size={16} /> Download customer card PDF
            </button>
            <Link to="/" className="market-secondary-button">Back to home</Link>
          </div>
          <div className="ci-registration-profile">
            <section className="ci-panel">
              <div className="ci-section-heading">
                <div><span className="ci-eyebrow"><ShoppingBasket size={14} /> CUSTOMER SNAPSHOT</span><h3>Your market profile</h3></div>
                <span>{customer.visits?.length || 0} visits</span>
              </div>
              <div className="ci-metrics">
                <div><small>First purchase</small><strong>{dateTime(customer.purchases?.at(-1)?.purchased_at)}</strong></div>
                <div><small>Most recent purchase</small><strong>{dateTime(customer.purchases?.[0]?.purchased_at)}</strong></div>
                <div><small>Recorded bills</small><strong>{customer.purchases?.length || 0}</strong></div>
                <div><small>Total spent</small><strong>{money(customer.purchases?.reduce((total, purchase) => total + Number(purchase.final_amount || 0), 0))}</strong></div>
                <div><small>Customer ID</small><strong>{customer.customer_code}</strong></div>
                <div><small>Member since</small><strong>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(customer.registered_at))}</strong></div>
              </div>
            </section>

            <section className="ci-panel">
              <div className="ci-section-heading">
                <div><span className="ci-eyebrow"><ShoppingBasket size={14} /> TRANSACTION RECORDS</span><h3>Purchase history</h3></div>
                <span>{customer.purchases?.length || 0} bills</span>
              </div>
              {customer.purchases?.length ? <div className="ci-purchase-list">{customer.purchases.map((purchase) => (
                <article className="ci-purchase-row" key={purchase.id}>
                  <div><strong>{purchase.receipt_number}</strong><span>{dateTime(purchase.purchased_at)}</span><small>{purchase.items?.map((item) => `${item.product_name} × ${item.quantity} @ ${money(item.unit_price)}`).join(' · ')}</small></div>
                  <strong>{money(purchase.final_amount)}</strong>
                </article>
              ))}</div> : <div className="ci-empty">Your shopping history will appear here after your first checkout. We never add sample purchases to a new customer profile.</div>}
            </section>

            <section className="ci-panel ci-offer-panel">
              <div className="ci-section-heading">
                <div><span className="ci-eyebrow"><Sparkles size={14} /> A LITTLE THANK-YOU</span><h3>Your welcome offer</h3></div>
                <span className="ci-status">Example offer</span>
              </div>
              <div className="ci-offer-content">
                <div><span className="ci-offer-code">WELCOME5</span><h4>5% off your first eligible market basket</h4><p>A small welcome from our aisles to your home.</p><small>Example only · Minimum purchase {money(500)} · Staff approval and valid terms required</small></div>
                <div className="ci-savings"><BadgePercent size={22} /><strong>WELCOME</strong><small>Fresh food, pantry, home care & more</small></div>
              </div>
              <p className="ci-whatsapp-note">This sample welcome offer is not an approved discount and is not sent or saved as a coupon.</p>
            </section>
          </div>
          <Link className="ci-text-link ci-sample-link" to="/admin/customers/search">Explore sample purchase histories <ArrowRight size={15} /></Link>
        </section>
      )}
    </div>
  );
}
