import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, User, Loader2 } from 'lucide-react';
import { useAuth } from './useAuth';
import { AuthNotice } from './AuthNotice';
import { BrandLogo } from '../navigation/BrandLogo';

export function LoginScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, loading: authLoading, signIn, signUp, isSupabaseConfigured, isLocalMode } = useAuth();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      const hasOnboarded = Boolean(profile?.disclaimer_accepted_at && profile?.screening_completed_at);
      if (!hasOnboarded) {
        navigate('/onboarding', { replace: true });
      } else {
        const from = location.state?.from;
        let dest = from ? (typeof from === 'string' ? from : `${from.pathname || '/'}${from.search || ''}${from.hash || ''}`) : '/';
        if (dest === '/login' || dest.startsWith('/login?')) dest = '/';
        navigate(dest, { replace: true });
      }
    }
  }, [user, profile, authLoading, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (mode === 'signup' && !termsAccepted) {
      setErrorMsg('You must agree to the Terms of Service and Privacy Policy to create an account.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        await signIn({ email: email.trim(), password });
      } else {
        const data = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          termsAccepted: true,
        });
        if (data?.session) {
          navigate('/onboarding', { replace: true });
        } else if (data?.user && !data?.session) {
          setInfoMsg('Account created! If email confirmation is enabled, please verify your email before logging in.');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-sm mx-auto w-full py-3">
      <div className="space-y-5">
        <div className="pro-card rounded-2xl p-6 flex flex-col items-center text-center gap-3.5 border-amber-400/25 bg-gradient-to-b from-[#0A0E17] to-black">
          <div className="p-1 rounded-[22px] bg-gradient-to-tr from-amber-400/40 via-cyan-400/30 to-amber-300/40 shadow-[0_0_28px_rgba(251,191,36,0.22),0_0_20px_rgba(6,182,212,0.16)]">
            <BrandLogo size={84} rounded="rounded-2xl" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-black tracking-tight leading-tight text-slate-50">
              <span className="block tracking-wide">6-MONTH HANDSTAND</span>
              <span className="block text-lg bg-gradient-to-r from-[#FBBF24] via-[#F59E0B] to-[#06B6D4] bg-clip-text text-transparent">
                &amp; STRENGTH
              </span>
            </h1>
            <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
              Handstand Pro • Calisthenics &amp; Hypertrophy
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-500/40 text-[10px] font-semibold text-cyan-300 mt-1">
              <Lock size={11} /> {isLocalMode ? 'Local Storage Authentication' : 'Supabase Cloud Sync Auth'}
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
            {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-xs text-zinc-400">
            {mode === 'signin'
              ? 'Sign in to access your saved progressions and metrics.'
              : 'Start your 6-month journey from zero to freestanding handstand.'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setMode('signin'); setErrorMsg(''); }}
            className={`py-2 rounded-lg transition-all ${
              mode === 'signin' ? 'bg-zinc-800 text-neon shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setErrorMsg(''); }}
            className={`py-2 rounded-lg transition-all ${
              mode === 'signup' ? 'bg-zinc-800 text-neon shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Sign Up
          </button>
        </div>

        <AuthNotice
          isSupabaseConfigured={isSupabaseConfigured}
          isLocalMode={isLocalMode}
          errorMsg={errorMsg}
          infoMsg={infoMsg}
        />

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-300">Full Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Athlete"
                  className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-300">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="athlete@example.com"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-medium text-zinc-300">Password</label>
              {mode === 'signin' && (
                <Link to="/reset-password" className="text-[11px] text-zinc-400 hover:text-neon transition-colors">
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div className="pt-1">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-zinc-400">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-zinc-700 bg-zinc-900 text-neon focus:ring-neon"
                />
                <span className="leading-tight">
                  I agree to the <Link to="/terms" className="text-neon hover:underline">Terms</Link> and <Link to="/privacy" className="text-neon hover:underline">Privacy Policy</Link>.
                </span>
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] rounded-xl bg-neon text-zinc-950 font-bold text-sm hover:bg-neon/90 active:scale-98 transition-all shadow-[0_0_15px_rgba(57,255,20,0.25)] flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>}
          </button>
        </form>
      </div>
    </div>
  );
}
