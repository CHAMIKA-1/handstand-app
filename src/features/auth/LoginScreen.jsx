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
    <div className="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full py-6">
      <div className="space-y-5">
        {/* Clean Brand Header Card */}
        <div className="rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_12px_rgba(15,23,42,0.04)] p-6 flex flex-col items-center text-center gap-3">
          <BrandLogo size={76} rounded="rounded-2xl" />
          <div className="space-y-1">
            <h1 className="text-xl font-extrabold tracking-tight text-[var(--app-text,#111827)]">
              HANDSTAND <span className="text-[#0D5BFF]">PRO</span>
            </h1>
            <p className="text-xs font-medium text-[var(--app-text-secondary,#6B7280)]">
              6-Month Handstand &amp; 6-Level Strength
            </p>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-[11px] font-semibold mt-1">
              <Lock size={11} />
              <span>{isLocalMode ? 'Local Mode Storage' : 'Cloud Synced Account'}</span>
            </div>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_12px_rgba(15,23,42,0.04)] p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold tracking-tight text-[var(--app-text,#111827)]">
              {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
              {mode === 'signin'
                ? 'Sign in to access your saved progressions and metrics.'
                : 'Start your 6-month journey from zero to freestanding handstand.'}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-[var(--app-subtle,#EEF2F7)] rounded-full text-xs font-bold">
            <button
              type="button"
              onClick={() => { setMode('signin'); setErrorMsg(''); }}
              className={`py-2 rounded-full transition-colors ${
                mode === 'signin'
                  ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                  : 'text-[var(--app-text-secondary,#6B7280)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setErrorMsg(''); }}
              className={`py-2 rounded-full transition-colors ${
                mode === 'signup'
                  ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                  : 'text-[var(--app-text-secondary,#6B7280)]'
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
                <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
                  Full Name
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--app-text-muted,#9CA3AF)]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Athlete"
                    className="w-full min-h-[46px] bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] rounded-2xl pl-10 pr-3 text-sm text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:outline-none focus:border-[#0D5BFF]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--app-text-muted,#9CA3AF)]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="athlete@example.com"
                  className="w-full min-h-[46px] bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] rounded-2xl pl-10 pr-3 text-sm text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:outline-none focus:border-[#0D5BFF]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
                  Password
                </label>
                {mode === 'signin' && (
                  <Link to="/reset-password" className="text-xs font-semibold text-[#0D5BFF] hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--app-text-muted,#9CA3AF)]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full min-h-[46px] bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] rounded-2xl pl-10 pr-3 text-sm text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:outline-none focus:border-[#0D5BFF]"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[var(--app-text-secondary,#6B7280)]">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--app-border,#E8EDF5)] text-[#0D5BFF] focus:ring-[#0D5BFF]"
                  />
                  <span className="leading-tight">
                    I agree to the{' '}
                    <Link to="/terms" className="text-[#0D5BFF] font-semibold hover:underline">
                      Terms
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="text-[#0D5BFF] font-semibold hover:underline">
                      Privacy Policy
                    </Link>.
                  </span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm shadow-sm hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
