import { useState } from 'react';
import { Building2, LogIn, ShieldCheck } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';

function getFriendlyAuthError(error) {
  const message = String(error?.message || '').toLowerCase();
  if (message.includes('invalid login credentials') || error?.code === 'invalid_credentials') {
    return 'The email or password is incorrect. Please check your details and try again.';
  }
  if (message.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.';
  }
  if (message.includes('rate limit') || message.includes('too many')) {
    return 'Too many sign-in attempts. Please wait a moment and try again.';
  }
  if (message.includes('fetch') || message.includes('network')) {
    return 'We could not reach the sign-in service. Check your connection and try again.';
  }
  return 'Sign-in failed. Please check your details and try again.';
}

export default function CompanyLogin() {
  const { authUser } = useOutletContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const signIn = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!supabase) {
      setError('Supabase is not configured. Add the public project URL and anon key.');
      return;
    }
    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) setError(getFriendlyAuthError(signInError));
      else setMessage('Authentication succeeded. Live company data access will be enabled after the company database schema is approved.');
    } catch (signInError) {
      setError(getFriendlyAuthError(signInError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-5xl place-items-center">
      <section className="grid w-full overflow-hidden rounded-3xl border border-white/10 bg-churn-900 shadow-panel md:grid-cols-[0.9fr_1.1fr]">
        <div className="border-b border-white/[0.07] p-8 md:border-b-0 md:border-r">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-churn-400/20 bg-churn-400/10 text-churn-300"><Building2 size={22} /></span>
          <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.18em] text-churn-400">Secure staff access</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">Company workspace login</h1>
          <p className="mt-4 text-sm leading-6 text-slate-400">Use a Supabase Auth account. Company-specific live data remains unavailable until the reviewed company schema and RLS policies are approved.</p>
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4 text-xs leading-5 text-slate-400"><ShieldCheck size={17} className="shrink-0 text-churn-400" />The frontend never uses a service-role key. Live permissions will be enforced by PostgreSQL RLS.</div>
        </div>
        <div className="p-8">
          {authUser ? (
            <div className="grid min-h-72 place-items-center text-center">
              <div><span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-churn-400/20 bg-churn-400/10 text-churn-300"><ShieldCheck size={22} /></span><h2 className="mt-4 text-lg font-semibold text-white">Signed in</h2><p className="mt-2 text-sm text-slate-400">{authUser.email}</p><Link to="/company" className="mt-5 inline-flex rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950">Return to dashboard</Link></div>
            </div>
          ) : (
            <form onSubmit={signIn} className="grid gap-5">
              <label className="grid gap-2 text-xs font-medium text-slate-300">Work email<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm text-white outline-none focus:border-churn-400/50" /></label>
              <label className="grid gap-2 text-xs font-medium text-slate-300">Password<input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm text-white outline-none focus:border-churn-400/50" /></label>
              {error && <p role="alert" className="rounded-xl border border-red-300/20 bg-red-300/10 p-3 text-xs text-red-200">{error}</p>}
              {message && <p role="status" className="rounded-xl border border-churn-400/20 bg-churn-400/10 p-3 text-xs text-churn-300">{message}</p>}
              <button type="submit" disabled={loading} className="flex items-center justify-center gap-2 rounded-xl bg-churn-400 px-4 py-3 text-xs font-bold text-churn-950 disabled:opacity-50"><LogIn size={16} />{loading ? 'Signing in…' : 'Sign in'}</button>
              <Link to="/company" className="text-center text-xs text-slate-500 hover:text-churn-300">Continue with demo workspace</Link>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
