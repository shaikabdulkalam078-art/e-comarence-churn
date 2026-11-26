import { ArrowRight, BarChart3, BadgePercent, CircleHelp, Leaf, Search, ShoppingBasket, Sparkles, UserRoundPlus, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOutletContext } from 'react-router-dom';

export default function SupermarketHome() {
  const { customers } = useOutletContext();
  return (
    <div className="cq-content">
      <section className="cq-module-hero">
        <div className="cq-module-copy">
          <div className="cq-eyebrow"><span className="cq-eyebrow-line" /> SUPERMARKET · CUSTOMER INTELLIGENCE</div>
          <h1>Supermarket Customer<br /><em>Intelligence</em></h1>
          <p>Get to know your shoppers, understand their rhythms, and make every return visit feel personal.</p>
          <div className="cq-module-actions"><Link to="/supermarket/dashboard" className="cq-primary-button">Open dashboard <ArrowRight size={16} /></Link><Link to="/supermarket/overview" className="cq-quiet-link"><CircleHelp size={15} /> How it works</Link></div>
        </div>
        <div className="cq-market-illustration"><div className="cq-market-ring ring-one" /><div className="cq-market-ring ring-two" /><div className="cq-market-center"><ShoppingBasket size={34} /></div><div className="cq-market-chip chip-one"><Leaf size={14} /> Fresh insights</div><div className="cq-market-chip chip-two"><UsersRound size={14} /> {customers.length} profiles</div></div>
      </section>
      <div className="cq-demo-banner"><span><Sparkles size={16} /></span><div><strong>Portfolio demo · sample data</strong><small>Sample customer and purchase records are fictional. New registrations are stored in this browser only.</small></div><span className="cq-banner-count">{customers.length} profiles</span></div>
      <section className="cq-entry-section">
        <div className="cq-section-title"><div><div className="cq-eyebrow"><span className="cq-eyebrow-line" /> GET STARTED</div><h2>What would you like to do?</h2></div><p>Choose a customer workflow to continue.</p></div>
        <div className="cq-workflow-grid">
          <Link to="/supermarket/customers/new" className="cq-workflow-card"><span className="cq-workflow-icon"><UserRoundPlus size={21} /></span><span className="cq-workflow-step">01 · NEW CUSTOMER ID</span><h3>Welcome someone new.</h3><p>Register a customer with their name and phone number. Generate a local demo ID in seconds.</p><span className="cq-workflow-link">Register new customer <ArrowRight size={15} /></span></Link>
          <Link to="/supermarket/customers/search" className="cq-workflow-card highlight"><span className="cq-workflow-icon"><Search size={21} /></span><span className="cq-workflow-step">02 · OLD CUSTOMER ID</span><h3>Find your regulars.</h3><p>Search a sample customer and explore their profile, visits, purchase history, and bills.</p><span className="cq-workflow-link">Find existing customer <ArrowRight size={15} /></span></Link>
        </div>
      </section>
      <section className="cq-shortcut-row">
        <Link to="/supermarket/dashboard"><BarChart3 size={17} /><span><strong>Customer analytics</strong><small>Explore demo trends and risk distribution</small></span><ArrowRight size={15} /></Link>
        <Link to="/supermarket/offers"><BadgePercent size={17} /><span><strong>Smart offers</strong><small>Review local offer drafts and coupons</small></span><ArrowRight size={15} /></Link>
      </section>
    </div>
  );
}
