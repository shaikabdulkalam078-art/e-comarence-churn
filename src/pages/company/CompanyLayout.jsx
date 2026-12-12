import { useCallback, useEffect, useState } from 'react';
import {
  Activity, ArrowLeft, BarChart3, Building2, FileDown, Gift, LayoutDashboard,
  LogOut, Menu, Settings, ShieldCheck, Sparkles, UsersRound, X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { companyCampaigns, companyCustomers, companyOffers, companyStaff } from '../../data/companyDemoData.js';
import { supabase } from '../../lib/supabase.js';
import {
  createCompanyCustomer,
  createCompanyCustomersBulk,
  createCompanyOffer,
  createCompanyStaff,
  deleteCompanyCustomer,
  getCompanyCampaigns,
  getCompanyContextForUser,
  getCompanyCustomers,
  getCompanyDashboardData,
  getCompanyOffers,
  getCompanyPredictions,
  getCompanyReportSnapshots,
  getCompanyStaff,
  saveCompanyReportSnapshot,
  updateCompanyCampaign,
  updateCompanyCustomer,
  updateCompanyOffer,
} from '../../lib/companyApi.js';
import '../../company.css';

const navigation = [
  { to: '/company', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/company/customers', label: 'Customers', icon: UsersRound },
  { to: '/company/analytics', label: 'Customer analytics', icon: BarChart3 },
  { to: '/company/predictions', label: 'AI predictions', icon: Sparkles },
  { to: '/company/retention', label: 'Retention', icon: Activity },
  { to: '/company/offers', label: 'Smart offers', icon: Gift },
  { to: '/company/reports', label: 'Reports', icon: FileDown },
  { to: '/company/settings', label: 'Company & staff', icon: Settings },
];

const storageKey = 'churniqCompanyDemo';
const liveDataEnabled = import.meta.env.VITE_COMPANY_LIVE_DATA === 'true';

function readDemoState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    return {
      customers: saved?.customers || companyCustomers,
      staff: saved?.staff || companyStaff,
      offers: saved?.offers || companyOffers,
      campaigns: saved?.campaigns || companyCampaigns,
      error: '',
    };
  } catch (error) {
    return {
      customers: companyCustomers,
      staff: companyStaff,
      offers: companyOffers,
      campaigns: companyCampaigns,
      error: `Demo data could not be restored: ${error.message}`,
    };
  }
}

