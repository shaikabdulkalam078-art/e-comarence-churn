import { ClipboardCheck, FileClock, FileText, Footprints, Info, LayoutDashboard, LogOut, Percent, Search, Settings, ShieldAlert, ShoppingBag, UserPlus, X } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/overview', label: 'How it works', icon: Info },
  { to: '/admin/customers/new', label: 'New customer', icon: UserPlus },
  { to: '/admin/customers/search', label: 'Find customer', icon: Search },
  { to: '/admin/visits', label: 'Visits', icon: Footprints },
  { to: '/admin/purchases', label: 'Purchases', icon: ShoppingBag },
  { to: '/admin/intelligence', label: 'Customer Intelligence', icon: ShieldAlert },
  { to: '/admin/offers', label: 'Offers & Discounts', icon: Percent },
  { to: '/admin/approvals', label: 'Message Approvals', icon: ClipboardCheck },
  { to: '/admin/history', label: 'Message History', icon: FileClock },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminSidebar({ onLogout, onNavigate, onClose, isOpen, isSigningOut, isAuthenticated }) {
  const navigate = useNavigate();

  return (
    <aside className={`admin-sidebar${isOpen ? ' is-open' : ''}`}>
      <div className="admin-sidebar-heading">
        <div className="admin-sidebar-brand">
          <div className="admin-brand-mark">
            <LayoutDashboard size={18} />
          </div>
          <div className="admin-brand-copy">
            <strong>ChurnIQ Market</strong>
            <span>Shop owner workspace</span>
          </div>
        </div>
        <button type="button" className="admin-sidebar-close" onClick={onClose} aria-label="Close navigation"><X size={18} /></button>
      </div>

      <div className="admin-sidebar-section">SHOP OPERATIONS</div>
      <nav className="admin-nav" aria-label="Admin dashboard navigation">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin'}
            className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
            onClick={onNavigate}
          >
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <div className="admin-footer-brand">
          <span className="admin-footer-badge">ChurnIQ</span>
          <small>Market operations</small>
        </div>
        <button type="button" className="admin-logout-button" onClick={isAuthenticated ? onLogout : () => navigate('/')} disabled={isSigningOut}>
          <LogOut size={15} />
          {isSigningOut ? 'Signing out…' : isAuthenticated ? 'Sign out' : 'Exit demo'}
        </button>
      </div>
    </aside>
  );
}
