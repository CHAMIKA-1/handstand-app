import { Suspense, lazy, useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Compass,
  Flame,
  GitBranch,
  Layers,
  ShieldAlert,
  Sun,
  Timer,
} from 'lucide-react';
import workoutPlan from '../../data/workoutPlan.json';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getDayInfo, toLocalDateString } from '../progression/progression';
import {
  fetchDailyRoutineHistory,
  fetchStrengthWorkoutLogs,
  getLocalWorkoutLogs,
} from '../strength/strengthRepo';
import { TRAINING_SPLIT_MODES } from '../strength/strengthData';
import { getFreestandingHolds } from '../health/trackingRepo';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import {
  activateStreakFreezeForToday,
  getExpressWorkoutLogs,
  getStreakFreezeState,
} from '../gamification/streakFreeze';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { PageLoadingSkeleton, WorkoutSkeleton } from '../../components/common/SkeletonCard';
import { useToast } from '../../components/common/ToastContext';
import { HomeGreetingHeader } from './HomeGreetingHeader';
import { TodayCard } from './TodayCard';
import { WeekAccordion } from './WeekAccordion';
import { FreestandingHoldView } from './FreestandingHoldView';
import { HandstandUnlockModal } from './HandstandUnlockModal';
import { playCompletionTone, unlockAudio, getSoundEnabled } from './audioCues';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const RoadmapScreen = lazy(() => import('../roadmap/RoadmapScreen'));
const StreakFreezeModal = lazy(() => import('../../components/gamification/StreakFreezeModal'));

