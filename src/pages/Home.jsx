import { ArrowRight, BadgePercent, BarChart3, Search, ShoppingBasket, UserRoundPlus, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <main className="ci-landing">
      <header className="ci-nav">
        <Link to="/" className="ci-logo"><span>CI</span><strong>ChurnIQ Market</strong></Link>
        <nav aria-label="Main navigation"><Link to="/admin">Dashboard</Link><Link to="/overview">Overview</Link></nav>
        <Link to="/admin" className="ci-nav-cta">Market dashboard <ArrowRight size={15} /></Link>
      </header>

      <section className="ci-hero">
        <div className="ci-hero-copy">
          <span className="ci-eyebrow"><span className="ci-live-dot" /> SMART CUSTOMER & PURCHASE MANAGEMENT</span>
          <h1>Good relationships.<br /><em>Better business.</em></h1>
          <p>Everything for everyday living, from fresh produce and groceries to home essentials, with thoughtful rewards that bring customers back.</p>
          <div className="ci-hero-links"><Link to="/admin" className="ci-button ci-button-primary">Open dashboard <ArrowRight size={16} /></Link><Link to="/overview" className="ci-text-link">Explore ChurnIQ <ArrowRight size={14} /></Link></div>
          <div className="ci-trust-note"><span /> Your real customer data stays separate from every demo record.</div>
        </div>
        <div className="ci-hero-art" aria-hidden="true"><div className="ci-art-orbit one" /><div className="ci-art-orbit two" /><div className="ci-art-bag"><ShoppingBasket size={48} /></div><div className="ci-art-chip"><UsersRound size={15} /> Customer first</div><div className="ci-art-card"><span>MARKET INSIGHT</span><strong>Every visit<br />counts.</strong><i><BarChart3 size={16} /> Personal, not generic</i></div></div>
      </section>

      <section className="ci-entry-section">
        <div className="ci-section-head"><div><span className="ci-eyebrow">GET STARTED</span><h2>How can we help?</h2></div><p>Choose an option to continue.</p></div>
        <div className="ci-entry-grid">
          <article className="ci-entry-card"><span className="ci-entry-icon"><UserRoundPlus size={21} /></span><span className="ci-entry-label">NEW CUSTOMER ID</span><h3>Welcome to your local market.</h3><p>Register a customer with a name and phone number and create a unique ID.</p><Link to="/admin/customers/new">Register new customer <ArrowRight size={16} /></Link></article>
          <article className="ci-entry-card featured"><span className="ci-entry-icon"><Search size={21} /></span><span className="ci-entry-label">OLD CUSTOMER ID</span><h3>Good to see you again.</h3><p>Find an existing customer, explore recorded purchases, and view bills and example offers.</p><Link to="/admin/customers/search">Find existing customer <ArrowRight size={16} /></Link></article>
        </div>
        <div className="ci-demo-callout"><BadgePercent size={17} /><span><strong>500 sample customers ready:</strong> Explore fictional purchase histories with IDs DEMO-1001 through DEMO-1500. Demo data is clearly labelled and never saved as live records.</span><Link to="/admin/customers/search">Explore customers <ArrowRight size={14} /></Link></div>
        <div className="ci-market-categories" aria-label="Market departments">
          {['Fresh produce', 'Groceries', 'Dairy & bakery', 'Home care', 'Personal care', 'Pet supplies'].map((category) => <span key={category}><ShoppingBasket size={13} />{category}</span>)}
        </div>
      </section>
      <footer className="ci-footer"><span>ChurnIQ Market</span><span>Customer care, with a little more insight.</span></footer>
    </main>
  );
}
