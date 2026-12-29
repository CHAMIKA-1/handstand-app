import { Suspense, lazy, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { HelpCircle, Shield, WifiOff } from 'lucide-react';
import { BottomTabBar } from './BottomTabBar';
import { BrandLogo } from './BrandLogo';
import { PWAInstallBanner } from './PWAInstallBanner';
import { SWUpdateToast } from './SWUpdateToast';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { isAdminUser } from '../admin/adminAuth';
import { getLocalStrengthProgression } from '../strength/strengthProgressionRepo';

const QuickTourModal = lazy(() => import('../../components/onboarding/QuickTourModal'));
const HelpSafetyModal = lazy(() => import('../../components/onboarding/HelpSafetyModal'));
const OnboardingWizardModal = lazy(() => import('../../components/onboarding/OnboardingWizardModal'));

function hasCompletedWizardFlag(userId) {
  if (!userId || typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(`v7_onboarding_done_${userId}`) === '1';
  } catch {
    return false;
  }
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, session } = useAuth();
  const { progression, completedDays } = useProgression();
  const {
    appProfile,
    loading: appProfileLoading,
    updateAppProfile,
    tourOpen,
    openQuickTour,
    markOnboardingSeen,
    wizardOpen,
    openSetupWizard,
    closeSetupWizard,
  } = useUserAppProfile();
  const { lang, setLang } = useLanguage();

  const [helpOpen, setHelpOpen] = useState(false);
  const [wizardDismissed, setWizardDismissed] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    setWizardDismissed(false);
  }, [user?.id]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const showAdminEntry = Boolean((user || session?.user) && isAdminUser(user, profile, session));

  const isMinimalLayout =
    [
      '/login',
      '/reset-password',
      '/onboarding',
      '/placement',
      '/terms',
      '/privacy',
    ].includes(location.pathname) || location.pathname.endsWith('/active');

  const isAdminRoute = location.pathname === '/admin';
  const isStrengthRoute = location.pathname.startsWith('/strength');
  const currentPhase = progression?.current_phase || 1;
  const currentDay = progression?.current_unlocked_day || 1;

  // Auto-open the 4-Step First-Run Setup Wizard once for brand-new accounts (0 completed days)
  const hasCompletedScreening = Boolean(
    profile?.disclaimer_accepted_at && profile?.screening_completed_at
  );
  const hasZeroCompletedDays = Boolean(
    (completedDays?.length || 0) === 0 &&
      (user?.id ? (getLocalStrengthProgression(user.id)?.completed_days?.length || 0) === 0 : true)
  );
  const shouldAutoShowWizard = Boolean(
    user?.id &&
      hasCompletedScreening &&
      !isMinimalLayout &&
      !appProfileLoading &&
      !wizardDismissed &&
      hasZeroCompletedDays &&
      !hasCompletedWizardFlag(user.id)
  );

  const shouldAutoShowTour = Boolean(
    user &&
      hasCompletedScreening &&
      !isMinimalLayout &&
      !appProfileLoading &&
      !shouldAutoShowWizard &&
      !wizardOpen &&
      !hasZeroCompletedDays &&
      appProfile?.onboarding_seen === false
  );

  const handleWizardDone = ({ shouldNavigateHome = true } = {}) => {
    setWizardDismissed(true);
    closeSetupWizard();
    markOnboardingSeen();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('strength-progression-updated'));
    }
    if (shouldNavigateHome && location.pathname !== '/' && location.pathname !== '/workout') {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#04070D] text-zinc-100 flex flex-col items-center sm:px-4 relative overflow-x-clip">
      {/* Symmetrical centered ambient studio backdrop for wide/desktop viewports */}
      <div
        className={`pointer-events-none fixed inset-0 transition-all duration-300 ${
          isStrengthRoute
            ? 'bg-[radial-gradient(ellipse_62%_42%_at_50%_0%,rgba(249,115,22,0.16),rgba(139,92,246,0.08)_46%,transparent_76%)]'
            : 'bg-[radial-gradient(ellipse_62%_42%_at_50%_0%,var(--accent-soft,rgba(6,182,212,0.15)),transparent_74%)]'
        }`}
      />

      {/* Centered balanced app shell: wide dashboard on /admin, refined max-w-lg frame elsewhere */}
      <div
        className={`w-full mx-auto min-h-screen bg-[#080C14] flex flex-col relative sm:border-x sm:border-white/[0.1] sm:shadow-[0_0_90px_rgba(0,0,0,0.88)] ${
          isAdminRoute ? 'max-w-5xl' : 'max-w-lg'
        }`}
      >
        {!isMinimalLayout && (
          <header className="sticky top-0 z-40 bg-[#080C14]/90 backdrop-blur-2xl border-b border-white/10 px-4 sm:px-5 pt-safe py-2.5 flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <BrandLogo size={36} rounded="rounded-xl" />
              <div className="min-w-0">
                <h1 className="text-sm font-black tracking-tight text-slate-50 flex items-center gap-1 truncate leading-tight">
                  <span>Handstand</span>
                  <span className="bg-gradient-to-r from-[#FBBF24] via-[#F59E0B] to-[#06B6D4] bg-clip-text text-transparent">
                    Pro
                  </span>
                </h1>
                <div className="flex items-center gap-1.5 mt-0.5 tabular-nums">
                  <span className="hidden sm:inline text-[9px] font-medium text-zinc-400 truncate">
                    6-Month Handstand &amp; Strength
                  </span>
                  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500/15 to-cyan-500/15 text-amber-200 border border-amber-400/30">
                    {`P${currentPhase} • D${currentDay}`}
                  </span>
                </div>
              </div>
            </Link>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isOnline && (
                <span
                  title="Offline Mode — progress saves locally and syncs when online"
                  className="px-2 py-1 rounded-full bg-amber-950/80 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-bold flex items-center gap-1"
                >
                  <WifiOff size={11} strokeWidth={2} />
                  <span className="hidden sm:inline">Offline</span>
                </span>
              )}

              {showAdminEntry && (
                <Link
                  to="/admin"
                  aria-label="Open Admin Panel"
                  className={`min-h-[32px] px-2.5 py-1 rounded-full border text-[11px] font-bold flex items-center gap-1 transition-all ${
                    isAdminRoute
                      ? 'bg-[#22C55E] text-zinc-950 border-[#22C55E]'
                      : 'bg-zinc-900/90 border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/60'
                  }`}
                >
                  <Shield size={12} strokeWidth={2} />
                  <span>Admin</span>
                </Link>
              )}

              {/* Compact EN | සිං Language Toggle Pill */}
              <div
                role="group"
                aria-label="Language switcher"
                className="flex items-center p-0.5 rounded-full bg-zinc-900/95 border border-white/12 text-[10px] font-bold"
              >
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`px-2 py-0.5 rounded-full transition-all ${
                    lang === 'en'
                      ? 'bg-[var(--accent-primary,#39FF14)] text-zinc-950 font-black shadow-[0_0_10px_var(--accent-glow,rgba(57,255,20,0.35))]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('si')}
                  aria-pressed={lang === 'si'}
                  className={`px-2 py-0.5 rounded-full transition-all ${
                    lang === 'si'
                      ? 'bg-[var(--accent-primary,#39FF14)] text-zinc-950 font-black shadow-[0_0_10px_var(--accent-glow,rgba(57,255,20,0.35))]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  සිං
                </button>
              </div>

              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label="Open Help & Safety Center"
                className="w-8 h-8 rounded-full bg-zinc-900/90 border border-white/12 text-zinc-300 hover:text-cyan-300 hover:border-cyan-400/50 flex items-center justify-center transition-colors"
              >
                <HelpCircle size={15} strokeWidth={1.9} />
              </button>

              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-zinc-900/90 border border-white/10 tabular-nums">
                <span
                  className="inline-block w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: 'var(--accent-primary, #39FF14)' }}
                />
                <span className="text-[11px] font-mono text-zinc-300">{`D${currentDay}`}</span>
              </div>
            </div>
          </header>
        )}

        <main className={`flex-1 flex flex-col px-4 sm:px-5 py-4 relative z-10 ${!isMinimalLayout ? 'pb-nav-safe' : ''}`}>
          {!isMinimalLayout && !isAdminRoute && <PWAInstallBanner />}
          <Outlet />
        </main>

        {!isMinimalLayout && <BottomTabBar wide={isAdminRoute} />}
        <SWUpdateToast />

        {(wizardOpen || shouldAutoShowWizard) && (
          <Suspense fallback={null}>
            <OnboardingWizardModal
              open={true}
              userId={user?.id}
              appProfile={appProfile}
              onUpdateAppProfile={updateAppProfile}
              onFinish={() => handleWizardDone({ shouldNavigateHome: true })}
              onSkip={() => handleWizardDone({ shouldNavigateHome: false })}
            />
          </Suspense>
        )}

        {(tourOpen || shouldAutoShowTour) && !(wizardOpen || shouldAutoShowWizard) && (
          <Suspense fallback={null}>
            <QuickTourModal
              open={true}
              onComplete={markOnboardingSeen}
            />
          </Suspense>
        )}

        {helpOpen && (
          <Suspense fallback={null}>
            <HelpSafetyModal
              open={true}
              onClose={() => setHelpOpen(false)}
              onReplayTour={openQuickTour}
              onOpenSetupWizard={openSetupWizard}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
