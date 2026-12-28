import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from './UserAppProfileContext';
import { getDayInfo, toLocalDateString } from '../progression/progression';
import { getFreestandingHolds, getWorkoutCheckins } from '../health/trackingRepo';
import {
  fetchBodyWeightLogs,
  fetchDailyRoutineHistory,
  fetchStrengthCycleState,
  fetchStrengthWorkoutLogs,
} from '../strength/strengthRepo';
import { computeUserAchievements } from '../achievements/achievementsEngine';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import {
  activateStreakFreezeForToday,
  getExpressWorkoutLogs,
  getStreakFreezeState,
} from '../gamification/streakFreeze';
import { AchievementBadgesGrid } from '../../components/profile/AchievementBadgesGrid';
import { AthleteRankCard } from '../../components/profile/AthleteRankCard';
import { StreakFreezePill } from '../../components/gamification/StreakFreezePill';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfileSettingsCard } from './ProfileSettingsCard';
import { useLanguage } from '../i18n/LanguageContext';

const HelpSafetyModal = lazy(() => import('../../components/onboarding/HelpSafetyModal'));
const LeaderboardModal = lazy(() => import('../../components/leaderboard/LeaderboardModal'));
const FitnessWrappedModal = lazy(() => import('../../components/analytics/FitnessWrappedModal'));
const StreakFreezeModal = lazy(() => import('../../components/gamification/StreakFreezeModal'));
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useToast } from '../../components/common/ToastContext';
import { BrandLogo } from '../navigation/BrandLogo';
import { IOSInstallModal } from '../navigation/PWAInstallBanner';
import { isAdminUser } from '../admin/adminAuth';
import { canAccessStrength } from '../strength/strengthAuth';
import {
  Compass,
  Download,
  CheckCircle2,
  Smartphone,
  Shield,
  LogOut,
  ChevronRight,
  Info,
  Dumbbell,
  Sparkles,
  RotateCcw,
  Loader2,
  TriangleAlert,
  X,
  Trophy,
  Users,
} from 'lucide-react';

