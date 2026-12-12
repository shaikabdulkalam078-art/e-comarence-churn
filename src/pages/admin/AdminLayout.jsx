import { useEffect, useState } from 'react';
import { AlertTriangle, Gauge, LogOut, Menu, X } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import AdminSidebar from '../../components/AdminSidebar.jsx';
import { supabase } from '../../lib/supabase.js';
import { getRetailMarketForUser } from '../../lib/retailMarket.js';

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [market, setMarket] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [marketLoading, setMarketLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [marketError, setMarketError] = useState('');
  const [authActionError, setAuthActionError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isDarkExperience = location.pathname === '/admin'
    || location.pathname === '/admin/customers/new'
    || location.pathname === '/admin/customers/search';

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user || null);
      setAuthLoading(false);
      setAuthError('');
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setAuthError(`Unable to restore the staff session: ${error.message}`);
        setUser(data.session?.user || null);
        setAuthLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setAuthError(`Unable to restore the staff session: ${error.message || 'Unknown error'}`);
        setAuthLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setMarket(null);
    setMarketError('');

    if (!user || !supabase) {
      setMarketLoading(false);
      return () => {
        active = false;
      };
    }

    setMarketLoading(true);
    getRetailMarketForUser(user.id)
      .then((marketRecord) => {
        if (active) setMarket(marketRecord);
      })
      .catch((error) => {
        if (active) setMarketError(error.message || 'Unable to load the market for this staff account.');
      })
      .finally(() => {
        if (active) setMarketLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const handleSignIn = async (event) => {
    event.preventDefault();
    setAuthActionError('');

    if (!supabase) {
      setAuthActionError('Supabase is not configured. Add the public project URL and anon key to your local environment.');
      return;
    }

    setIsSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        setAuthActionError(`Sign-in failed: ${error.message}`);
        return;
      }
      setPassword('');
    } catch (error) {
      setAuthActionError(`Sign-in failed: ${error.message || 'Check your connection and try again.'}`);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase || !user) {
      navigate('/');
      return;
    }
    setAuthActionError('');
    setIsSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthActionError(`Sign-out failed: ${error.message}`);
        return;
      }
      navigate('/');
    } catch (error) {
      setAuthActionError(`Sign-out failed: ${error.message || 'Check your connection and try again.'}`);
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className={`admin-shell${isDarkExperience ? ' ci-dark-shell' : ''}${location.pathname === '/admin' ? ' ci-owner-dashboard-shell' : ''}`}>
      {isMenuOpen && <button type="button" className="admin-sidebar-backdrop" onClick={() => setIsMenuOpen(false)} aria-label="Close navigation" />}
      <AdminSidebar
        onLogout={handleSignOut}
        onNavigate={() => setIsMenuOpen(false)}
        onClose={() => setIsMenuOpen(false)}
        isOpen={isMenuOpen}
        isSigningOut={isSigningOut}
        isAuthenticated={Boolean(user)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="admin-menu-button" onClick={() => setIsMenuOpen(true)} aria-label="Open navigation">
            <Menu size={18} />
          </button>
          <div className="admin-topbar-title">
            <div className="admin-topbar-badge"><Gauge size={15} /></div>
            <div>
              <p className="admin-topbar-eyebrow">SHOP OWNER WORKSPACE</p>
              <h1>{market?.name || 'Shop overview'}</h1>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <span className={`admin-user-pill${user ? ' is-connected' : ''}`}>
              {authLoading ? 'Checking staff session' : user ? (user.email || 'Staff signed in') : 'Staff sign-in required'}
            </span>
            {user && (
              <button type="button" className="admin-topbar-logout" onClick={handleSignOut} disabled={isSigningOut} aria-label="Sign out">
                <LogOut size={15} />
                {isSigningOut ? 'Signing out' : 'Sign out'}
              </button>
            )}
          </div>
        </header>

        <main className="admin-content">
          {!user && !authLoading && (
            <section className="admin-access-panel" aria-labelledby="admin-access-title">
              <div className="admin-access-copy">
                <span className="market-eyebrow">SECURE STAFF ACCESS</span>
                <h2 id="admin-access-title">Sign in to your market</h2>
                <p>Customer information is available only to authenticated staff assigned to this market.</p>
              </div>
              {supabase ? (
                <form className="admin-sign-in-form" onSubmit={handleSignIn}>
                  <label>
                    <span>Work email</span>
                    <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
                  </label>
                  <label>
                    <span>Password</span>
                    <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
                  </label>
                  <button type="submit" className="market-primary-button" disabled={isSigningIn}>
                    {isSigningIn ? 'Signing in…' : 'Sign in'}
                  </button>
                </form>
              ) : (
                <p className="admin-access-error">Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your local environment to connect.</p>
              )}
              {authActionError && <p className="admin-access-error" role="alert">{authActionError}</p>}
            </section>
          )}

          {authError && <div className="market-alert is-error" role="alert"><AlertTriangle size={17} />{authError}</div>}
          {user && marketError && <div className="market-alert is-error" role="alert"><AlertTriangle size={17} />{marketError}</div>}
          {user && !marketLoading && !marketError && !market && (
            <div className="market-alert" role="status"><AlertTriangle size={17} />This staff account is not assigned to a market. Ask an administrator to set up market membership before viewing customer data.</div>
          )}
          {authActionError && user && <div className="market-alert is-error" role="alert">{authActionError}</div>}

          <Outlet context={{
            user,
            market,
            marketId: market?.id || null,
            authLoading,
            marketLoading,
            supabaseReady: Boolean(supabase),
          }} />
        </main>
      </div>
    </div>
  );
}