export function WorkoutScreen({ initialSubTab = 'today' }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { appProfile, updateAppProfile } = useUserAppProfile();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const {
    progression,
    unlockedDay,
    completedDays,
    workoutLogs,
    phaseTestResults,
    loading,
    completeRestDay,
    refreshProgression,
  } = useProgression();

  const [subTab, setSubTab] = useState(initialSubTab === 'roadmap' ? 'roadmap' : 'today');
  const [freestandingOpen, setFreestandingOpen] = useState(false);
  const [openWeek, setOpenWeek] = useState(1);
  const [isRestCompleting, setIsRestCompleting] = useState(false);
  const [unlockModal, setUnlockModal] = useState(null);
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [activatingFreeze, setActivatingFreeze] = useState(false);
  const [extraStats, setExtraStats] = useState({
    holds: [],
    strengthLogs: [],
    routineHistory: [],
    expressLogs: [],
  });

  useEffect(() => {
    setSubTab(initialSubTab === 'roadmap' ? 'roadmap' : 'today');
    if (initialSubTab === 'roadmap') {
      setFreestandingOpen(false);
    }
  }, [initialSubTab]);

  const loadExtraStats = useCallback(() => {
    if (!user?.id) {
      setExtraStats({ holds: [], strengthLogs: [], routineHistory: [], expressLogs: [] });
      return;
    }
    const localExpress = getExpressWorkoutLogs(user.id);
    const localStrength = getLocalWorkoutLogs(user.id);
    setExtraStats((prev) => ({
      ...prev,
      strengthLogs: prev.strengthLogs.length ? prev.strengthLogs : localStrength,
      expressLogs: localExpress,
    }));

    Promise.all([
      getFreestandingHolds(user.id).catch(() => []),
      fetchStrengthWorkoutLogs(user.id, 120).catch(() => localStrength),
      fetchDailyRoutineHistory(user.id, 90).catch(() => ({ history: [] })),
    ]).then(([holds, sLogs, routineRes]) => {
      setExtraStats({
        holds: Array.isArray(holds) ? holds : [],
        strengthLogs: Array.isArray(sLogs) ? sLogs : [],
        routineHistory: Array.isArray(routineRes?.history) ? routineRes.history : [],
        expressLogs: getExpressWorkoutLogs(user.id),
      });
    });
  }, [user?.id]);

  useEffect(() => {
    loadExtraStats();
    if (typeof window === 'undefined') return undefined;
    const handleSync = () => loadExtraStats();
    window.addEventListener('handstand-progression-updated', handleSync);
    window.addEventListener('strength-data-reset', handleSync);
    window.addEventListener('strength-progression-updated', handleSync);
    return () => {
      window.removeEventListener('handstand-progression-updated', handleSync);
      window.removeEventListener('strength-data-reset', handleSync);
      window.removeEventListener('strength-progression-updated', handleSync);
    };
  }, [loadExtraStats]);

  // Group workoutPlan into 26 weeks
  const weeksData = useMemo(() => {
    const map = new Map();
    for (let w = 1; w <= 26; w += 1) {
      map.set(w, []);
    }
    for (const d of workoutPlan) {
      if (map.has(d.week)) {
        map.get(d.week).push(d);
      }
    }
    return Array.from(map.entries()).map(([weekNum, days]) => ({
      weekNum,
      days,
    }));
  }, []);

  // Auto-expand ONLY the user's current active week
  useEffect(() => {
    const activeInfo = getDayInfo(unlockedDay);
    if (activeInfo?.week) {
      setOpenWeek(activeInfo.week);
    }
  }, [unlockedDay]);

  const handleToggleWeek = useCallback((weekNumber) => {
    setOpenWeek((prev) => (prev === weekNumber ? null : weekNumber));
  }, []);

  const currentDayInfo = useMemo(() => {
    return getDayInfo(unlockedDay) || workoutPlan[0];
  }, [unlockedDay]);

  const xpState = useMemo(
    () =>
      computeAthleteXpAndRank({
        completedDaysCount: completedDays.length,
        strengthLogs: extraStats.strengthLogs,
        routineHistory: extraStats.routineHistory,
        holds: extraStats.holds,
        expressLogs: extraStats.expressLogs,
      }),
    [completedDays.length, extraStats]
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
    const strToday = (extraStats.strengthLogs || []).some(
      (l) => (l?.workout_date || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    const expToday = (extraStats.expressLogs || []).some(
      (l) => (l?.completed_on || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    return hsToday || strToday || expToday;
  }, [workoutLogs, extraStats.strengthLogs, extraStats.expressLogs, todayStr]);

  const splitMode =
    appProfile?.training_split_mode === TRAINING_SPLIT_MODES.COMBINED
      ? TRAINING_SPLIT_MODES.COMBINED
      : TRAINING_SPLIT_MODES.SPLIT_AM_PM;

  const handleToggleSplitMode = async () => {
    triggerSetHaptic();
    const nextMode =
      splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
        ? TRAINING_SPLIT_MODES.COMBINED
        : TRAINING_SPLIT_MODES.SPLIT_AM_PM;
    await updateAppProfile({ training_split_mode: nextMode });
    showToast({
      type: 'info',
      title:
        nextMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
          ? t('split.amPmShort')
          : t('split.combinedShort'),
      message:
        nextMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
          ? t('split.amPmDesc')
          : t('split.combinedDesc'),
    });
  };

  const handleCompleteRestDay = async (dayNumber) => {
    try {
      unlockAudio();
      setIsRestCompleting(true);
      const res = await completeRestDay(dayNumber);
      if (getSoundEnabled()) playCompletionTone();
      triggerCelebrateHaptic();
      if (user?.id) {
        syncLeaderboardIfOptedIn(user.id, appProfile, { progression: res }).catch(() => {});
      }
      setUnlockModal({
        completedDay: dayNumber,
        unlockedNextDay: res?.unlockedNextDay || Math.min(182, dayNumber + 1),
        streak: res?.current_streak || 1,
        isReplay: Boolean(res?.wasReplay),
      });
    } catch (err) {
      console.error('Failed to complete rest day:', err);
    } finally {
      setIsRestCompleting(false);
    }
  };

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
        message: 'Your streak is protected for today. Next free freeze refreshes Monday.',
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

  if (loading) {
    return <WorkoutSkeleton />;
  }

  const showOptionalPlacementLink = unlockedDay === 1 && completedDays.length === 0;

  return (
    <div className="space-y-4 pb-6">
      {/* Clean Top Segmented Sub-Tab Pill: Today | Roadmap & Skill Tree */}
      <div
        role="tablist"
        aria-label="Handstand sections"
        className="p-1 rounded-2xl bg-[#070B14]/95 border border-white/12 grid grid-cols-2 gap-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'today'}
          onClick={() => setSubTab('today')}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            subTab === 'today'
              ? 'bg-gradient-to-r from-[#22C55E] to-[#39FF14] text-zinc-950 shadow-[0_0_16px_rgba(57,255,20,0.28)]'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Flame size={14} />
          <span>{t('handstand.subToday')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'roadmap'}
          onClick={() => {
            setSubTab('roadmap');
            setFreestandingOpen(false);
          }}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            subTab === 'roadmap'
              ? 'bg-gradient-to-r from-[#06B6D4] to-[#38BDF8] text-zinc-950 shadow-[0_0_16px_rgba(6,182,212,0.3)]'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <GitBranch size={14} />
          <span className="truncate">{t('handstand.subRoadmap')}</span>
        </button>
      </div>

      {subTab === 'roadmap' ? (
        <Suspense fallback={<PageLoadingSkeleton />}>
          <RoadmapScreen />
        </Suspense>
      ) : (
        <>
          {/* Compact Personal Greeting Header (Avatar, Greeting, Streak/Freeze, Mon-Sun Strip) */}
          <HomeGreetingHeader
            appProfile={appProfile}
            streak={progression?.current_streak || 0}
            workoutLogs={workoutLogs}
            strengthLogs={extraStats.strengthLogs}
            expressLogs={extraStats.expressLogs}
            xpState={xpState}
            freezeState={freezeState}
            onOpenFreeze={() => setFreezeOpen(true)}
          />

          {/* Sleek Subtle AM / PM Split Pill (1-Tap Toggle: Split vs Combined) */}
          <button
            type="button"
            onClick={handleToggleSplitMode}
            className="w-full px-3.5 py-2 rounded-2xl bg-[#090F1B]/95 border border-white/10 hover:border-cyan-400/45 flex items-center justify-between gap-2 text-left transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                  splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                    ? 'bg-cyan-500/15 border border-cyan-400/40 text-cyan-300'
                    : 'bg-amber-500/15 border border-amber-400/40 text-amber-300'
                }`}
              >
                {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM ? (
                  <Sun size={12} />
                ) : (
                  <Layers size={12} />
                )}
              </span>
              <span className="text-[11px] font-bold text-zinc-200 truncate">
                {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                  ? t('split.amPmPill')
                  : t('split.combinedPill')}
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0">
              {t('split.switchLabel')}
            </span>
          </button>

          {freestandingOpen ? (
            /* Freestanding Hold Quick Timer View */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <button
                  type="button"
                  onClick={() => setFreestandingOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/12 text-xs font-bold text-zinc-200 hover:border-cyan-400/50 transition-colors"
                >
                  <ArrowLeft size={13} />
                  <span>{t('handstand.backToToday')}</span>
                </button>
                <span className="text-[11px] font-mono font-bold text-cyan-300 flex items-center gap-1">
                  <Timer size={12} />
                  <span>{t('workout.freestandingHold')}</span>
                </span>
              </div>
              <FreestandingHoldView />
            </div>
          ) : (
            <>
              {/* Hero Today Handstand Card (+ Built-In Freestanding Hold Quick Timer) */}
              <TodayCard
                dayInfo={currentDayInfo}
                progression={progression}
                completedCount={completedDays.length}
                onCompleteRestDay={handleCompleteRestDay}
                onOpenFreestanding={() => setFreestandingOpen(true)}
                isRestCompleting={isRestCompleting}
              />

              {/* Discreet Optional Placement Link (Day 1 zero-state only) */}
              {showOptionalPlacementLink && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#090F1A]/80 border border-white/[0.08] text-[11px]">
                  <span className="text-zinc-400 flex items-center gap-1.5 truncate">
                    <Compass size={13} className="text-cyan-400 shrink-0" />
                    <span className="truncate">{t('workout.placementPrompt')}</span>
                  </span>
                  <Link
                    to="/placement"
                    className="text-cyan-300 hover:text-cyan-200 font-bold shrink-0"
                  >
                    {t('workout.placementLink')}
                  </Link>
                </div>
              )}

              {/* Compact Wrist Safety Notice */}
              <div className="bg-[#090F1A]/70 border border-white/[0.08] rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
                <ShieldAlert size={15} className="text-amber-400 shrink-0" />
                <p className="text-[11px] text-zinc-400 leading-snug">
                  <strong className="text-zinc-200">{t('workout.wristSafetyLabel')}</strong>{' '}
                  {t('workout.wristSafetyText')}
                </p>
              </div>

              {/* Clean Collapsible 26-Week List (auto-expands active week only) */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
                    {t('workout.progressionPath')}
                  </h3>
                  <span className="text-[11px] font-mono text-emerald-300 font-bold tabular-nums">
                    Day {unlockedDay} / 182
                  </span>
                </div>

                <div className="space-y-2">
                  {weeksData.map(({ weekNum, days }) => (
                    <WeekAccordion
                      key={weekNum}
                      weekNumber={weekNum}
                      days={days}
                      isOpen={openWeek === weekNum}
                      onToggle={handleToggleWeek}
                      progression={progression}
                      phaseTestResults={phaseTestResults}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Celebratory Unlock Modal when completing Rest Day */}
      <HandstandUnlockModal
        open={Boolean(unlockModal)}
        completedDay={unlockModal?.completedDay}
        unlockedNextDay={unlockModal?.unlockedNextDay}
        streak={unlockModal?.streak}
        isReplay={Boolean(unlockModal?.isReplay)}
        onGoToNextDay={() => {
          const next = unlockModal?.unlockedNextDay;
          setUnlockModal(null);
          if (next) navigate(`/day/${next}`);
        }}
        onClose={() => setUnlockModal(null)}
      />

      {/* Weekly Streak Freeze Confirmation Modal (lazy-loaded on tap) */}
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
