import { useEffect, useState } from 'react';
import { Activity, ArrowLeft, BarChart3, CircleHelp, LayoutDashboard, Leaf, Menu, Percent, Search, ShieldCheck, Sparkles, Store, UserRoundPlus, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { demoCustomers } from '../../data/marketDemoData.js';
import { getLocalCustomers, getLocalOffers, saveLocalOffers } from '../../data/churniqDemoStore.js';

const navigation = [
  { to: '/supermarket', label: 'Home', icon: Store, end: true },
  { to: '/supermarket/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/supermarket/analytics', label: 'Customer analytics', icon: BarChart3 },
  { to: '/supermarket/customers/new', label: 'New customer ID', icon: UserRoundPlus },
  { to: '/supermarket/customers/search', label: 'Find a customer', icon: Search },
  { to: '/supermarket/churn', label: 'Churn prediction', icon: Activity },
  { to: '/supermarket/offers', label: 'Smart offers', icon: Percent },
  { to: '/supermarket/overview', label: 'How it works', icon: CircleHelp },
];

export default function SupermarketLayout() {
  const location = useLocation();
  const [customers, setCustomers] = useState(demoCustomers);
  const [offers, setOffers] = useState([]);
  const [storageError, setStorageError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    try {
      setCustomers([...demoCustomers, ...getLocalCustomers()]);
      setOffers(getLocalOffers());
    } catch (error) {
      setStorageError(error.message);
    }
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const updateOffers = (nextOffers) => {
    try {
      saveLocalOffers(nextOffers);
      setOffers(nextOffers);
      setStorageError('');
      return true;
    } catch (error) {
      setStorageError(`Could not save this demo offer: ${error.message}`);
      return false;
    }
  };

  return (
    <div className="cq-shell">
      {menuOpen && <button className="cq-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`cq-sidebar${menuOpen ? ' is-open' : ''}`}>
        <Link to="/supermarket" className="cq-brand"><span className="cq-brand-mark"><Leaf size={19} /></span><span><strong>CHURNIQ</strong><small>SUPERMARKET INTELLIGENCE</small></span></Link>
        <div className="cq-demo-status"><span className="cq-status-dot" /> PORTFOLIO DEMO <b>LOCAL DATA</b></div>
        <p className="cq-nav-label">WORKSPACE</p>
        <nav className="cq-side-nav" aria-label="Supermarket navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `cq-nav-link${isActive ? ' active' : ''}`}>
              <Icon size={17} /><span>{label}</span>{label === 'Smart offers' && offers.filter((offer) => offer.status === 'Pending review').length > 0 && <b>{offers.filter((offer) => offer.status === 'Pending review').length}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="cq-sidebar-bottom">
          <div className="cq-privacy-note"><ShieldCheck size={16} /><span><strong>Demo-safe workspace</strong><small>Sample records stay in this browser.</small></span></div>
          <Link to="/" className="cq-back-link"><ArrowLeft size={15} /> Back to main home</Link>
          <small className="cq-copyright">CHURNIQ · CUSTOMER RETENTION STUDIO</small>
        </div>
        <button type="button" className="cq-mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={20} /></button>
      </aside>
      <div className="cq-main">
        <header className="cq-topbar">
          <button type="button" className="cq-menu-toggle" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
          <div className="cq-breadcrumb"><span>SUPERMARKET</span><i>/</i><strong>{location.pathname === '/supermarket' ? 'HOME' : location.pathname.split('/').pop().replaceAll('-', ' ').toUpperCase()}</strong></div>
          <div className="cq-topbar-right"><span className="cq-data-pill"><span /> Sample data only</span><span className="cq-avatar">CQ</span></div>
        </header>
        {storageError && <div className="cq-storage-alert" role="alert">{storageError}</div>}
        <main className="cq-page">
          <Outlet context={{ customers, setCustomers, offers, updateOffers, storageError }} />
        </main>
      </div>
    </div>
  );
}
