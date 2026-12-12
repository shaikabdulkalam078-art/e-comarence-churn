import { useMemo, useState } from 'react';
import { Download, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { formatCurrency } from '../../utils/customerUtils.js';
import { createEmptyMarketData, createRecordId, loadMarketData, saveMarketData } from '../../data/marketAdminData.js';

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const emptyCustomer = {
  name: '',
  email: '',
  phone: '',
  location: '',
  preferredLanguage: 'English',
  preferredContactMethod: 'sms',
  emailConsent: false,
  smsConsent: false,
  emailOptOut: false,
  smsOptOut: false,
};
const emptyOffer = { title: '', code: '', description: '', discount: '', active: true };
const sectionTitles = {
  overview: ['Overview', 'Retail market operations at a glance.'],
  customers: ['Customers', 'Manage customer records and communication permissions.'],
  visits: ['Visits', 'Record in-store and online customer visits.'],
  purchases: ['Purchases', 'Capture purchases with itemized products.'],
  intelligence: ['Customer Intelligence', 'Rule-based customer status from recorded activity.'],
  offers: ['Offers & Discounts', 'Create offers and prepare messages from real customer records.'],
  approvals: ['Message Approvals', 'Review, edit, approve or reject each prepared message.'],
  history: ['Message History', 'Review sample message drafts and their approval history.'],
  reports: ['Reports', 'Export records currently stored in this browser.'],
  settings: ['Settings', 'Configure inactivity rules and local development data.'],
};

function maskEmail(email = '') {
  const [name, domain] = email.split('@');
  if (!domain) return 'Not provided';
  return `${name.slice(0, 1)}${name.length > 1 ? '•••' : ''}@${domain}`;
}

function maskPhone(phone = '') {
  const digits = normalizePhone(phone);
  return digits ? `••••••${digits.slice(-4)}` : 'Not provided';
}

function maskContact(message) {
  if (message.channel === 'email') return maskEmail(message.contact);
  const phone = String(message.contact || '');
  return phone ? `••••${phone.slice(-2)}` : 'Not provided';
}

function lastVisit(customer, data) {
  return data.visits
    .filter((visit) => visit.customerId === customer.id && visit.status !== 'voided')
    .map((visit) => visit.date)
    .sort()
    .at(-1) || '';
}

function customerStatus(customer, data) {
  const date = lastVisit(customer, data);
  if (!date) return 'No visits recorded';
  const age = Math.floor((Date.now() - new Date(`${date}T00:00:00`).getTime()) / 86400000);
  if (age <= Number(data.settings.recentlyActiveDays)) return 'Recently active';
  if (age <= Number(data.settings.needsAttentionDays)) return 'Needs attention';
  if (age <= Number(data.settings.inactivityDays)) return 'Inactive';
  return 'Long inactive';
}

function nextCustomerCode(customers) {
  const greatestNumber = customers.reduce((max, customer) => {
    const match = /^MK-(\d+)$/.exec(customer.customerCode || '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 100000);
  return `MK-${String(greatestNumber + 1).padStart(6, '0')}`;
}

function normalizePhone(phone = '') {
  return String(phone).replace(/\D/g, '');
}

function roundMoney(amount) {
  return Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
}

function csvDownload(filename, rows) {
  const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.href = objectUrl;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function Panel({ title, description, children }) {
  return <section className="admin-panel market-admin-panel"><header className="market-admin-panel-head"><div><h3>{title}</h3>{description && <p>{description}</p>}</div></header>{children}</section>;
}

function Empty({ children = 'No records yet. Add a record to get started.' }) {
  return <div className="market-admin-empty">{children}</div>;
}

function CustomerProfile({ customer, data }) {
  const allVisits = data.visits.filter((visit) => visit.customerId === customer.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const visits = allVisits.filter((visit) => visit.status !== 'voided');
  const purchases = data.purchases.filter((purchase) => purchase.customerId === customer.id && purchase.status !== 'cancelled')
    .sort((a, b) => b.date.localeCompare(a.date));
  const spend = purchases.reduce((sum, purchase) => sum + Number(purchase.total || 0), 0);
  const categoryCounts = purchases.flatMap((purchase) => purchase.items || []).reduce((counts, item) => {
    const category = item.category?.trim();
    if (category) counts[category] = (counts[category] || 0) + Number(item.quantity || 0);
    return counts;
  }, {});
  const preferredCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const latestVisit = visits[0]?.date;
  const purchaseIntervals = purchases.slice(1).map((purchase, index) =>
    Math.abs(new Date(`${purchases[index].date}T00:00:00`) - new Date(`${purchase.date}T00:00:00`)) / 86400000);
  const averagePurchaseInterval = purchaseIntervals.length
    ? Math.round(purchaseIntervals.reduce((sum, interval) => sum + interval, 0) / purchaseIntervals.length)
    : null;
  const daysSinceVisit = latestVisit
    ? Math.max(0, Math.floor((new Date(`${today()}T00:00:00`) - new Date(`${latestVisit}T00:00:00`)) / 86400000))
    : null;
  const relatedMessages = data.messages.filter((message) => message.customerId === customer.id);

  return (
    <div className="market-admin-grid">
      <Panel title={customer.name} description={`Customer ID ${customer.customerCode} · Registered ${customer.registeredAt || 'date not recorded'}`}>
        <div className="market-admin-list">
          <div><strong>Mobile</strong><span>{customer.phone || 'Not provided'}</span></div>
          <div><strong>Email</strong><span>{customer.email || 'Not provided'}</span></div>
          <div><strong>Location</strong><span>{customer.location || 'Not provided'}</span></div>
          <div><strong>Last visit</strong><span>{latestVisit || 'No visit recorded'}</span></div>
          <div><strong>Days since visit</strong><span>{daysSinceVisit === null ? 'No visit recorded' : daysSinceVisit}</span></div>
          <div><strong>Consent</strong><span>{customer.smsConsent && !customer.smsOptOut ? 'SMS allowed' : 'SMS not allowed'} · {customer.emailConsent && !customer.emailOptOut ? 'Email allowed' : 'Email not allowed'}</span></div>
        </div>
        <hr className="market-admin-divider" />
        <div className="market-admin-profile-metrics">
          <div><small>Total visits</small><strong>{visits.length}</strong></div>
          <div><small>Purchases</small><strong>{purchases.length}</strong></div>
          <div><small>Total spending</small><strong>{formatCurrency(spend)}</strong></div>
          <div><small>Average purchase</small><strong>{formatCurrency(purchases.length ? spend / purchases.length : 0)}</strong></div>
          <div><small>Last purchase</small><strong>{purchases[0]?.date || 'Not recorded'}</strong></div>
          <div><small>Most purchased category</small><strong>{preferredCategory || 'No category recorded'}</strong></div>
          <div><small>Average purchase interval</small><strong>{averagePurchaseInterval === null ? 'Not enough history' : `${averagePurchaseInterval} days`}</strong></div>
        </div>
        <Link className="admin-secondary-button market-profile-back" to="/admin/customers">Back to customers</Link>
      </Panel>
      <Panel title="Visit history">
        <div className="market-admin-list">{allVisits.length ? allVisits.map((visit) => <div key={visit.id}><strong>{visit.date} {visit.time || ''} {visit.status === 'voided' ? '· Voided' : ''}</strong><span>{visit.note || 'No notes'}</span></div>) : <Empty>No visits recorded for this customer.</Empty>}</div>
      </Panel>
      <Panel title="Purchase history">
        <div className="market-admin-list">{purchases.length ? purchases.map((purchase) => <div key={purchase.id}><strong>{purchase.receiptNumber} · {formatCurrency(purchase.total)}</strong><span>{purchase.date} · {purchase.items.map((item) => item.product).join(', ')}</span></div>) : <Empty>No purchases recorded for this customer.</Empty>}</div>
      </Panel>
      <Panel title="Offers and messages">
        <div className="market-admin-list">{relatedMessages.length ? relatedMessages.map((message) => <div key={message.id}><strong>{data.offers.find((offer) => offer.id === message.offerId)?.title || 'Offer removed'} · {message.status}</strong><span>{message.content}</span></div>) : <Empty>No offers or message drafts for this customer.</Empty>}</div>
      </Panel>
    </div>
  );
}

export default function MarketAdminPage({ section = 'overview' }) {
  const { customerId } = useParams();
  const [initialLoad] = useState(() => {
    try {
      return { data: loadMarketData(), error: '' };
    } catch (error) {
      return { data: createEmptyMarketData(), error: error.message };
    }
  });
  const [data, setData] = useState(initialLoad.data);
  const [storageReady, setStorageReady] = useState(!initialLoad.error);
  const [customerForm, setCustomerForm] = useState(emptyCustomer);
  const [editingCustomer, setEditingCustomer] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerPage, setCustomerPage] = useState(0);
  const [offerForm, setOfferForm] = useState(emptyOffer);
  const [editingOffer, setEditingOffer] = useState('');
  const [followupOfferId, setFollowupOfferId] = useState('');
  const [purchaseLines, setPurchaseLines] = useState([{ product: '', category: '', quantity: 1, unitPrice: '' }]);
  const [visitForm, setVisitForm] = useState({ customerId: '', date: today(), time: new Date().toTimeString().slice(0, 5), recordedBy: '', note: '' });
  const [editingVisit, setEditingVisit] = useState('');
  const [purchaseForm, setPurchaseForm] = useState({ customerId: '', date: today(), receiptNumber: '', discount: 0 });
  const [editingPurchase, setEditingPurchase] = useState('');
  const [notice, setNotice] = useState(initialLoad.error);
  const [messageEdit, setMessageEdit] = useState(null);

  const update = (mutator) => {
    if (!storageReady) {
      setNotice('Records were not loaded safely, so saving is disabled to protect existing browser data.');
      return false;
    }
    try {
      const next = saveMarketData(mutator({ ...data }));
      setData(next);
      return true;
    } catch (error) {
      setNotice(error.message);
      return false;
    }
  };
  const customers = data.customers;
  const title = sectionTitles[section] || sectionTitles.overview;
  const noticeIsError = /unable|cannot|blocked|duplicate|valid|could not|must |enter |exceed|choose /i.test(notice);
  const revenue = data.purchases.filter((purchase) => purchase.status !== 'cancelled')
    .reduce((sum, purchase) => sum + Number(purchase.total || 0), 0);
  const activeCustomers = useMemo(() => customers.filter((customer) => !customer.archived), [customers]);
  const recentCustomers = useMemo(() => [...activeCustomers].reverse().slice(0, 5), [customers]);
  const matchingCustomers = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    return query
      ? activeCustomers.filter((customer) => [customer.customerCode, customer.name, customer.phone]
        .some((value) => String(value || '').toLowerCase().includes(query)))
      : activeCustomers;
  }, [activeCustomers, customerSearch]);
  const pageSize = 10;
  const pageCustomers = matchingCustomers.slice(customerPage * pageSize, (customerPage + 1) * pageSize);
  const selectedCustomer = customers.find((customer) => customer.id === customerId || customer.customerCode === customerId);

  const saveCustomer = (event) => {
    event.preventDefault();
    const normalizedPhone = normalizePhone(customerForm.phone);
    if (!customerForm.name.trim()) return setNotice('Enter the customer’s name.');
    if (!/^\+?[0-9]{10,15}$/.test(customerForm.phone.replace(/[\s()-]/g, ''))) {
      return setNotice('Enter a valid mobile number with 10–15 digits.');
    }
    if (customers.some((customer) => customer.id !== editingCustomer && normalizePhone(customer.phone) === normalizedPhone)) {
      return setNotice('A customer already uses that mobile number.');
    }
    const previousCustomer = customers.find((customer) => customer.id === editingCustomer);
    const nextCustomer = {
      ...customerForm,
      name: customerForm.name.trim(),
      phone: customerForm.phone.trim(),
      customerCode: previousCustomer?.customerCode || nextCustomerCode(customers),
      registeredAt: previousCustomer?.registeredAt || today(),
      id: editingCustomer || createRecordId('CUS'),
    };
    const auditEntries = [{
      id: createRecordId('AUD'),
      action: editingCustomer ? 'Customer updated' : `Customer created (${nextCustomer.customerCode})`,
      date: new Date().toISOString(),
    }];
    if (previousCustomer && ['emailConsent', 'smsConsent', 'emailOptOut', 'smsOptOut']
      .some((field) => previousCustomer[field] !== nextCustomer[field])) {
      auditEntries.push({
        id: createRecordId('AUD'),
        action: `Promotional consent changed for ${nextCustomer.customerCode}`,
        previous: {
          emailConsent: previousCustomer.emailConsent,
          smsConsent: previousCustomer.smsConsent,
          emailOptOut: previousCustomer.emailOptOut,
          smsOptOut: previousCustomer.smsOptOut,
        },
        next: {
          emailConsent: nextCustomer.emailConsent,
          smsConsent: nextCustomer.smsConsent,
          emailOptOut: nextCustomer.emailOptOut,
          smsOptOut: nextCustomer.smsOptOut,
        },
        date: new Date().toISOString(),
      });
    }
    if (!update((current) => ({
      ...current,
      customers: editingCustomer
        ? current.customers.map((customer) => customer.id === editingCustomer ? nextCustomer : customer)
        : [...current.customers, nextCustomer],
      messages: current.messages.map((message) => {
        if (message.customerId !== nextCustomer.id) return message;
        const channelConsentValid = message.channel === 'email'
          ? nextCustomer.emailConsent && !nextCustomer.emailOptOut && nextCustomer.email === message.contact
          : nextCustomer.smsConsent && !nextCustomer.smsOptOut && nextCustomer.phone === message.contact;
        if (channelConsentValid || message.status !== 'Approved') return message;
        return {
          ...message,
          status: 'Pending review',
          approvedSnapshot: null,
          audit: [...message.audit, { action: 'Customer consent/contact changed; approval invalidated', date: new Date().toISOString() }],
        };
      }),
      audit: [...current.audit, ...auditEntries],
    }))) return;
    setCustomerForm(emptyCustomer);
    setEditingCustomer('');
    setNotice('Customer record saved.');
  };

  const saveVisit = (event) => {
    event.preventDefault();
    if (!visitForm.customerId) return setNotice('Choose a customer before recording a visit.');
    const visit = {
      id: editingVisit || createRecordId('VIS'),
      ...visitForm,
      recordedBy: visitForm.recordedBy.trim() || 'Local market staff',
      note: visitForm.note.trim(),
    };
    if (!update((current) => ({
      ...current,
      visits: editingVisit ? current.visits.map((item) => item.id === editingVisit ? visit : item) : [...current.visits, visit],
      audit: [...current.audit, {
        id: createRecordId('AUD'),
        action: editingVisit ? 'Visit updated' : 'Visit recorded',
        recordId: visit.id,
        date: new Date().toISOString(),
      }],
    }))) return;
    setEditingVisit('');
    setVisitForm({ customerId: '', date: today(), time: new Date().toTimeString().slice(0, 5), recordedBy: '', note: '' });
    setNotice(editingVisit ? 'Visit updated.' : 'Visit recorded.');
  };

  const savePurchase = (event) => {
    event.preventDefault();
    if (!purchaseForm.customerId) return setNotice('Choose a customer before recording a purchase.');
    const items = purchaseLines.filter((item) => item.product.trim() && item.category.trim() && Number(item.quantity) > 0)
      .map((item) => ({ product: item.product.trim(), category: item.category.trim(), quantity: Number(item.quantity), unitPrice: Number(item.unitPrice) }));
    if (!items.length || items.some((item) => !Number.isFinite(item.unitPrice) || item.unitPrice < 0 || !Number.isFinite(item.quantity))) {
      return setNotice('Add at least one product with a category, valid quantity, and unit price.');
    }
    const subtotal = roundMoney(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
    const discount = roundMoney(purchaseForm.discount || 0);
    if (discount < 0 || discount > subtotal) return setNotice('Discount must be between zero and the purchase subtotal.');
    const purchase = {
      id: editingPurchase || createRecordId('PUR'),
      ...purchaseForm,
      receiptNumber: purchaseForm.receiptNumber.trim(),
      discount,
      items,
      subtotal,
      total: roundMoney(subtotal - discount),
    };
    if (!purchase.receiptNumber) return setNotice('Enter a receipt or transaction number.');
    if (data.purchases.some((item) => item.id !== editingPurchase && item.receiptNumber === purchase.receiptNumber)) {
      return setNotice('That receipt number is already recorded.');
    }
    if (!update((current) => ({
      ...current,
      purchases: editingPurchase
        ? current.purchases.map((item) => item.id === editingPurchase ? purchase : item)
        : [...current.purchases, purchase],
      audit: editingPurchase
        ? [...current.audit, { id: createRecordId('AUD'), action: `Purchase ${purchase.receiptNumber} updated`, date: new Date().toISOString() }]
        : current.audit,
    }))) return;
    setEditingPurchase('');
    setPurchaseForm({ customerId: '', date: today(), receiptNumber: '', discount: 0 });
    setPurchaseLines([{ product: '', category: '', quantity: 1, unitPrice: '' }]);
    setNotice(editingPurchase ? 'Purchase updated.' : 'Purchase recorded.');
  };

  const saveOffer = (event) => {
    event.preventDefault();
    const next = { ...offerForm, id: editingOffer || createRecordId('OFF') };
    if (!update((current) => ({ ...current, offers: editingOffer ? current.offers.map((offer) => offer.id === editingOffer ? next : offer) : [...current.offers, next] }))) return;
    setOfferForm(emptyOffer);
    setEditingOffer('');
    setNotice('Offer saved.');
  };

  const prepareMessage = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const customer = customers.find((item) => item.id === form.get('customerId'));
    const offer = data.offers.find((item) => item.id === form.get('offerId'));
    const channel = form.get('channel');
    if (!customer || !offer) return;
    if ((channel === 'email' && (!customer.emailConsent || customer.emailOptOut || !customer.email)) ||
      (channel === 'sms' && (!customer.smsConsent || customer.smsOptOut || !customer.phone))) {
      setNotice('Cannot prepare: the customer has not consented, has opted out, or has no contact detail for this channel.');
      return;
    }
    if (data.messages.some((message) => message.customerId === customer.id && message.offerId === offer.id &&
      !['Rejected', 'Cancelled'].includes(message.status))) {
      setNotice('A draft or reviewed message for this customer and offer already exists.');
      return;
    }
    const contact = channel === 'email' ? customer.email : customer.phone;
    const message = {
      id: createRecordId('MSG'),
      customerId: customer.id,
      offerId: offer.id,
      channel,
      contact,
      content: `Hello ${customer.name.split(' ')[0]}, ${offer.description || offer.title} Use code ${offer.code || '—'} to redeem.`,
      status: 'Pending review',
      approvedSnapshot: null,
      createdAt: new Date().toISOString(),
      audit: [{ action: 'Draft prepared', date: new Date().toISOString() }],
    };
    if (!update((current) => ({ ...current, messages: [...current.messages, message] }))) return;
    setNotice('Draft prepared for mandatory review. Nothing has been sent.');
  };

  const checkCustomersForFollowup = () => {
    const offer = data.offers.find((item) => item.id === followupOfferId && item.active);
    if (!offer) return setNotice('Create and select an active offer before checking customers.');

    const drafts = [];
    let skipped = 0;
    for (const customer of activeCustomers) {
      const visitDate = lastVisit(customer, data);
      const status = customerStatus(customer, data);
      if (!visitDate || !['Needs attention', 'Inactive', 'Long inactive'].includes(status)) continue;

      const channel = customer.preferredContactMethod;
      const hasConsent = channel === 'email'
        ? customer.emailConsent && !customer.emailOptOut && customer.email
        : channel === 'sms'
          ? customer.smsConsent && !customer.smsOptOut && customer.phone
          : false;
      if (!hasConsent) {
        skipped += 1;
        continue;
      }

      const alreadyPrepared = data.messages.some((message) =>
        message.customerId === customer.id
        && message.offerId === offer.id
        && message.followUpPeriodStart === visitDate
        && message.status !== 'Cancelled');
      if (alreadyPrepared) continue;

      const contact = channel === 'email' ? customer.email : customer.phone;
      const daysSinceVisit = Math.max(0, Math.floor((new Date(`${today()}T00:00:00`) - new Date(`${visitDate}T00:00:00`)) / 86400000));
      const timestamp = new Date().toISOString();
      drafts.push({
        id: createRecordId('MSG'),
        customerId: customer.id,
        offerId: offer.id,
        channel,
        contact,
        content: `Hello ${customer.name.split(' ')[0]}, we would be glad to welcome you back. ${offer.description || offer.title} Use code ${offer.code || '—'} to redeem.`,
        reason: `No recorded visit for ${daysSinceVisit} days.`,
        followUpPeriodStart: visitDate,
        status: 'Pending review',
        approvedSnapshot: null,
        createdAt: timestamp,
        audit: [{ action: 'Follow-up draft prepared from visit history', date: timestamp }],
      });
    }

    if (!drafts.length) {
      return setNotice(skipped
        ? `No drafts prepared. ${skipped} follow-up candidate(s) lack valid promotional consent or contact details.`
        : 'No new follow-up drafts were needed. No-visit customers are not included.');
    }
    if (!update((current) => ({
      ...current,
      messages: [...current.messages, ...drafts],
      audit: [...current.audit, {
        id: createRecordId('AUD'),
        action: `${drafts.length} follow-up message draft(s) prepared`,
        date: new Date().toISOString(),
      }],
    }))) return;
    setNotice(`${drafts.length} draft(s) prepared for approval; ${skipped} candidate(s) skipped for consent/contact. Nothing was sent.`);
  };

  const reviewMessage = (id, status, edits) => {
    const target = data.messages.find((message) => message.id === id);
    if (!target) return setNotice('This message could not be found.');
    const nextContent = edits?.content ?? target.content;
    const nextContact = edits?.contact ?? target.contact;
    if (status === 'Approved') {
      const customer = customers.find((item) => item.id === target.customerId);
      const hasConsent = target.channel === 'email'
        ? customer?.emailConsent && !customer.emailOptOut && customer.email === nextContact
        : customer?.smsConsent && !customer.smsOptOut && customer.phone === nextContact;
      if (!hasConsent) {
        return setNotice('Approval blocked: current contact details and promotional consent must match this draft.');
      }
    }
    if (edits && !nextContent.trim()) return setNotice('Message content cannot be empty.');
    if (edits) {
      const customer = customers.find((item) => item.id === target.customerId);
      const contactMatches = target.channel === 'email'
        ? customer?.email === nextContact
        : customer?.phone === nextContact;
      if (!contactMatches) return setNotice('Draft recipient must match the customer’s saved contact details.');
    }
    const action = edits ? 'Edited; approval invalidated' : status;
    if (!update((current) => ({
      ...current,
      messages: current.messages.map((message) => message.id !== id ? message : {
        ...message,
        ...(edits
          ? { content: nextContent.trim(), contact: nextContact.trim(), status: 'Pending review', approvedSnapshot: null }
          : {
            status,
            approvedSnapshot: status === 'Approved'
              ? { content: nextContent, contact: nextContact, customerId: target.customerId, approvedAt: new Date().toISOString() }
              : null,
          }),
        audit: [...message.audit, { action, date: new Date().toISOString() }],
      }),
      audit: [...current.audit, { id: createRecordId('AUD'), action: `Message ${action.toLowerCase()}`, recordId: id, date: new Date().toISOString() }],
    }))) return;
    setMessageEdit(null);
    setNotice(edits ? 'Message updated; previous approval is no longer valid.' : `Message ${status.toLowerCase()}.`);
  };

  const selectCustomers = <select name="customerId" required defaultValue="" aria-label="Select customer"><option value="" disabled>Select customer</option>{activeCustomers.map((customer) => <option key={customer.id} value={customer.id}>{customer.customerCode} · {customer.name}</option>)}</select>;
  const formatDate = (date) => date ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString() : '—';

  return (
    <div className="admin-page market-admin-page">
      <div className="admin-page-header market-admin-page-header">
        <div><p className="admin-kicker">ChurnIQ Market · Sample market workspace</p><h2>{title[0]}</h2><p className="admin-subtitle">{title[1]}</p></div>
        <span className="market-local-badge"><span /> Demo · stored in this browser</span>
      </div>
      {notice && <div className={`market-admin-notice${noticeIsError ? ' is-error' : ''}`} role={noticeIsError ? 'alert' : 'status'}>{notice}<button type="button" aria-label="Dismiss notice" onClick={() => setNotice('')}>×</button></div>}
      <div className="market-admin-limitation"><ShieldCheck size={16} /><span><strong>Demo workspace:</strong> 500 fictional shoppers and sample activity are ready to explore. Insights use clear visit-history rules; approval actions save drafts only and do not send messages.</span></div>

      {section === 'overview' && <>
        <div className="admin-summary-grid market-admin-kpis">
          {[
            ['Total customers', customers.length],
            ["Today's visits", data.visits.filter((visit) => visit.status !== 'voided' && visit.date === today()).length],
            ['No visit recorded', customers.filter((customer) => customerStatus(customer, data) === 'No visits recorded').length],
            ['Needs follow-up', customers.filter((customer) => ['Needs attention', 'Inactive', 'Long inactive'].includes(customerStatus(customer, data))).length],
            ['Pending approvals', data.messages.filter((message) => message.status === 'Pending review').length],
            ['Approved drafts', data.messages.filter((message) => message.status === 'Approved').length],
            ['Active offers', data.offers.filter((offer) => offer.active).length],
            ['Recorded revenue', formatCurrency(data.purchases.filter((purchase) => purchase.status !== 'cancelled').reduce((sum, purchase) => sum + Number(purchase.total || 0), 0))],
          ].map(([label, value]) => <div key={label} className="admin-summary-card"><div className="admin-summary-head"><span>{label}</span></div><strong>{value}</strong><small>From saved records</small></div>)}
        </div>
        {customers.length === 0 && <Panel title="Start with your first customer" description="No sample customers or activity are loaded. Add real records as your team collects them.">
          <div className="market-admin-actions">
            <Link className="admin-primary-button" to="/admin/customers">Add first customer</Link>
            <Link className="admin-secondary-button" to="/admin/visits">Record a visit</Link>
            <Link className="admin-secondary-button" to="/admin/purchases">Record a purchase</Link>
          </div>
        </Panel>}
        <div className="market-admin-grid">
          <Panel title="Customer records" description="Recent entries"><div className="market-admin-list">{recentCustomers.length ? recentCustomers.map((customer) => <div key={customer.id}><strong>{customer.name}</strong><span>{customerStatus(customer, data)}</span></div>) : <Empty />}</div></Panel>
          <Panel title="Follow-up readiness" description="Based on actual recorded visits and configured thresholds"><p className="market-admin-callout"><strong>{customers.filter((customer) => ['Needs attention', 'Inactive', 'Long inactive'].includes(customerStatus(customer, data))).length}</strong> customers with visit history need review.</p><p className="market-admin-muted">Customers with no visit history are reported separately and are not classified as inactive.</p></Panel>
        </div>
      </>}

      {section === 'customers' && customerId && selectedCustomer && <CustomerProfile customer={selectedCustomer} data={data} />}
      {section === 'customers' && customerId && !selectedCustomer && <Panel title="Customer not found"><Empty>This customer record does not exist in the saved market data.</Empty><Link className="admin-secondary-button" to="/admin/customers">Back to customers</Link></Panel>}
      {section === 'customers' && !customerId && <div className="market-admin-grid market-admin-main-grid">
        <Panel title={editingCustomer ? 'Edit customer' : 'Add customer'} description="Contact permission defaults are off. Collect consent before outreach.">
          <form className="market-admin-form" onSubmit={saveCustomer}>
            <label>Full name<input required value={customerForm.name} onChange={(event) => setCustomerForm({ ...customerForm, name: event.target.value })} /></label>
            <label>Email<input type="email" value={customerForm.email} onChange={(event) => setCustomerForm({ ...customerForm, email: event.target.value })} /></label>
            <label>Mobile number<input required type="tel" autoComplete="tel" value={customerForm.phone} onChange={(event) => setCustomerForm({ ...customerForm, phone: event.target.value })} /></label>
            <label>Location<input value={customerForm.location} onChange={(event) => setCustomerForm({ ...customerForm, location: event.target.value })} /></label>
            <label>Preferred language<select value={customerForm.preferredLanguage} onChange={(event) => setCustomerForm({ ...customerForm, preferredLanguage: event.target.value })}><option>English</option><option>Hindi</option><option>Tamil</option><option>Telugu</option><option>Kannada</option><option>Malayalam</option><option>Other</option></select></label>
            <label>Preferred contact method<select value={customerForm.preferredContactMethod} onChange={(event) => setCustomerForm({ ...customerForm, preferredContactMethod: event.target.value })}><option value="sms">SMS</option><option value="email">Email</option><option value="none">No promotions</option></select></label>
            <div className="market-admin-checks"><label><input type="checkbox" checked={customerForm.emailConsent} onChange={(event) => setCustomerForm({ ...customerForm, emailConsent: event.target.checked })} /> Email consent</label><label><input type="checkbox" checked={customerForm.smsConsent} onChange={(event) => setCustomerForm({ ...customerForm, smsConsent: event.target.checked })} /> SMS consent</label><label><input type="checkbox" checked={customerForm.emailOptOut} onChange={(event) => setCustomerForm({ ...customerForm, emailOptOut: event.target.checked })} /> Email opt-out</label><label><input type="checkbox" checked={customerForm.smsOptOut} onChange={(event) => setCustomerForm({ ...customerForm, smsOptOut: event.target.checked })} /> SMS opt-out</label></div>
            <p className="market-admin-muted">Customer ID is generated when this form is saved. Promotional consent must be recorded explicitly.</p>
            <div className="market-admin-actions"><button className="admin-primary-button" type="submit"><Save size={15} />{editingCustomer ? 'Save changes' : 'Add customer'}</button>{editingCustomer && <button className="admin-secondary-button" type="button" onClick={() => { setEditingCustomer(''); setCustomerForm(emptyCustomer); }}>Cancel</button>}</div>
          </form>
        </Panel>
        <Panel title="Customer directory" description={`${customers.length} saved customer records`}>
          <label className="market-customer-search">Search ID, name, or mobile<input type="search" value={customerSearch} onChange={(event) => { setCustomerSearch(event.target.value); setCustomerPage(0); }} placeholder="MK-100001, name, or phone" /></label>
          <div className="market-admin-table-wrap">
            <table className="admin-table market-admin-customer-table">
              <thead><tr><th>Customer ID</th><th>Name</th><th>Mobile</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{pageCustomers.length ? pageCustomers.map((customer) => <tr key={customer.id}>
                <td>{customer.customerCode}</td><td>{customer.name}</td><td>{maskPhone(customer.phone)}</td><td>{customerStatus(customer, data)}</td>
                <td><div className="market-admin-actions"><Link className="admin-secondary-button" to={`/admin/customers/${customer.id}`}>View</Link><button className="admin-secondary-button" type="button" onClick={() => { setEditingCustomer(customer.id); setCustomerForm({ ...emptyCustomer, ...customer }); }}>Edit</button><button className="admin-secondary-button" type="button" onClick={() => update((current) => ({ ...current, customers: current.customers.map((item) => item.id === customer.id ? { ...item, archived: true } : item), audit: [...current.audit, { id: createRecordId('AUD'), action: `Customer ${customer.customerCode} archived`, date: new Date().toISOString() }] }))}>Archive</button></div></td>
              </tr>) : <tr><td colSpan="5"><Empty>{customers.length ? 'No customers match this search.' : 'No customers yet. Add the first real customer using the form.'}</Empty></td></tr>}</tbody>
            </table>
          </div>
          <div className="market-admin-pagination"><span>Showing {matchingCustomers.length ? customerPage * pageSize + 1 : 0}–{Math.min((customerPage + 1) * pageSize, matchingCustomers.length)} of {matchingCustomers.length}</span><div className="market-admin-actions"><button className="admin-secondary-button" type="button" disabled={customerPage === 0} onClick={() => setCustomerPage((page) => Math.max(0, page - 1))}>Previous</button><button className="admin-secondary-button" type="button" disabled={(customerPage + 1) * pageSize >= matchingCustomers.length} onClick={() => setCustomerPage((page) => page + 1)}>Next</button></div></div>
        </Panel>
      </div>}

      {section === 'visits' && <div className="market-admin-grid market-admin-main-grid">
        <Panel title={editingVisit ? 'Edit visit' : 'Record a visit'}><form className="market-admin-form" onSubmit={saveVisit}><label>Customer<select required value={visitForm.customerId} onChange={(event) => setVisitForm({ ...visitForm, customerId: event.target.value })}><option value="" disabled>Select customer</option>{activeCustomers.map((customer) => <option key={customer.id} value={customer.id}>{customer.customerCode} · {customer.name}</option>)}</select></label><label>Date<input required type="date" value={visitForm.date} onChange={(event) => setVisitForm({ ...visitForm, date: event.target.value })} /></label><label>Time<input required type="time" value={visitForm.time} onChange={(event) => setVisitForm({ ...visitForm, time: event.target.value })} /></label><label>Staff member<input value={visitForm.recordedBy} onChange={(event) => setVisitForm({ ...visitForm, recordedBy: event.target.value })} placeholder="Name of staff member" /></label><label>Notes<input value={visitForm.note} onChange={(event) => setVisitForm({ ...visitForm, note: event.target.value })} placeholder="Optional visit notes" /></label><div className="market-admin-actions"><button className="admin-primary-button" type="submit"><Plus size={15} />{editingVisit ? 'Save visit' : 'Record visit'}</button>{editingVisit && <button type="button" className="admin-secondary-button" onClick={() => { setEditingVisit(''); setVisitForm({ customerId: '', date: today(), time: new Date().toTimeString().slice(0, 5), recordedBy: '', note: '' }); }}>Cancel</button>}</div></form></Panel>
        <Panel title="Visit history"><div className="market-admin-list">{data.visits.length ? [...data.visits].reverse().map((visit) => <div key={visit.id}><div><strong>{customers.find((item) => item.id === visit.customerId)?.customerCode || 'Customer'} · {customers.find((item) => item.id === visit.customerId)?.name || 'Customer removed'}</strong><span>{formatDate(visit.date)} {visit.time || ''} · {visit.note || 'No notes'} · Recorded by {visit.recordedBy || 'Local market staff'}{visit.status === 'voided' ? ' · Voided' : ''}</span></div><div className="market-admin-actions">{visit.status !== 'voided' && <><button className="admin-secondary-button" type="button" onClick={() => { setEditingVisit(visit.id); setVisitForm({ customerId: visit.customerId, date: visit.date, time: visit.time || '12:00', recordedBy: visit.recordedBy || '', note: visit.note || '' }); }}>Edit</button><button className="admin-secondary-button" type="button" onClick={() => { if (window.confirm('Void this visit record? It will remain visible in the audit history.')) update((current) => ({ ...current, visits: current.visits.map((item) => item.id === visit.id ? { ...item, status: 'voided' } : item), audit: [...current.audit, { id: createRecordId('AUD'), action: `Visit ${visit.id} voided`, recordId: visit.id, before: visit, date: new Date().toISOString() }] })); }}>Void visit</button></>}</div></div>) : <Empty />}</div></Panel>
      </div>}

      {section === 'purchases' && <div className="market-admin-grid market-admin-main-grid">
        <Panel title={editingPurchase ? 'Edit purchase' : 'Record a purchase'} description="Add actual receipt data. The subtotal, discount, and final amount are calculated from the saved lines."><form className="market-admin-form" onSubmit={savePurchase}><label>Customer<select required value={purchaseForm.customerId} onChange={(event) => setPurchaseForm({ ...purchaseForm, customerId: event.target.value })}><option value="" disabled>Select customer</option>{activeCustomers.map((customer) => <option key={customer.id} value={customer.id}>{customer.customerCode} · {customer.name}</option>)}</select></label><label>Receipt or transaction number<input required value={purchaseForm.receiptNumber} onChange={(event) => setPurchaseForm({ ...purchaseForm, receiptNumber: event.target.value })} /></label><label>Date<input required type="date" value={purchaseForm.date} onChange={(event) => setPurchaseForm({ ...purchaseForm, date: event.target.value })} /></label><div className="market-product-lines">{purchaseLines.map((item, index) => <div className="market-product-line" key={index}><label>Product<input required value={item.product} onChange={(event) => setPurchaseLines(purchaseLines.map((line, i) => i === index ? { ...line, product: event.target.value } : line))} /></label><label>Category<input required value={item.category || ''} onChange={(event) => setPurchaseLines(purchaseLines.map((line, i) => i === index ? { ...line, category: event.target.value } : line))} /></label><label>Qty<input required min="0.001" step="0.001" type="number" value={item.quantity} onChange={(event) => setPurchaseLines(purchaseLines.map((line, i) => i === index ? { ...line, quantity: event.target.value } : line))} /></label><label>Unit price<input required min="0" step="0.01" type="number" value={item.unitPrice} onChange={(event) => setPurchaseLines(purchaseLines.map((line, i) => i === index ? { ...line, unitPrice: event.target.value } : line))} /></label>{purchaseLines.length > 1 && <button className="market-icon-button" type="button" aria-label={`Remove product line ${index + 1}`} onClick={() => setPurchaseLines(purchaseLines.filter((_, i) => i !== index))}><Trash2 size={14} /></button>}</div>)}</div><label>Discount amount<input min="0" step="0.01" type="number" value={purchaseForm.discount} onChange={(event) => setPurchaseForm({ ...purchaseForm, discount: event.target.value })} /></label><p className="market-admin-muted">Subtotal: {formatCurrency(purchaseLines.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0))} · Final total: {formatCurrency(purchaseLines.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0) - Number(purchaseForm.discount || 0))}</p><div className="market-admin-actions"><button type="button" className="admin-secondary-button" onClick={() => setPurchaseLines([...purchaseLines, { product: '', category: '', quantity: 1, unitPrice: '' }])}><Plus size={14} /> Add product</button><button className="admin-primary-button" type="submit">{editingPurchase ? 'Save changes' : 'Save purchase'}</button>{editingPurchase && <button type="button" className="admin-secondary-button" onClick={() => { setEditingPurchase(''); setPurchaseForm({ customerId: '', date: today(), receiptNumber: '', discount: 0 }); setPurchaseLines([{ product: '', category: '', quantity: 1, unitPrice: '' }]); }}>Cancel</button>}</div></form></Panel>
        <Panel title="Purchase history"><div className="market-admin-list">{data.purchases.length ? [...data.purchases].reverse().map((purchase) => <div key={purchase.id}><div><strong>{purchase.receiptNumber} · {customers.find((item) => item.id === purchase.customerId)?.customerCode || 'Customer removed'} · {formatCurrency(purchase.total)}</strong><span>{formatDate(purchase.date)} · {purchase.items.map((item) => `${item.product} × ${item.quantity}`).join(', ')}{purchase.discount ? ` · Discount ${formatCurrency(purchase.discount)}` : ''}</span><small>{purchase.status === 'cancelled' ? 'Cancelled; excluded from revenue' : 'Recorded'}</small></div>{purchase.status !== 'cancelled' && <div className="market-admin-actions"><button className="admin-secondary-button" type="button" onClick={() => { setEditingPurchase(purchase.id); setPurchaseForm({ customerId: purchase.customerId, date: purchase.date, receiptNumber: purchase.receiptNumber || '', discount: purchase.discount || 0 }); setPurchaseLines(purchase.items.map((item) => ({ category: '', ...item }))); }}>Edit</button><button className="admin-secondary-button" type="button" onClick={() => { if (window.confirm(`Cancel receipt ${purchase.receiptNumber}? The audit record will be retained.`)) update((current) => ({ ...current, purchases: current.purchases.map((item) => item.id === purchase.id ? { ...item, status: 'cancelled' } : item), audit: [...current.audit, { id: createRecordId('AUD'), action: `Purchase ${purchase.receiptNumber} cancelled`, date: new Date().toISOString() }] })); }}>Cancel purchase</button></div>}</div>) : <Empty />}</div></Panel>
      </div>}

      {section === 'intelligence' && <Panel
        title="Customer activity status"
        description={`Recently active ≤${data.settings.recentlyActiveDays} days · Needs attention ≤${data.settings.needsAttentionDays} days · Inactive ≤${data.settings.inactivityDays} days · Long inactive >${data.settings.inactivityDays} days.`}
      >
        <div className="market-followup-tools">
          <label>Offer for follow-up drafts
            <select value={followupOfferId} onChange={(event) => setFollowupOfferId(event.target.value)}>
              <option value="">Select an active offer</option>
              {data.offers.filter((offer) => offer.active).map((offer) => <option key={offer.id} value={offer.id}>{offer.title}</option>)}
            </select>
          </label>
          <button className="admin-primary-button" type="button" onClick={checkCustomersForFollowup}>Check customers for follow-up</button>
        </div>
        <div className="market-admin-table-wrap"><table className="admin-table"><thead><tr>
          <th>Customer</th><th>Last visit</th><th>Days</th><th>Last purchase</th><th>Visits</th><th>Spending</th><th>Status</th><th>Suggested action</th>
        </tr></thead><tbody>{activeCustomers.length ? activeCustomers.map((customer) => {
          const date = lastVisit(customer, data);
          const days = date ? Math.max(0, Math.floor((new Date(`${today()}T00:00:00`) - new Date(`${date}T00:00:00`)) / 86400000)) : null;
          const purchases = data.purchases.filter((purchase) => purchase.customerId === customer.id && purchase.status !== 'cancelled');
          const lastPurchase = [...purchases].sort((a, b) => b.date.localeCompare(a.date))[0];
          const totalSpent = purchases.reduce((sum, purchase) => sum + Number(purchase.total || 0), 0);
          const action = days === null ? 'Record first visit' : days <= data.settings.recentlyActiveDays ? 'No follow-up needed' : 'Review history and consent before preparing an offer';
          return <tr key={customer.id}>
            <td><Link to={`/admin/customers/${customer.id}`}>{customer.customerCode} · {customer.name}</Link></td>
            <td>{date ? formatDate(date) : 'No visit recorded'}</td><td>{days ?? '—'}</td>
            <td>{lastPurchase ? formatDate(lastPurchase.date) : '—'}</td><td>{data.visits.filter((visit) => visit.customerId === customer.id && visit.status !== 'voided').length}</td>
            <td>{formatCurrency(totalSpent)}</td><td><span className="market-status-pill">{customerStatus(customer, data)}</span></td><td>{action}</td>
          </tr>;
        }) : <tr><td colSpan="8"><Empty /></td></tr>}</tbody></table></div>
        <p className="market-admin-muted">These are transparent operational rules, not a churn prediction. Customers with no visit history are not classified as inactive.</p>
      </Panel>}

      {section === 'offers' && <div className="market-admin-grid market-admin-main-grid">
        <Panel title={editingOffer ? 'Edit offer' : 'Create offer'}><form className="market-admin-form" onSubmit={saveOffer}><label>Offer title<input required value={offerForm.title} onChange={(event) => setOfferForm({ ...offerForm, title: event.target.value })} /></label><label>Discount<input value={offerForm.discount} onChange={(event) => setOfferForm({ ...offerForm, discount: event.target.value })} placeholder="e.g. 10%" /></label><label>Code<input value={offerForm.code} onChange={(event) => setOfferForm({ ...offerForm, code: event.target.value })} /></label><label>Description<textarea required rows="3" value={offerForm.description} onChange={(event) => setOfferForm({ ...offerForm, description: event.target.value })} /></label><button className="admin-primary-button" type="submit">{editingOffer ? 'Save offer' : 'Add offer'}</button></form><hr className="market-admin-divider" /><h3>Prepare a message draft</h3><p className="market-admin-muted">Only consented, non-opted-out channels are eligible. Each draft requires review.</p>{customers.length && data.offers.length ? <form className="market-admin-form" onSubmit={prepareMessage}><label>Customer{selectCustomers}</label><label>Offer<select required name="offerId" defaultValue=""><option value="" disabled>Select offer</option>{data.offers.filter((offer) => offer.active).map((offer) => <option key={offer.id} value={offer.id}>{offer.title}</option>)}</select></label><label>Channel<select name="channel"><option value="email">Email</option><option value="sms">SMS</option></select></label><button className="admin-primary-button" type="submit">Prepare draft</button></form> : <Empty>Save at least one customer and one offer before preparing a draft.</Empty>}</Panel>
        <Panel title="Offer history"><div className="market-admin-list">{data.offers.length ? data.offers.map((offer) => <div key={offer.id}>
          <strong>{offer.title} {offer.discount && `· ${offer.discount}`}</strong>
          <span>{offer.description} {offer.code && `Code: ${offer.code}`} · {offer.active ? 'Active' : 'Inactive'}</span>
          <div className="market-admin-actions">
            <button className="admin-secondary-button" type="button" onClick={() => { setEditingOffer(offer.id); setOfferForm(offer); }}>Edit</button>
            <button className="admin-secondary-button" type="button" onClick={() => update((current) => ({
              ...current,
              offers: current.offers.map((item) => item.id === offer.id ? { ...item, active: !item.active } : item),
            }))}>{offer.active ? 'Deactivate' : 'Activate'}</button>
          </div>
        </div>) : <Empty />}</div></Panel>
      </div>}

      {(section === 'approvals' || section === 'history') && <Panel
        title={section === 'approvals' ? 'Messages awaiting review' : 'Prepared message audit'}
        description="Review sample drafts and approval history. Demo messages are not delivered."
      >
        <div className="market-admin-list">
          {(section === 'approvals'
            ? data.messages.filter((message) => message.status === 'Pending review')
            : [...data.messages].reverse()).length
            ? (section === 'approvals'
              ? data.messages.filter((message) => message.status === 'Pending review')
              : [...data.messages].reverse()).map((message) => {
                const customer = customers.find((item) => item.id === message.customerId);
                const offer = data.offers.find((item) => item.id === message.offerId);
                const visit = customer ? lastVisit(customer, data) : '';
                const daysSinceVisit = visit
                  ? Math.max(0, Math.floor((new Date(`${today()}T00:00:00`) - new Date(`${visit}T00:00:00`)) / 86400000))
                  : null;
                const hasConsent = customer && (message.channel === 'email'
                  ? customer.emailConsent && !customer.emailOptOut && customer.email === message.contact
                  : customer.smsConsent && !customer.smsOptOut && customer.phone === message.contact);
                return <article className="market-message-card" key={message.id}>
                  <div className="market-message-meta">
                    <strong>{customer?.name || 'Customer removed'} · {customer?.customerCode || ''}</strong>
                    <span>{message.channel.toUpperCase()} · {maskContact(message)} · {offer?.title || 'Offer removed'}</span>
                    <span className="market-status-pill">{message.status} · demo only</span>
                  </div>
                  <p className="market-admin-muted">
                    Last visit: {visit || 'No visit recorded'} · Days since visit: {daysSinceVisit ?? '—'} ·
                    {' '}Promotional consent: {hasConsent ? 'valid for this recipient' : 'not valid'}
                  </p>
                  {messageEdit?.id === message.id
                    ? <div className="market-admin-form">
                      <label>Recipient<input type={message.channel === 'email' ? 'email' : 'tel'} value={messageEdit.contact} onChange={(event) => setMessageEdit({ ...messageEdit, contact: event.target.value })} /></label>
                      <label>Draft content<textarea rows="4" value={messageEdit.content} onChange={(event) => setMessageEdit({ ...messageEdit, content: event.target.value })} /></label>
                      <div className="market-admin-actions">
                        <button className="admin-primary-button" type="button" onClick={() => reviewMessage(message.id, '', messageEdit)}>Save edit</button>
                        <button className="admin-secondary-button" type="button" onClick={() => setMessageEdit(null)}>Cancel</button>
                      </div>
                    </div>
                    : <p className="market-message-content">{message.content}</p>}
                  <div className="market-admin-audit">{message.audit.map((entry, index) => <span key={`${entry.action}-${index}`}>{entry.action} · {new Date(entry.date).toLocaleString()}</span>)}</div>
                  {section === 'approvals' && !messageEdit && <div className="market-admin-actions">
                    <button className="admin-secondary-button" type="button" onClick={() => setMessageEdit({ id: message.id, content: message.content, contact: message.contact })}>Edit draft</button>
                    <button className="admin-secondary-button" type="button" onClick={() => reviewMessage(message.id, 'Rejected')}>Reject</button>
                    <button className="admin-primary-button" type="button" onClick={() => reviewMessage(message.id, 'Approved')}>Approve sample draft</button>
                  </div>}
                  {section === 'history' && message.status === 'Approved' && messageEdit?.id !== message.id && <div className="market-admin-actions">
                    <button className="admin-secondary-button" type="button" onClick={() => setMessageEdit({ id: message.id, content: message.content, contact: message.contact })}>Edit · re-review required</button>
                  </div>}
                </article>;
              })
            : <Empty>{section === 'approvals' ? 'No drafts are awaiting review.' : 'No message drafts or review actions recorded.'}</Empty>}
        </div>
      </Panel>}

      {section === 'reports' && <div className="market-admin-grid">
        <Panel title="Export records" description="Exports are generated in your browser from saved records. Contact information is masked.">
          <div className="market-report-actions">
            <button className="admin-primary-button" type="button" onClick={() => csvDownload('churniq-customers.csv', [
              ['Customer ID', 'Name', 'Email (masked)', 'Mobile (masked)', 'Location', 'Email consent', 'SMS consent'],
              ...customers.map((customer) => [customer.customerCode, customer.name, maskEmail(customer.email), maskPhone(customer.phone), customer.location, customer.emailConsent && !customer.emailOptOut, customer.smsConsent && !customer.smsOptOut]),
            ])}><Download size={15} />Export customers</button>
            <button className="admin-secondary-button" type="button" onClick={() => csvDownload('churniq-visits.csv', [
              ['Customer ID', 'Date', 'Time', 'Recorded by', 'Status', 'Note'],
              ...data.visits.map((visit) => [customers.find((customer) => customer.id === visit.customerId)?.customerCode, visit.date, visit.time, visit.recordedBy, visit.status || 'recorded', visit.note]),
            ])}><Download size={15} />Export visits</button>
            <button className="admin-secondary-button" type="button" onClick={() => csvDownload('churniq-purchases.csv', [
              ['Customer ID', 'Receipt', 'Date', 'Products', 'Subtotal', 'Discount', 'Final amount', 'Status'],
              ...data.purchases.map((purchase) => [customers.find((customer) => customer.id === purchase.customerId)?.customerCode, purchase.receiptNumber, purchase.date, purchase.items.map((item) => `${item.product} (${item.category}) x${item.quantity}`).join('; '), purchase.subtotal, purchase.discount, purchase.total, purchase.status || 'recorded']),
            ])}><Download size={15} />Export purchases</button>
          </div>
        </Panel>
        <Panel title="Record totals"><div className="market-admin-list">{[
          ['Customers', customers.length],
          ['Valid visits', data.visits.filter((visit) => visit.status !== 'voided').length],
          ['Recorded purchases', data.purchases.filter((purchase) => purchase.status !== 'cancelled').length],
          ['Active offers', data.offers.filter((offer) => offer.active).length],
          ['Pending approvals', data.messages.filter((message) => message.status === 'Pending review').length],
          ['Approved, not sent', data.messages.filter((message) => message.status === 'Approved').length],
          ['Messages sent', data.messages.filter((message) => message.status === 'Sent').length],
          ['Recorded revenue', formatCurrency(revenue)],
        ].map(([key, value]) => <div key={key}><strong>{key}</strong><span>{value}</span></div>)}</div></Panel>
      </div>}

      {section === 'settings' && <div className="market-admin-grid">
        <Panel title="Market profile" description="Configure this development workspace for your physical retail market.">
          <form className="market-admin-form" key={`market-${JSON.stringify(data.settings)}`} onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const recentlyActiveDays = Number(form.get('recentlyActiveDays'));
            const needsAttentionDays = Number(form.get('needsAttentionDays'));
            const inactivityDays = Number(form.get('inactivityDays'));
            if (recentlyActiveDays >= needsAttentionDays || needsAttentionDays >= inactivityDays) {
              setNotice('Follow-up thresholds must be in increasing order.');
              return;
            }
            if (!update((current) => ({
              ...current,
              settings: {
                ...current.settings,
                marketName: String(form.get('marketName')).trim(),
                marketLocation: String(form.get('marketLocation')).trim(),
                marketContact: String(form.get('marketContact')).trim(),
                categories: String(form.get('categories')).split(',').map((item) => item.trim()).filter(Boolean),
                recentlyActiveDays,
                needsAttentionDays,
                inactivityDays,
              },
            }))) return;
            setNotice('Market profile and follow-up rules saved.');
          }}>
            <label>Market name<input name="marketName" defaultValue={data.settings.marketName || ''} /></label>
            <label>Location<input name="marketLocation" defaultValue={data.settings.marketLocation || ''} /></label>
            <label>Contact details<input name="marketContact" defaultValue={data.settings.marketContact || ''} /></label>
            <label>Product categories, comma-separated<input name="categories" defaultValue={(data.settings.categories || []).join(', ')} placeholder="Groceries, Produce, Household" /></label>
            <label>Recently active through (days)<input required name="recentlyActiveDays" min="1" type="number" defaultValue={data.settings.recentlyActiveDays} /></label>
            <label>Needs attention through (days)<input required name="needsAttentionDays" min="2" type="number" defaultValue={data.settings.needsAttentionDays} /></label>
            <label>Inactive through (days)<input required name="inactivityDays" min="3" type="number" defaultValue={data.settings.inactivityDays} /></label>
            <button className="admin-primary-button" type="submit"><Save size={15} />Save settings</button>
          </form>
        </Panel>
        <Panel title="Demo data and privacy">
          <p>The 500 built-in shoppers and their purchase histories are fictional sample data. Records you add in this demo are stored in this browser only and are not shared across devices.</p>
          <p>This app does not send SMS, WhatsApp, or email. Demo approvals are saved as review records only. Live customer data requires the retail Supabase schema and an authorized staff account.</p>
          <button className="admin-danger-button" type="button" onClick={() => {
            if (window.confirm('Delete all ChurnIQ market administrator records in this browser? This cannot be undone.')) {
              if (update(() => createEmptyMarketData())) setNotice('Local market records cleared.');
            }
          }}>Clear market records</button>
        </Panel>
      </div>}
    </div>
  );
}
