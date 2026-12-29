import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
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
  resetStrengthOnlyForUser,
} from '../strength/strengthRepo';
import { fetchStrengthProgression } from '../strength/strengthProgressionRepo';
import { computeUserAchievements } from '../achievements/achievementsEngine';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import {
  activateStreakFreezeForToday,
  getExpressWorkoutLogs,
  getStreakFreezeState,
} from '../gamification/streakFreeze';
import { AchievementBadgesGrid } from '../../components/profile/AchievementBadgesGrid';
import { AthleteRankCard } from '../../components/profile/AthleteRankCard';
import { StreakFreezePill } from '../../components/gamification/StreakFreezeModal';
import { ProfileIdentityCard } from './ProfileIdentityCard';
import { ProfileSettingsCard } from './ProfileSettingsCard';
import { useLanguage } from '../i18n/LanguageContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useToast } from '../../components/common/ToastContext';
import { BrandLogo } from '../navigation/BrandLogo';
import { IOSInstallModal } from '../navigation/PWAInstallBanner';
import { isAdminUser } from '../admin/adminAuth';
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
  RotateCcw,
  Loader2,
  TriangleAlert,
  X,
  Trophy,
} from 'lucide-react';

const HelpSafetyModal = lazy(() => import('../../components/onboarding/HelpSafetyModal'));
const StreakFreezeModal = lazy(() => import('../../components/gamification/StreakFreezeModal'));

