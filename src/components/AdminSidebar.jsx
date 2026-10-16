import { ClipboardCheck, FileClock, FileText, Footprints, LayoutDashboard, LogOut, Percent, Settings, ShieldAlert, ShoppingBag, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/visits', label: 'Visits', icon: Footprints },
  { to: '/admin/purchases', label: 'Purchases', icon: ShoppingBag },
  { to: '/admin/intelligence', label: 'Customer Intelligence', icon: ShieldAlert },
  { to: '/admin/offers', label: 'Offers & Discounts', icon: Percent },
  { to: '/admin/approvals', label: 'Message Approvals', icon: ClipboardCheck },
  { to: '/admin/history', label: 'Message History', icon: FileClock },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminSidebar({ onLogout }) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar-brand">
        <div className="admin-brand-mark">
          <LayoutDashboard size={18} />
        </div>
        <div className="admin-brand-copy">
          <strong>ChurnIQ</strong>
          <span>Customer Intelligence</span>
        </div>
      </div>

      <div className="admin-sidebar-section">MARKET ADMIN</div>
      <nav className="admin-nav" aria-label="Admin dashboard navigation">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin'}
            className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
          >
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <div className="admin-footer-brand">
          <span className="admin-footer-badge">ChurnIQ</span>
          <small>Customer Intelligence</small>
        </div>
        <button type="button" className="admin-logout-button" onClick={onLogout}>
          <LogOut size={15} />
          Logout
        </button>
      </div>
    </aside>
  );
}