function ResetProgressModal({ open, mode = 'handstand', resetting, onConfirm, onClose }) {
  if (!open) return null;
  const isFullReset = mode === 'full';

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isFullReset ? 'Full Fresh Start Confirmation' : 'Reset Handstand Progress Confirmation'}
    >
      <div className="relative w-full max-w-sm pro-card rounded-3xl p-5 border border-rose-500/45 space-y-4 celebration-modal-in">
        <button
          type="button"
          onClick={onClose}
          disabled={resetting}
          aria-label="Close reset confirmation"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/45 flex items-center justify-center text-rose-400 shrink-0">
            <TriangleAlert size={22} strokeWidth={2} />
          </div>
          <div>
            <h3 className="text-base font-black text-zinc-50 leading-tight">
              {isFullReset ? 'Full Fresh Start (Reset All)?' : 'Reset Handstand to Day 1?'}
            </h3>
            <p className="text-[11px] font-mono text-rose-300 mt-0.5">
              {isFullReset ? 'Handstand + Strength + Routine + Bulk' : 'Handstand Program Only'}
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs leading-relaxed">
          <div className="rounded-xl bg-rose-950/35 border border-rose-500/35 p-3 text-rose-100/95 space-y-1">
            <p className="font-bold text-rose-200">What WILL reset:</p>
            {isFullReset ? (
              <p className="text-zinc-300">
                Wipes BOTH your <strong>6-Month Handstand</strong> progress (Day 1, 0 logs, 0 holds, 0 streak, phase tests) AND your <strong>Strength Cycle</strong> (Day 1 Push, 0 sessions), <strong>Daily Routine</strong> habits, and <strong>Bulk Progress / Weight logs</strong> in Supabase &amp; this device.
              </p>
            ) : (
              <p className="text-zinc-300">
                Your 6-Month Handstand program returns to <strong>Phase 1, Week 1, Day 1</strong>{' '}
                (<code className="text-rose-200">unlockedDay = 1</code>, completed days cleared, Handstand streak set to 0).
              </p>
            )}
          </div>

          <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-3 text-emerald-100/95 space-y-1">
            <p className="font-bold text-emerald-300">What stays 100% SAFE &amp; UNTOUCHED:</p>
            {isFullReset ? (
              <p className="text-zinc-300">
                You will stay <strong>signed in</strong> with your profile photo, display name, fitness goal, theme settings, and account intact—ready for a clean Day 1 launch.
              </p>
            ) : (
              <p className="text-zinc-300">
                Your <strong>Strength 4-Day Cycle</strong>, <strong>Daily Routine &amp; Custom Habits</strong>,{' '}
                <strong>Bulk Progress &amp; Body Weight logs</strong>, photo/theme, and Admin settings will NOT be affected.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={resetting}
            className="min-h-[44px] rounded-xl bg-zinc-900 border border-white/10 text-zinc-200 font-bold text-xs hover:bg-zinc-800 transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={resetting}
            className="min-h-[44px] rounded-xl bg-rose-500 hover:bg-rose-400 text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-60"
          >
            {resetting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Resetting...</span>
              </>
            ) : (
              <>
                <RotateCcw size={14} />
                <span>{isFullReset ? 'Reset Everything' : 'Yes, Reset Day 1'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProfileScreen() {
  const { user, profile, session, signOut } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const {
    appProfile,
    updateAppProfile,
    uploadAvatar,
    removeAvatar,
    openQuickTour,
  } = useUserAppProfile();
  const {
    progression,
    unlockedDay,
    completedDays,
    workoutLogs,
    phaseTestResults,
    refreshProgression,
    resetHandstandToDayOne,
    resetEverythingToDayOne,
  } = useProgression();
  const {
    isInstallable,
    isInstalled,
    installApp,
    isIOS,
    showIOSGuide,
    setShowIOSGuide,
  } = usePWAInstall();

  const [resetModalMode, setResetModalMode] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [activatingFreeze, setActivatingFreeze] = useState(false);

  // Telemetry for dynamic 8 Achievement Badges + XP Rank + Leaderboard
  const [badgeData, setBadgeData] = useState({
    holds: [],
    strengthLogs: [],
    routineHistory: [],
    expressLogs: [],
  });

  useEffect(() => {
    let active = true;
    const loadBadgeStats = () => {
      if (!user?.id) {
        setBadgeData({ holds: [], strengthLogs: [], routineHistory: [], expressLogs: [] });
        return;
      }
      Promise.all([
        getFreestandingHolds(user.id).catch(() => []),
        fetchStrengthWorkoutLogs(user.id, 100).catch(() => []),
        fetchDailyRoutineHistory(user.id, 60).catch(() => ({ history: [] })),
      ]).then(([holds, strengthLogs, routineRes]) => {
        if (!active) return;
        setBadgeData({
          holds: Array.isArray(holds) ? holds : [],
          strengthLogs: Array.isArray(strengthLogs) ? strengthLogs : [],
          routineHistory: Array.isArray(routineRes?.history) ? routineRes.history : [],
          expressLogs: getExpressWorkoutLogs(user.id),
        });
      });
    };

    loadBadgeStats();
    if (typeof window !== 'undefined') {
      window.addEventListener('handstand-progression-updated', loadBadgeStats);
      window.addEventListener('strength-data-reset', loadBadgeStats);
    }
    return () => {
      active = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('handstand-progression-updated', loadBadgeStats);
        window.removeEventListener('strength-data-reset', loadBadgeStats);
      }
    };
  }, [user?.id]);

  const achievements = useMemo(
    () =>
      computeUserAchievements({
        unlockedDay,
        currentPhase: progression?.current_phase || 1,
        completedDaysCount: completedDays.length,
        handstandStreak: progression?.current_streak || 0,
        holds: badgeData.holds,
        strengthWorkoutLogs: badgeData.strengthLogs,
        routineHistory: badgeData.routineHistory,
      }),
    [unlockedDay, progression?.current_phase, progression?.current_streak, completedDays.length, badgeData]
  );

  const xpState = useMemo(
    () =>
      computeAthleteXpAndRank({
        completedDaysCount: completedDays.length,
        strengthLogs: badgeData.strengthLogs,
        routineHistory: badgeData.routineHistory,
        holds: badgeData.holds,
        expressLogs: badgeData.expressLogs,
      }),
    [completedDays.length, badgeData]
  );

  const freezeState = useMemo(
    () => getStreakFreezeState(appProfile, user?.id),
    [appProfile, user?.id]
  );

  const todayStr = toLocalDateString();
  const trainedToday = useMemo(() => {
    const hsToday = (workoutLogs || []).some(
      (l) => (l?.completed_on || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    const strToday = (badgeData.strengthLogs || []).some(
      (l) => (l?.workout_date || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    const expToday = (badgeData.expressLogs || []).some(
      (l) => (l?.completed_on || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    return hsToday || strToday || expToday;
  }, [workoutLogs, badgeData.strengthLogs, badgeData.expressLogs, todayStr]);

  const handleActivateFreeze = async () => {
    if (!user?.id || activatingFreeze) return;
    setActivatingFreeze(true);
    try {
      await activateStreakFreezeForToday({
        userId: user.id,
        appProfile,
        updateAppProfile,
        progression,
      });
      await refreshProgression();
      setFreezeOpen(false);
      showToast({
        type: 'success',
        title: 'Streak Freeze Activated',
        message: 'Your streak is protected for today. Refreshes next Monday.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could Not Activate Freeze',
        message: err?.message || 'Unable to activate streak freeze.',
      });
    } finally {
      setActivatingFreeze(false);
    }
  };

  const userEmail = user?.email || '';
  const currentPhase = progression?.current_phase || 1;
  const currentDay = unlockedDay || 1;
  const currentWeek = getDayInfo(currentDay)?.week || 1;
  const isAdmin = isAdminUser(user, profile, session);
  const canOpenStrength = canAccessStrength(user, session);

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      if (resetModalMode === 'full') {
        await resetEverythingToDayOne();
        setBadgeData({ holds: [], strengthLogs: [], routineHistory: [], expressLogs: [] });
        setResetModalMode(null);
        showToast({
          type: 'success',
          title: 'Full Fresh Start Complete',
          message: 'Handstand, Strength Cycle, Daily Routine & Bulk Progress reset to Day 1.',
        });
      } else {
        await resetHandstandToDayOne();
        setResetModalMode(null);
        showToast({
          type: 'success',
          title: 'Handstand Reset to Day 1',
          message: 'Phase 1, Week 1, Day 1 ready. Strength & Routine data untouched.',
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Reset Failed',
        message: err?.message || 'Could not complete reset.',
      });
    } finally {
      setResetting(false);
    }
  };

  const handleExportJson = async () => {
    if (!user?.id) return;
    try {
      const [checkins, holds, cycleState, strengthLogs, routineRes, weightLogs] =
        await Promise.all([
          getWorkoutCheckins(user.id, 200).catch(() => []),
          getFreestandingHolds(user.id).catch(() => []),
          fetchStrengthCycleState(user.id).catch(() => null),
          fetchStrengthWorkoutLogs(user.id, 200).catch(() => []),
          fetchDailyRoutineHistory(user.id, 120).catch(() => ({ history: [] })),
          fetchBodyWeightLogs(user.id).catch(() => []),
        ]);

      const exportBundle = {
        exportedAt: new Date().toISOString(),
        app: '6 Month Handstand & Strength PWA',
        athlete: {
          displayName: appProfile?.display_name,
          fitnessGoal: appProfile?.fitness_goal,
          email: userEmail,
        },
        handstand: {
          progression,
          completedDays,
          workoutLogs,
          phaseTestResults,
          checkins,
          freestandingHolds: holds,
        },
        strengthAndRoutine: {
          cycleState,
          workoutLogs: strengthLogs,
          dailyRoutineHistory: routineRes?.history || [],
          bodyWeightLogs: weightLogs,
        },
        achievements: {
          unlockedCount: achievements.unlockedCount,
          badges: achievements.badges,
        },
      };

      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `handstand-strength-progress-${toLocalDateString()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      showToast({
        type: 'success',
        title: 'Progress Exported (JSON)',
        message: 'Your personal workout backup has been downloaded.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Export Failed',
        message: err?.message || 'Unable to export progress JSON.',
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Profile Identity Card (Photo Upload, 8 Avatars, Name/Goal, Cloud Sync Pill) */}
      <ProfileIdentityCard
        userEmail={userEmail}
        currentPhase={currentPhase}
        currentWeek={currentWeek}
        currentDay={currentDay}
        profileMetrics={profile}
        appProfile={appProfile}
        onUpdateAppProfile={updateAppProfile}
        onUploadAvatar={uploadAvatar}
        onRemoveAvatar={removeAvatar}
      />

      {/* Athlete Rank & XP Progress Card */}
      <AthleteRankCard xpState={xpState} />

      {/* Opt-In Community Leaderboard Launcher */}
      <button
        type="button"
        onClick={() => setLeaderboardOpen(true)}
        className="w-full text-left relative overflow-hidden rounded-2xl p-4 bg-gradient-to-r from-amber-500/18 via-[#0E1624] to-violet-500/18 border border-amber-400/45 shadow-[0_0_24px_rgba(245,158,11,0.14)] flex items-center justify-between gap-3 hover:border-amber-300 transition-all group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(250,204,21,0.4)]">
            <Trophy size={20} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              <Users size={10} />
              <span>{appProfile?.leaderboard_opted_in ? 'Opted In • Live' : 'Privacy Opt-In'}</span>
            </div>
            <h3 className="text-sm font-extrabold text-zinc-50 truncate">
              {t('leaderboard.title')}
            </h3>
            <p className="text-[11px] text-zinc-300/85 truncate">
              {t('leaderboard.subtitle')}
            </p>
          </div>
        </div>
        <ChevronRight
          size={18}
          className="text-amber-300 shrink-0 group-hover:translate-x-1 transition-transform"
        />
      </button>

      {/* Monthly Fitness Wrapped Launcher */}
      <button
        type="button"
        onClick={() => setWrappedOpen(true)}
        className="w-full text-left relative overflow-hidden rounded-2xl p-4 bg-gradient-to-r from-fuchsia-500/18 via-[#101222] to-cyan-500/18 border border-fuchsia-400/45 shadow-[0_0_24px_rgba(217,70,239,0.16)] flex items-center justify-between gap-3 hover:border-fuchsia-300 transition-all group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-fuchsia-400 via-violet-500 to-cyan-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(217,70,239,0.4)]">
            <Sparkles size={20} strokeWidth={2.3} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-fuchsia-300">
              <span>Monthly Story Recap</span>
            </div>
            <h3 className="text-sm font-extrabold text-zinc-50 truncate">
              {t('v4.wrappedTitle')}
            </h3>
            <p className="text-[11px] text-zinc-300/85 truncate">
              {t('v4.wrappedSub')}
            </p>
          </div>
        </div>
        <ChevronRight
          size={18}
          className="text-fuchsia-300 shrink-0 group-hover:translate-x-1 transition-transform"
        />
      </button>

      {/* Quick Shortcut to Strength & Daily Routine */}
      {canOpenStrength && (
        <Link
          to="/strength"
          className="relative overflow-hidden rounded-2xl p-4 bg-gradient-to-r from-[#F97316]/20 via-[#0E1624] to-[#06B6D4]/20 border border-[#F59E0B]/50 shadow-[0_0_24px_rgba(245,158,11,0.18)] flex items-center justify-between gap-3 hover:border-[#F59E0B] transition-all group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.45)]">
              <Dumbbell size={20} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#F59E0B]">
                <Sparkles size={10} />
                <span>4-Day Cycle &amp; Habits</span>
              </div>
              <h3 className="text-sm font-extrabold text-zinc-50 truncate">
                Open Strength &amp; Routine
              </h3>
              <p className="text-[11px] text-zinc-300/85 truncate">
                Strength Workouts • Daily Timeline • Bulk Progress
              </p>
            </div>
          </div>
          <ChevronRight
            size={18}
            className="text-[#F59E0B] shrink-0 group-hover:translate-x-1 transition-transform"
          />
        </Link>
      )}

      {/* 8 Dynamic Achievement Badges */}
      <AchievementBadgesGrid
        badges={achievements.badges}
        unlockedCount={achievements.unlockedCount}
        totalCount={achievements.totalCount}
      />

      {/* Accent Theme, Sound/Haptics, Help & JSON Export */}
      <ProfileSettingsCard
        appProfile={appProfile}
        onUpdateAppProfile={updateAppProfile}
        onOpenHelp={() => setHelpOpen(true)}
        onExportJson={handleExportJson}
      />

      {/* Progress & Reset Section */}
      <div className="pro-card rounded-2xl p-4 space-y-3 border-emerald-500/25">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-neon text-xs font-mono font-bold uppercase tracking-wider">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center">
              <Trophy size={14} strokeWidth={2} />
            </div>
            <span>Progress &amp; Reset</span>
          </div>
          <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
            Day {currentDay} / 182
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Phase / Wk</p>
            <p className="text-xs font-mono font-bold text-cyan-300 mt-0.5">
              P{currentPhase} • W{currentWeek}
            </p>
          </div>
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Completed</p>
            <p className="text-xs font-mono font-bold text-neon mt-0.5">
              {completedDays.length} days
            </p>
          </div>
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Streak</p>
            <p className="text-xs font-mono font-bold text-orange-300 mt-0.5">
              {progression?.current_streak || 0}d
            </p>
          </div>
        </div>

        {/* Weekly Streak Freeze Row */}
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#070C14]/85 border border-sky-500/20 px-3 py-2">
          <span className="text-[11px] font-semibold text-zinc-300">
            {t('freeze.title')}
          </span>
          <StreakFreezePill
            freezeState={freezeState}
            onClick={() => setFreezeOpen(true)}
            compact
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <Link
            to="/placement"
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-cyan-500/10 border border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <Compass size={14} strokeWidth={2} />
            <span>Optional Placement Test</span>
          </Link>

          <button
            type="button"
            onClick={() => setResetModalMode('handstand')}
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-rose-950/35 border border-rose-500/35 text-rose-200 hover:bg-rose-950/65 hover:border-rose-400/65 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <RotateCcw size={14} strokeWidth={2} />
            <span>Reset Handstand Only</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setResetModalMode('full')}
          className="w-full min-h-[42px] px-3 rounded-xl bg-rose-500/15 border border-rose-500/50 text-rose-300 hover:bg-rose-500/25 hover:border-rose-400 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all"
        >
          <TriangleAlert size={14} strokeWidth={2} />
          <span>Full Fresh Start (Reset Everything to Day 1)</span>
        </button>
      </div>

      {/* Admin Entry (STRICTLY visible to VITE_ADMIN_EMAIL only) */}
      {isAdmin && (
        <Link
          to="/admin"
          className="pro-card rounded-2xl p-4 border-cyan-500/40 flex items-center justify-between gap-3 hover:border-cyan-400/70 transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950/70 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
              <Shield size={20} strokeWidth={2} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-100">Admin Panel</h3>
              <p className="text-xs text-zinc-400">View athlete KPIs, wrist alerts &amp; CSV exports</p>
            </div>
          </div>
          <ChevronRight size={18} className="text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}

      {/* PWA Installation Card */}
      <div className="pro-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-[#22C55E] text-xs font-semibold uppercase tracking-wider">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/12 border border-emerald-400/30 flex items-center justify-center">
            <Smartphone size={14} strokeWidth={2} />
          </div>
          <span>Mobile App Installation</span>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-zinc-100">Install 6 Month Handstand</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Run standalone on your home screen with offline workouts, audio cues, haptics, and wake lock.
          </p>
        </div>

        {isInstalled ? (
          <div className="bg-[#0A0F14]/80 border border-[#22C55E]/35 rounded-xl p-3 flex items-center gap-3 text-[#22C55E]">
            <CheckCircle2 size={20} className="shrink-0" />
            <div className="text-xs">
              <span className="font-semibold block text-zinc-100">App Installed</span>
              <span className="text-zinc-400">Running cleanly in standalone mode.</span>
            </div>
          </div>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={installApp}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#22C55E] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#22C55E]/90 active:scale-[0.98] transition-all shadow-[0_0_16px_rgba(34,197,94,0.3)]"
          >
            <Download size={18} />
            <span>Install App</span>
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold text-xs flex items-center justify-center gap-2 hover:bg-cyan-500/30 transition-all"
          >
            <Smartphone size={16} />
            <span>Add to iPhone Home Screen Guide</span>
          </button>
        ) : (
          <div className="bg-[#0A0F14]/70 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <Smartphone size={16} className="text-zinc-500 shrink-0" />
              <span>Available via browser Install / Share menu</span>
            </div>
            <button
              type="button"
              onClick={installApp}
              className="min-h-[38px] px-3 py-1 rounded-lg bg-zinc-800 text-zinc-200 font-medium hover:bg-zinc-700 transition-colors shrink-0"
            >
              Install App
            </button>
          </div>
        )}
      </div>

      {/* About App & Logo Card */}
      <div className="pro-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <Info size={15} />
          <span>About Application</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <BrandLogo size={44} showWordmark={true} subtitle="Version 4.0 • Handstand & Strength" />
        </div>
      </div>

      {/* Account Actions */}
      <div className="pro-card rounded-2xl overflow-hidden divide-y divide-white/10">
        <button
          type="button"
          onClick={signOut}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between hover:bg-white/[0.04] transition-colors text-left"
        >
          <div className="flex items-center gap-3 text-sm text-rose-400 font-medium">
            <LogOut size={18} />
            <span>Sign Out</span>
          </div>
        </button>

        <div className="min-h-[48px] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm text-zinc-200">
            <Shield size={18} className="text-[#22C55E]" />
            <span>Safety Disclaimer &amp; Terms</span>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            {profile?.disclaimer_accepted_at ? 'Accepted' : 'Required'}
          </span>
        </div>
      </div>

      <IOSInstallModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
      {helpOpen && (
        <Suspense fallback={null}>
          <HelpSafetyModal
            open={true}
            onClose={() => setHelpOpen(false)}
            onReplayTour={openQuickTour}
          />
        </Suspense>
      )}
      <ResetProgressModal
        open={Boolean(resetModalMode)}
        mode={resetModalMode || 'handstand'}
        resetting={resetting}
        onConfirm={handleConfirmReset}
        onClose={() => setResetModalMode(null)}
      />
      {leaderboardOpen && (
        <Suspense fallback={null}>
          <LeaderboardModal
            open={true}
            onClose={() => setLeaderboardOpen(false)}
            userId={user?.id}
            appProfile={appProfile}
            updateAppProfile={updateAppProfile}
            xpState={xpState}
            currentStreak={progression?.current_streak || 0}
          />
        </Suspense>
      )}
      {freezeOpen && (
        <Suspense fallback={null}>
          <StreakFreezeModal
            open={true}
            onClose={() => setFreezeOpen(false)}
            freezeState={freezeState}
            streak={progression?.current_streak || 0}
            trainedToday={trainedToday}
            activating={activatingFreeze}
            onConfirmActivate={handleActivateFreeze}
          />
        </Suspense>
      )}
      {wrappedOpen && (
        <Suspense fallback={null}>
          <FitnessWrappedModal
            open={true}
            onClose={() => setWrappedOpen(false)}
            appProfile={appProfile}
            progression={progression}
            completedDays={completedDays}
            workoutLogs={workoutLogs}
            strengthLogs={badgeData.strengthLogs}
            routineHistory={badgeData.routineHistory}
            holds={badgeData.holds}
            expressLogs={badgeData.expressLogs}
          />
        </Suspense>
      )}
    </div>
  );
}


export default ProfileScreen;