function ResetProgressModal({ open, mode = 'handstand', resetting, onConfirm, onClose }) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  const isFullReset = mode === 'full';
  const isStrengthReset = mode === 'strength';

  const modalTitle = isFullReset
    ? 'Full Fresh Start (Reset All)?'
    : isStrengthReset
      ? 'Reset Strength to Level 1 Day 1?'
      : 'Reset Handstand to Day 1?';

  const modalSubtitle = isFullReset
    ? 'Handstand + Strength + Routine + Bulk'
    : isStrengthReset
      ? '6-Level Strength Program Only'
      : 'Handstand Program Only';

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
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
            <h3 className="text-base font-black text-zinc-50 leading-tight">{modalTitle}</h3>
            <p className="text-[11px] font-mono text-rose-300 mt-0.5">{modalSubtitle}</p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs leading-relaxed">
          <div className="rounded-xl bg-rose-950/35 border border-rose-500/35 p-3 text-rose-100/95 space-y-1">
            <p className="font-bold text-rose-200">What WILL reset:</p>
            {isFullReset ? (
              <p className="text-zinc-300">
                Wipes BOTH your <strong>6-Month Handstand</strong> progress (Day 1, 0 logs, 0 holds, 0 streak, phase tests) AND your <strong>6-Level Strength</strong> progression (Level 1 Day 1, 0 sessions), <strong>Daily Routine</strong> habits, and <strong>Bulk Weight logs</strong>.
              </p>
            ) : isStrengthReset ? (
              <p className="text-zinc-300">
                Your <strong>6-Level Strength Program</strong> returns to <strong>Level 1, Day 1 — Push</strong> (unlocked day = 1, Strength sessions &amp; progression cleared).
              </p>
            ) : (
              <p className="text-zinc-300">
                Your <strong>6-Month Handstand</strong> program returns to <strong>Phase 1, Week 1, Day 1</strong> (completed days cleared, Handstand streak set to 0).
              </p>
            )}
          </div>

          <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/35 p-3 text-emerald-100/95 space-y-1">
            <p className="font-bold text-emerald-300">What stays 100% SAFE &amp; UNTOUCHED:</p>
            {isFullReset ? (
              <p className="text-zinc-300">
                You stay <strong>signed in</strong> with your profile photo, display name, My Gear weights, theme settings, Private Vault photos, and account intact.
              </p>
            ) : isStrengthReset ? (
              <p className="text-zinc-300">
                Your <strong>6-Month Handstand</strong> progress, <strong>My Gear</strong> weights, <strong>Daily Routine</strong>, <strong>Bulk Weight logs</strong>, and Private Vault remain untouched.
              </p>
            ) : (
              <p className="text-zinc-300">
                Your <strong>6-Level Strength</strong> progress, <strong>My Gear</strong>, <strong>Daily Routine</strong>, <strong>Bulk Weight logs</strong>, and profile settings will NOT be affected.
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
                <span>
                  {isFullReset
                    ? 'Reset Everything'
                    : isStrengthReset
                      ? 'Reset Strength'
                      : 'Reset Handstand'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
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
    openSetupWizard,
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
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [activatingFreeze, setActivatingFreeze] = useState(false);

  const [badgeData, setBadgeData] = useState({
    holds: [],
    strengthLogs: [],
    routineHistory: [],
    expressLogs: [],
    strengthUnlockedDay: 1,
    strengthLevel: 1,
  });

  useEffect(() => {
    let active = true;
    const loadBadgeStats = () => {
      if (!user?.id) {
        setBadgeData({
          holds: [],
          strengthLogs: [],
          routineHistory: [],
          expressLogs: [],
          strengthUnlockedDay: 1,
          strengthLevel: 1,
        });
        return;
      }
      Promise.all([
        getFreestandingHolds(user.id).catch(() => []),
        fetchStrengthWorkoutLogs(user.id, 120).catch(() => []),
        fetchDailyRoutineHistory(user.id, 60).catch(() => ({ history: [] })),
        fetchStrengthProgression(user.id).catch(() => null),
      ]).then(([holds, strengthLogs, routineRes, strProg]) => {
        if (!active) return;
        setBadgeData({
          holds: Array.isArray(holds) ? holds : [],
          strengthLogs: Array.isArray(strengthLogs) ? strengthLogs : [],
          routineHistory: Array.isArray(routineRes?.history) ? routineRes.history : [],
          expressLogs: getExpressWorkoutLogs(user.id),
          strengthUnlockedDay: Number(strProg?.unlocked_day) || 1,
          strengthLevel: Number(strProg?.current_level) || 1,
        });
      });
    };

    loadBadgeStats();
    if (typeof window !== 'undefined') {
      window.addEventListener('handstand-progression-updated', loadBadgeStats);
      window.addEventListener('strength-data-reset', loadBadgeStats);
      window.addEventListener('strength-progression-updated', loadBadgeStats);
    }
    return () => {
      active = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('handstand-progression-updated', loadBadgeStats);
        window.removeEventListener('strength-data-reset', loadBadgeStats);
        window.removeEventListener('strength-progression-updated', loadBadgeStats);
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

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      if (resetModalMode === 'full') {
        await resetEverythingToDayOne();
        setBadgeData({
          holds: [],
          strengthLogs: [],
          routineHistory: [],
          expressLogs: [],
          strengthUnlockedDay: 1,
          strengthLevel: 1,
        });
        setResetModalMode(null);
        showToast({
          type: 'success',
          title: 'Full Fresh Start Complete',
          message: 'Handstand, Strength Levels, Daily Routine & Bulk Progress reset to Day 1.',
        });
      } else if (resetModalMode === 'strength') {
        await resetStrengthOnlyForUser(user?.id);
        setBadgeData((prev) => ({
          ...prev,
          strengthLogs: [],
          strengthUnlockedDay: 1,
          strengthLevel: 1,
        }));
        setResetModalMode(null);
        showToast({
          type: 'success',
          title: 'Strength Reset to Level 1 Day 1',
          message: 'Handstand, Daily Routine & Bulk Progress stayed untouched.',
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
      const [
        checkins,
        holds,
        cycleState,
        strengthProg,
        strengthLogs,
        routineRes,
        weightLogs,
      ] = await Promise.all([
        getWorkoutCheckins(user.id, 200).catch(() => []),
        getFreestandingHolds(user.id).catch(() => []),
        fetchStrengthCycleState(user.id).catch(() => null),
        fetchStrengthProgression(user.id).catch(() => null),
        fetchStrengthWorkoutLogs(user.id, 200).catch(() => []),
        fetchDailyRoutineHistory(user.id, 120).catch(() => ({ history: [] })),
        fetchBodyWeightLogs(user.id).catch(() => []),
      ]);

      const exportBundle = {
        exportedAt: new Date().toISOString(),
        app: '6 Month Handstand & Strength PWA (V5)',
        athlete: {
          displayName: appProfile?.display_name,
          fitnessGoal: appProfile?.fitness_goal,
          email: userEmail,
          strengthGear: appProfile?.strength_gear,
          trainingSplitMode: appProfile?.training_split_mode,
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
          strengthProgression: strengthProg,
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
    <div className="space-y-4 pb-6">
      {/* 1. Profile Identity Card (Avatar/Crop/Name/Goal) */}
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

      {/* 2. Athlete Rank & XP Card */}
      <AthleteRankCard xpState={xpState} />

      {/* 3. 8 Dynamic Achievement Badges */}
      <AchievementBadgesGrid
        badges={achievements.badges}
        unlockedCount={achievements.unlockedCount}
        totalCount={achievements.totalCount}
      />

      {/* 4. Settings (Language, Theme, Sound/Haptics/Voice, AM/PM Split, Setup Wizard, Help & JSON Export) */}
      <ProfileSettingsCard
        appProfile={appProfile}
        onUpdateAppProfile={updateAppProfile}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenSetupWizard={openSetupWizard}
        onExportJson={handleExportJson}
      />

      {/* 5. Progress & Reset Section (Handstand / Strength / Full Fresh Start) */}
      <div className="pro-card rounded-2xl p-4 space-y-3 border-emerald-500/25">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-neon text-xs font-mono font-bold uppercase tracking-wider">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center">
              <Trophy size={14} strokeWidth={2} />
            </div>
            <span>Progress &amp; Reset</span>
          </div>
          <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
            HS D{currentDay}/182 • STR D{badgeData.strengthUnlockedDay}/168
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Handstand</p>
            <p className="text-xs font-mono font-bold text-cyan-300 mt-0.5">
              P{currentPhase} • D{currentDay}
            </p>
          </div>
          <div className="rounded-xl bg-[#070C14]/85 border border-white/10 p-2.5">
            <p className="text-[10px] text-zinc-400">Strength</p>
            <p className="text-xs font-mono font-bold text-amber-300 mt-0.5">
              L{badgeData.strengthLevel} • D{badgeData.strengthUnlockedDay}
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

        <Link
          to="/placement"
          className="w-full min-h-[40px] px-3 rounded-xl bg-cyan-500/10 border border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/20 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
        >
          <Compass size={14} strokeWidth={2} />
          <span>Optional Handstand Placement Test</span>
        </Link>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setResetModalMode('handstand')}
            className="min-h-[40px] px-2.5 rounded-xl bg-rose-950/35 border border-rose-500/35 text-rose-200 hover:bg-rose-950/65 hover:border-rose-400/65 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <RotateCcw size={13} strokeWidth={2} />
            <span>Reset Handstand</span>
          </button>

          <button
            type="button"
            onClick={() => setResetModalMode('strength')}
            className="min-h-[40px] px-2.5 rounded-xl bg-amber-950/35 border border-amber-500/35 text-amber-200 hover:bg-amber-950/65 hover:border-amber-400/65 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
          >
            <Dumbbell size={13} strokeWidth={2} />
            <span>Reset Strength</span>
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
          <BrandLogo size={44} showWordmark={true} subtitle="Version 7.0 • Handstand & 6-Level Strength" />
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
            onOpenSetupWizard={openSetupWizard}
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
    </div>
  );
}

export default ProfileScreen;