export default function CompanyLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [initial] = useState(readDemoState);
  const [customers, setCustomers] = useState(initial.customers);
  const [staff, setStaff] = useState(initial.staff);
  const [offers, setOffers] = useState(initial.offers);
  const [campaigns, setCampaigns] = useState(initial.campaigns);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [authError, setAuthError] = useState(initial.error);
  const [companyOptions, setCompanyOptions] = useState([]);
  const [activeCompanyId, setActiveCompanyId] = useState('');
  const [role, setRole] = useState('');
  const [dataLoading, setDataLoading] = useState(liveDataEnabled);
  const [dataError, setDataError] = useState('');
  const [dashboardMetrics, setDashboardMetrics] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [reportSnapshots, setReportSnapshots] = useState([]);

  const activeCompany = companyOptions.find((company) => company.companyId === activeCompanyId) || null;

  useEffect(() => {
    if (liveDataEnabled) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ customers, staff, offers, campaigns }));
    } catch {
      setAuthError('Demo changes could not be saved in this browser.');
    }
  }, [customers, staff, offers, campaigns]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!supabase) {
      if (liveDataEnabled) setAuthError('Supabase is not configured for live Company data.');
      setAuthLoading(false);
      return undefined;
    }
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setAuthUser(session?.user || null);
        setAuthLoading(false);
      }
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message);
      setAuthUser(data.session?.user || null);
      setAuthLoading(false);
    }).catch((error) => {
      if (active) {
        setAuthError(error.message || 'Unable to restore the staff session.');
        setAuthLoading(false);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!liveDataEnabled) return;
    if (authLoading) return;
    if (!supabase) {
      setDataError('Supabase is not configured for live Company data.');
      setDataLoading(false);
      return;
    }
    if (!authUser) {
      setCompanyOptions([]);
      setActiveCompanyId('');
      setRole('');
      setDataLoading(false);
      return;
    }

    let active = true;
    setDataLoading(true);
    getCompanyContextForUser(authUser.id)
      .then((memberships) => {
        if (!active) return;
        setCompanyOptions(memberships);
        const savedCompanyId = localStorage.getItem('churniqCompanyId');
        const preferred = memberships.find((membership) => membership.companyId === savedCompanyId)
          || memberships[0];
        setActiveCompanyId(preferred?.companyId || '');
        setRole(preferred?.role || '');
        if (!memberships.length) setDataError('This account is not assigned to a Company workspace.');
        else setDataError('');
      })
      .catch((error) => {
        if (active) setDataError(error.message || 'Unable to load Company membership.');
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authUser, authLoading]);

  useEffect(() => {
    if (!liveDataEnabled || !activeCompanyId) return;
    let active = true;
    const selected = companyOptions.find((company) => company.companyId === activeCompanyId);
    setRole(selected?.role || '');
    setDataLoading(true);
    setDataError('');

    const requests = [
      getCompanyCustomers(activeCompanyId),
      getCompanyDashboardData(activeCompanyId),
      getCompanyPredictions(activeCompanyId),
      getCompanyCampaigns(activeCompanyId),
      getCompanyOffers(activeCompanyId),
      getCompanyReportSnapshots(activeCompanyId),
    ];
    if (selected?.role === 'admin') requests.push(getCompanyStaff(activeCompanyId));

    Promise.all(requests)
      .then((results) => {
        if (!active) return;
        const [nextCustomers, metrics, nextPredictions, nextCampaigns, nextOffers, nextSnapshots] = results;
        setCustomers(nextCustomers);
        setDashboardMetrics(metrics);
        setPredictions(nextPredictions);
        setCampaigns(nextCampaigns);
        setOffers(nextOffers);
        setReportSnapshots(nextSnapshots);
        if (selected?.role === 'admin') setStaff(results[6] || []);
      })
      .catch((error) => {
        if (active) setDataError(error.message || 'Unable to load Company data.');
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCompanyId, companyOptions]);

  const refreshDashboard = async () => {
    if (!liveDataEnabled || !activeCompanyId) return;
    try {
      setDashboardMetrics(await getCompanyDashboardData(activeCompanyId));
    } catch (error) {
      setDataError(error.message || 'Unable to refresh dashboard metrics.');
    }
  };

  const addCustomer = async (customer) => {
    if (liveDataEnabled) {
      try {
        const created = await createCompanyCustomer(activeCompanyId, customer);
        setCustomers((current) => [created, ...current]);
        setDataError('');
        await refreshDashboard();
      } catch (error) {
        setDataError(error.message || 'Unable to add the customer.');
      }
      return;
    }
    setCustomers((current) => [{ ...customer, id: `C-${Date.now()}` }, ...current]);
  };

  const updateCustomer = async (id, patch) => {
    if (liveDataEnabled) {
      try {
        const updated = await updateCompanyCustomer(activeCompanyId, id, patch);
        setCustomers((current) => current.map((customer) => customer.id === id ? updated : customer));
        setDataError('');
        await refreshDashboard();
      } catch (error) {
        setDataError(error.message || 'Unable to update the customer.');
      }
      return;
    }
    setCustomers((current) => current.map((customer) => customer.id === id ? { ...customer, ...patch } : customer));
  };

  const deleteCustomer = async (id) => {
    if (liveDataEnabled) {
      try {
        await deleteCompanyCustomer(activeCompanyId, id);
        setCustomers((current) => current.filter((customer) => customer.id !== id));
        setDataError('');
        await refreshDashboard();
      } catch (error) {
        setDataError(error.message || 'Unable to delete the customer.');
      }
      return;
    }
    setCustomers((current) => current.filter((customer) => customer.id !== id));
  };

  const importCustomers = async (rows) => {
    if (liveDataEnabled) {
      try {
        const created = await createCompanyCustomersBulk(activeCompanyId, rows);
        setCustomers((current) => [...created, ...current]);
        setDataError('');
        await refreshDashboard();
      } catch (error) {
        setDataError(error.message || 'Unable to import customers.');
      }
      return;
    }
    setCustomers((current) => [...rows, ...current]);
  };

  const addStaff = async (staffMember) => {
    if (liveDataEnabled) {
      try {
        await createCompanyStaff(activeCompanyId, staffMember);
        setStaff(await getCompanyStaff(activeCompanyId));
        setDataError('');
      } catch (error) {
        setDataError(error.message || 'Unable to create the staff account.');
      }
      return;
    }
    setStaff((current) => [...current, { ...staffMember, id: `STAFF-${Date.now()}` }]);
  };

  const updateOffer = async (id, patch) => {
    if (liveDataEnabled) {
      try {
        const updated = await updateCompanyOffer(activeCompanyId, id, patch);
        setOffers((current) => current.map((offer) => offer.id === id ? updated : offer));
        setDataError('');
      } catch (error) {
        setDataError(error.message || 'Unable to update the offer.');
      }
      return;
    }
    setOffers((current) => current.map((offer) => offer.id === id ? { ...offer, ...patch } : offer));
  };

  const addOffer = async (offer) => {
    if (liveDataEnabled) {
      try {
        const created = await createCompanyOffer(activeCompanyId, offer);
        setOffers((current) => [created, ...current]);
        setDataError('');
      } catch (error) {
        setDataError(error.message || 'Unable to create the offer.');
      }
      return;
    }
    setOffers((current) => [{ ...offer, id: `OFF-${Date.now()}` }, ...current]);
  };

  const updateCampaign = async (id, patch) => {
    if (liveDataEnabled) {
      try {
        const updated = await updateCompanyCampaign(activeCompanyId, id, patch);
        setCampaigns((current) => current.map((campaign) => campaign.id === id ? updated : campaign));
        setDataError('');
      } catch (error) {
        setDataError(error.message || 'Unable to update the campaign.');
      }
      return;
    }
    setCampaigns((current) => current.map((campaign) => campaign.id === id ? { ...campaign, ...patch } : campaign));
  };

  const saveReportSnapshot = async (snapshot) => {
    if (liveDataEnabled) {
      try {
        const saved = await saveCompanyReportSnapshot(activeCompanyId, snapshot);
        setReportSnapshots((current) => [saved, ...current]);
        setDataError('');
        return saved;
      } catch (error) {
        setDataError(error.message || 'Unable to save the report snapshot.');
        return null;
      }
    }
    return null;
  };

  const searchCustomers = useCallback(async (filters) => {
    if (liveDataEnabled) {
      return getCompanyCustomers(activeCompanyId, filters);
    }
    const search = String(filters.search || '').toLowerCase();
    return customers.filter((customer) => {
      const matchesSearch = `${customer.name} ${customer.email} ${customer.companyName}`.toLowerCase().includes(search);
      return matchesSearch
        && (filters.industry === 'All' || customer.industry === filters.industry)
        && (filters.risk === 'All' || customer.churnRisk === filters.risk);
    });
  }, [activeCompanyId, customers]);

  const selectCompany = (companyId) => {
    setActiveCompanyId(companyId);
    localStorage.setItem('churniqCompanyId', companyId);
  };

  const signOut = async () => {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setAuthError(error.message);
      else navigate('/company');
    } catch (error) {
      setAuthError(error.message || 'Unable to sign out.');
    }
  };

  return (
    <div className="company-app min-h-screen text-slate-200">
      {menuOpen && <button type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-40 bg-black/70 lg:hidden" />}
      <aside className={`company-sidebar company-scrollbar fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/[0.07] bg-churn-950 px-4 py-5 ${menuOpen ? 'is-open' : ''}`}>
        <Link to="/company" className="flex items-center gap-3 px-2 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-churn-400/30 bg-churn-400/10 text-churn-300"><Building2 size={19} /></span>
          <span><strong className="block text-sm tracking-[0.12em]">CHURNIQ</strong><small className="block text-[8px] font-bold tracking-[0.16em] text-slate-500">COMPANY INTELLIGENCE</small></span>
        </Link>
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-churn-400/15 bg-churn-400/[0.06] px-3 py-3 text-[10px] font-bold text-churn-300">
          <span className="h-2 w-2 rounded-full bg-churn-400" /> {liveDataEnabled ? 'LIVE WORKSPACE' : 'DEMO WORKSPACE'} <span className="ml-auto text-[8px] text-slate-500">{liveDataEnabled ? 'SUPABASE' : 'LOCAL DATA'}</span>
        </div>
        <p className="mt-6 px-3 text-[9px] font-bold tracking-[0.16em] text-slate-600">WORKSPACE</p>
        <nav className="mt-2 grid gap-1" aria-label="Company navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `company-nav-link flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] ${isActive ? 'active border border-churn-400/15 bg-churn-400/10 text-churn-300' : 'text-slate-400 hover:bg-white/[0.035] hover:text-white'}`}>
              <Icon size={17} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-3">
          <div className="flex gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-slate-400">
            <ShieldCheck size={16} className="shrink-0 text-churn-400" /><span><strong className="block text-[10px] text-slate-300">{liveDataEnabled ? 'Company-isolated access' : 'Company-isolated demo'}</strong><small className="mt-1 block text-[9px] leading-4 text-slate-500">Supermarket records are never loaded here.</small></span>
          </div>
          <Link to="/" className="flex items-center gap-2 px-2 text-[10px] text-slate-500 hover:text-churn-300"><ArrowLeft size={14} /> Back to CHURNIQ</Link>
        </div>
        <button type="button" onClick={() => setMenuOpen(false)} className="absolute right-4 top-5 grid h-9 w-9 place-items-center text-slate-400 lg:hidden" aria-label="Close navigation"><X size={20} /></button>
      </aside>

      <div className="lg:ml-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.07] bg-churn-950/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-white/5 lg:hidden" aria-label="Open navigation"><Menu size={19} /></button>
            <div><p className="text-[8px] font-bold tracking-[0.16em] text-slate-600">COMPANY / {location.pathname.split('/').filter(Boolean).pop()?.replaceAll('-', ' ').toUpperCase() || 'DASHBOARD'}</p><p className="mt-1 text-xs font-semibold text-slate-300">Customer retention workspace</p></div>
          </div>
          <div className="flex items-center gap-3">
            {liveDataEnabled && companyOptions.length > 1 && (
              <select value={activeCompanyId} onChange={(event) => selectCompany(event.target.value)} className="hidden rounded-lg border border-white/10 bg-churn-900 px-3 py-2 text-[10px] text-slate-300 sm:block">
                {companyOptions.map((company) => <option key={company.companyId} value={company.companyId}>{company.name}</option>)}
              </select>
            )}
            <span className="hidden rounded-full border border-churn-400/15 bg-churn-400/[0.06] px-3 py-1.5 text-[9px] font-bold text-churn-300 sm:inline-flex">{liveDataEnabled ? 'LIVE DATA' : 'DEMO DATA'}</span>
            {authUser ? (
              <button type="button" onClick={signOut} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-300 hover:bg-white/5"><LogOut size={14} /> Sign out</button>
            ) : (
              <Link to="/company/login" className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-300 hover:bg-white/5">{authLoading ? 'Checking session' : 'Staff login'}</Link>
            )}
          </div>
        </header>
        {authError && <div role="alert" className="border-b border-red-300/20 bg-red-300/10 px-5 py-2 text-xs text-red-200">{authError}</div>}
        {dataError && <div role="alert" className="border-b border-red-300/20 bg-red-300/10 px-5 py-2 text-xs text-red-200">{dataError}</div>}
        {dataLoading && liveDataEnabled && <div role="status" className="border-b border-churn-400/20 bg-churn-400/[0.055] px-5 py-2 text-xs text-churn-300">Loading Company data…</div>}
        <main className="company-grid-bg min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:p-8">
          <Outlet context={{
            customers, staff, offers, campaigns, addCustomer, updateCustomer, deleteCustomer,
            importCustomers, addStaff, updateOffer, addOffer, updateCampaign,
            saveReportSnapshot, searchCustomers, dashboardMetrics, predictions, reportSnapshots,
            authUser, authLoading, supabaseReady: Boolean(supabase), liveMode: liveDataEnabled,
            companyId: activeCompanyId, company: activeCompany, companyOptions, selectCompany,
            role, dataLoading, dataError,
            canManageCustomers: !liveDataEnabled || role === 'admin' || role === 'retention_manager',
            canManageRetention: !liveDataEnabled || role === 'admin' || role === 'retention_manager',
            canManageStaff: !liveDataEnabled || role === 'admin',
          }} />
        </main>
      </div>
    </div>
  );
}
