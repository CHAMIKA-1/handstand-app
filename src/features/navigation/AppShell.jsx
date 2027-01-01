import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { Flame, HelpCircle, Moon, Shield, Sun, WifiOff } from 'lucide-react';
import { BottomTabBar } from './BottomTabBar';
import { PWAInstallBanner } from './PWAInstallBanner';
import { SWUpdateToast } from './SWUpdateToast';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { isAdminUser } from '../admin/adminAuth';
import { getLocalStrengthProgression } from '../strength/strengthProgressionRepo';
import { getLocalWorkoutLogs } from '../strength/strengthRepo';
import { getExpressWorkoutLogs, getStreakFreezeState } from '../gamification/streakFreeze';
import { computeUnifiedActivityStats } from '../../lib/activityStats';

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
  const { progression, completedDays, workoutLogs } = useProgression();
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
  const { isDark, toggleTheme } = useTheme();

  const [helpOpen, setHelpOpen] = useState(false);
  const [wizardDismissed, setWizardDismissed] = useState(false);
  const [activityTick, setActivityTick] = useState(0);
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
    const bumpActivity = () => setActivityTick((t) => t + 1);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('handstand-progression-updated', bumpActivity);
    window.addEventListener('strength-progression-updated', bumpActivity);
    window.addEventListener('strength-data-reset', bumpActivity);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('handstand-progression-updated', bumpActivity);
      window.removeEventListener('strength-progression-updated', bumpActivity);
      window.removeEventListener('strength-data-reset', bumpActivity);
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
  const streakCount = useMemo(() => {
    const uid = user?.id || '';
    const strengthLogs = uid ? getLocalWorkoutLogs(uid) : [];
    const expressLogs = uid ? getExpressWorkoutLogs(uid) : [];
    const freezeState = getStreakFreezeState(appProfile, uid);
    return computeUnifiedActivityStats({
      workoutLogs,
      strengthLogs,
      expressLogs,
      completedDays,
      progression,
      frozenDates: freezeState?.frozenDates,
    }).currentStreak;
  }, [user?.id, appProfile, workoutLogs, completedDays, progression, activityTick]);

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
    <div className="min-h-screen w-full bg-[var(--app-bg,#F5F7FA)] text-[var(--app-text,#111827)] flex flex-col items-center sm:px-4 relative overflow-x-clip transition-colors duration-200">
      {/* Centered clean studio shell with soft Ice-Blue top atmospheric wash */}
      <div
        style={{ background: 'var(--app-bg-wash, var(--app-bg, #F5F7FA))' }}
        className={`w-full mx-auto min-h-screen flex flex-col relative sm:border-x sm:border-[var(--app-border,#E8EDF5)] ${
          isAdminRoute ? 'max-w-5xl' : 'max-w-lg'
        }`}
      >
        {!isMinimalLayout && (
          <header className="sticky top-0 z-40 h-14 bg-[var(--app-surface,#FFFFFF)]/95 backdrop-blur-md border-b border-[var(--app-border,#E8EDF5)] px-3.5 sm:px-4 flex items-center justify-between gap-1.5 transition-colors duration-200">
            {/* Left: Winged Emblem + Full Un-truncated HANDSTAND PRO Wordmark */}
            <Link
              to="/"
              className="flex items-center gap-2 shrink-0 outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30 rounded-lg"
            >
              <img
                src="/images/app-logo.png?v=82"
                alt="Handstand Pro"
                className="w-8 h-8 rounded-lg object-cover shrink-0 border border-[var(--app-border,#E8EDF5)] bg-[#070D1D]"
              />
              <span className="whitespace-nowrap text-[14px] sm:text-[15px] font-extrabold tracking-tight uppercase text-[var(--app-text,#111827)]">
                HANDSTAND <span className="text-[#0D5BFF]">PRO</span>
              </span>
            </Link>

            {/* Right: Clean Uncluttered Action Cluster (Streak + EN/සිං + 1-Tap Night/Day Toggle) */}
            <div className="flex items-center gap-1.5 shrink-0">
              {!isOnline && (
                <span
                  title="Offline Mode — progress saves locally and syncs when online"
                  className="w-7 h-7 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center"
                >
                  <WifiOff size={13} strokeWidth={2} />
                </span>
              )}

              {/* Compact Coral Streak Pill */}
              <div
                title={`${streakCount}-day streak`}
                className="h-8 px-2 rounded-full bg-[var(--app-subtle,#F1F4F9)] flex items-center gap-1 text-xs font-bold text-[var(--app-text,#111827)] tabular-nums shrink-0"
              >
                <Flame size={13} strokeWidth={2.2} className="text-[#EF4444] fill-[#EF4444]" />
                <span>{streakCount}</span>
              </div>

              {/* Compact EN / සිං Pill Toggle */}
              <div
                role="group"
                aria-label="Language switcher"
                className="flex items-center p-0.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[11px] font-bold leading-none shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`h-7 px-1.5 sm:px-2 rounded-full inline-flex items-center justify-center transition-colors focus:outline-none ${
                    lang === 'en'
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('si')}
                  aria-pressed={lang === 'si'}
                  className={`h-7 px-1.5 sm:px-2 rounded-full inline-flex items-center justify-center transition-colors focus:outline-none ${
                    lang === 'si'
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
                  }`}
                >
                  සිං
                </button>
              </div>

              {/* 1-Tap Midnight Studio / Clean Light Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] flex items-center justify-center transition-colors shrink-0"
              >
                {isDark ? <Sun size={15} strokeWidth={2.1} className="text-[#F59E0B]" /> : <Moon size={15} strokeWidth={2.1} />}
              </button>

              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label="Open Help & Safety Center"
                className="hidden md:flex w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] items-center justify-center transition-colors"
              >
                <HelpCircle size={15} strokeWidth={2} />
              </button>

              {showAdminEntry && (
                <Link
                  to="/admin"
                  aria-label="Open Admin Panel"
                  title="Admin Panel"
                  className={`hidden md:flex w-8 h-8 rounded-full items-center justify-center transition-colors ${
                    isAdminRoute
                      ? 'bg-[#0D5BFF] text-white'
                      : 'bg-[var(--app-subtle,#F1F4F9)] text-[#0D5BFF] hover:bg-[#E8EDF5]'
                  }`}
                >
                  <Shield size={14} strokeWidth={2.2} />
                </Link>
              )}
            </div>
          </header>
        )}

        <main className={`flex-1 flex flex-col px-4 py-4 relative z-10 ${!isMinimalLayout ? 'pb-nav-safe' : ''}`}>
          {!isMinimalLayout && !isAdminRoute && <PWAInstallBanner />}
          <div key={location.pathname} className="flex-1 flex flex-col v8-tab-enter">
            <Outlet />
          </div>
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
