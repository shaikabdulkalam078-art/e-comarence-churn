import { Gauge, LogOut } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import AdminSidebar from '../../components/AdminSidebar.jsx';

export default function AdminLayout() {
  const navigate = useNavigate();
  const handleLogout = () => {
    navigate('/', { replace: true });
  };

  return (
    <div className="admin-shell">
      <AdminSidebar onLogout={handleLogout} />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <div className="admin-topbar-badge"><Gauge size={15} /></div>
            <div>
              <p className="admin-topbar-eyebrow">ChurnIQ</p>
              <h1>Market administration</h1>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-user-pill">Local development</span>
            <button type="button" className="admin-topbar-logout" onClick={handleLogout} aria-label="Exit market administration">
              <LogOut size={15} />
              Logout
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
