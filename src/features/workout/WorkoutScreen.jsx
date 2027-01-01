import { Suspense, lazy, useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Compass,
  Layers,
  Moon,
  Sun,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import workoutPlan from '../../data/workoutPlan.json';
import phases from '../../data/phases.json';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getDayInfo, getDayStatus, toLocalDateString } from '../progression/progression';
import {
  fetchDailyRoutineHistory,
  fetchStrengthWorkoutLogs,
  getLocalWorkoutLogs,
} from '../strength/strengthRepo';
import {
  TRAINING_SPLIT_MODES,
  getStrengthDayPlan,
} from '../strength/strengthData';
import {
  buildDefaultStrengthProgression,
  fetchStrengthProgression,
  getLocalStrengthProgression,
} from '../strength/strengthProgressionRepo';
import { getFreestandingHolds } from '../health/trackingRepo';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import { computeUnifiedActivityStats } from '../../lib/activityStats';
import {
  activateStreakFreezeForToday,
  getExpressWorkoutLogs,
  getStreakFreezeState,
  recordExpressWorkout,
} from '../gamification/streakFreeze';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { PageLoadingSkeleton, WorkoutSkeleton } from '../../components/common/SkeletonCard';
import { useToast } from '../../components/common/ToastContext';
import { HomeGreetingHeader } from './HomeGreetingHeader';
import { TodayCard } from './TodayCard';
import { WeekAccordion } from './WeekAccordion';
import { FreestandingHoldView } from './FreestandingHoldView';
import { HandstandUnlockModal } from './HandstandUnlockModal';
import { MuscleFocusCard } from '../../components/workout/MuscleFocusCard';
import { playCompletionTone, unlockAudio, getSoundEnabled } from './audioCues';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const RoadmapScreen = lazy(() => import('../roadmap/RoadmapScreen'));
const StreakFreezeModal = lazy(() => import('../../components/gamification/StreakFreezeModal'));
const ExpressWorkoutModal = lazy(() => import('../../components/workout/ExpressWorkoutModal'));

const FOCUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'handstand', label: 'Handstand' },
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'arms', label: 'Arms' },
  { id: 'legs', label: 'Legs' },
  { id: 'abs', label: 'Abs' },
  { id: 'recovery', label: 'Recovery' },
];

const BODY_FOCUS_ROUTINES = [
  {
    id: 'focus-handstand',
    category: 'handstand',
    title: 'Handstand Foundation',
    meta: '15 mins • 5 Exercises',
    image: '/images/focus-handstand.jpeg',
    difficulty: 2,
    action: 'handstand',
  },
  {
    id: 'focus-chest',
    category: 'chest',
    title: 'Chest & Push Power',
    meta: '45 mins • 8 Exercises',
    image: '/images/focus-chest.jpeg',
    difficulty: 2,
    action: 'strength',
    focusCycle: 1,
  },
  {
    id: 'focus-back',
    category: 'back',
    title: 'Back & Pull Sculpt',
    meta: '45 mins • 8 Exercises',
    image: '/images/focus-back.jpeg',
    difficulty: 3,
    action: 'strength',
    focusCycle: 2,
  },
  {
    id: 'focus-arms',
    category: 'arms',
    title: 'Arms & Forearm Grip',
    meta: '40 mins • 8 Exercises',
    image: '/images/focus-arms.jpeg',
    difficulty: 2,
    action: 'strength',
    focusCycle: 2,
  },
  {
    id: 'focus-legs',
    category: 'legs',
    title: 'Leg & Glute Drive',
    meta: '45 mins • 8 Exercises',
    image: '/images/focus-legs.jpeg',
    difficulty: 3,
    action: 'strength',
    focusCycle: 3,
  },
  {
    id: 'focus-abs',
    category: 'abs',
    title: 'Core & Hollow Body',
    meta: '10 mins • Express Core',
    image: '/images/focus-abs.jpeg',
    difficulty: 2,
    action: 'express',
  },
  {
    id: 'focus-recovery',
    category: 'recovery',
    title: 'Wrist & Mobility Flow',
    meta: '15 mins • 4 Drills',
    image: '/images/focus-recovery.jpeg',
    difficulty: 1,
    action: 'strength',
    focusCycle: 4,
  },
];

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
  const [focusFilter, setFocusFilter] = useState('all');
  const [freestandingOpen, setFreestandingOpen] = useState(false);
  const [openWeek, setOpenWeek] = useState(1);
  const [isRestCompleting, setIsRestCompleting] = useState(false);
  const [unlockModal, setUnlockModal] = useState(null);
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [expressOpen, setExpressOpen] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const [activatingFreeze, setActivatingFreeze] = useState(false);
  const [extraStats, setExtraStats] = useState({
    holds: [],
    strengthLogs: [],
    routineHistory: [],
    expressLogs: [],
    strengthProgression: buildDefaultStrengthProgression(''),
  });

  useEffect(() => {
    setSubTab(initialSubTab === 'roadmap' ? 'roadmap' : 'today');
    if (initialSubTab === 'roadmap') {
      setFreestandingOpen(false);
    }
  }, [initialSubTab]);

  const loadExtraStats = useCallback(() => {
    if (!user?.id) {
      setExtraStats({
        holds: [],
        strengthLogs: [],
        routineHistory: [],
        expressLogs: [],
        strengthProgression: buildDefaultStrengthProgression(''),
      });
      return;
    }
    const localExpress = getExpressWorkoutLogs(user.id);
    const localStrength = getLocalWorkoutLogs(user.id);
    const localStrengthProg = getLocalStrengthProgression(user.id);
    setExtraStats((prev) => ({
      ...prev,
      strengthLogs: prev.strengthLogs.length ? prev.strengthLogs : localStrength,
      expressLogs: localExpress,
      strengthProgression:
        prev.strengthProgression?.user_id === user.id
          ? prev.strengthProgression
          : localStrengthProg,
    }));

    Promise.all([
      getFreestandingHolds(user.id).catch(() => []),
      fetchStrengthWorkoutLogs(user.id, 120).catch(() => localStrength),
      fetchDailyRoutineHistory(user.id, 90).catch(() => ({ history: [] })),
      fetchStrengthProgression(user.id).catch(() => localStrengthProg),
    ]).then(([holds, sLogs, routineRes, sProg]) => {
      setExtraStats({
        holds: Array.isArray(holds) ? holds : [],
        strengthLogs: Array.isArray(sLogs) ? sLogs : [],
        routineHistory: Array.isArray(routineRes?.history) ? routineRes.history : [],
        expressLogs: getExpressWorkoutLogs(user.id),
        strengthProgression: sProg || localStrengthProg,
      });
    });
  }, [user?.id]);

  useEffect(() => {
    setNudgeDismissed(false);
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

  const unifiedActivity = useMemo(
    () =>
      computeUnifiedActivityStats({
        workoutLogs,
        strengthLogs: extraStats.strengthLogs,
        expressLogs: extraStats.expressLogs,
        completedDays,
        progression,
        frozenDates: freezeState?.frozenDates,
      }),
    [workoutLogs, extraStats.strengthLogs, extraStats.expressLogs, completedDays, progression, freezeState?.frozenDates]
  );

  const trainedToday = unifiedActivity.trainedToday;

  const strengthUnlockedDay = Number(extraStats.strengthProgression?.unlocked_day) || 1;
  const strengthTodayPlan = useMemo(
    () => getStrengthDayPlan(strengthUnlockedDay),
    [strengthUnlockedDay]
  );
  const strengthCompletedInLevel = useMemo(() => {
    const completed = Array.isArray(extraStats.strengthProgression?.completed_days)
      ? extraStats.strengthProgression.completed_days
      : [];
    const levelStart = ((strengthTodayPlan?.level || 1) - 1) * 28 + 1;
    const levelEnd = levelStart + 27;
    return completed.filter((d) => Number(d) >= levelStart && Number(d) <= levelEnd).length;
  }, [extraStats.strengthProgression?.completed_days, strengthTodayPlan?.level]);

  const filteredFocusRoutines = useMemo(() => {
    if (focusFilter === 'all') return BODY_FOCUS_ROUTINES;
    return BODY_FOCUS_ROUTINES.filter((r) => r.category === focusFilter);
  }, [focusFilter]);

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

  const handleOpenFocusRoutine = (routine) => {
    triggerSetHaptic();
    if (routine.action === 'handstand') {
      navigate(`/day/${unlockedDay}`);
      return;
    }
    if (routine.action === 'express') {
      setExpressOpen(true);
      return;
    }
    navigate(routine.focusCycle ? `/strength?focusCycle=${routine.focusCycle}` : '/strength');
  };

  const handleCompleteRestDay = async (dayNumber) => {
    try {
      unlockAudio();
      setIsRestCompleting(true);
      const prevXpSnapshot = xpState.totalXp;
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
        setsCompleted: 1,
        totalSets: 1,
        durationMinutes: Number(currentDayInfo?.estimatedMinutes) || 10,
        exerciseCount: Math.max(1, currentDayInfo?.blocks?.length || 3),
        musclesTrained: ['Mobility', 'Wrists', 'Recovery'],
        prevXp: prevXpSnapshot,
      });
    } catch (err) {
      console.error('Failed to complete rest day:', err);
    } finally {
      setIsRestCompleting(false);
    }
  };

  const handleCompleteExpress = async () => {
    if (!user?.id) return;
    const res = await recordExpressWorkout(user.id, progression);
    loadExtraStats();
    await refreshProgression();
    syncLeaderboardIfOptedIn(user.id, appProfile, {
      progression: res.progression,
      expressLogs: res.logs,
    }).catch(() => {});
    setExpressOpen(false);
    showToast({
      type: 'success',
      title: '10-Min Express Complete! (+50 XP)',
      message: `Streak protected (${res?.progression?.current_streak || 1}d). Your Day ${unlockedDay} plan stays ready!`,
    });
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
  const activeStreak = unifiedActivity.currentStreak;
  const showEveningNudge =
    new Date().getHours() >= 18 &&
    activeStreak >= 1 &&
    !trainedToday &&
    !nudgeDismissed;

  return (
    <div className="space-y-5 pb-6">
      {/* Clean Play Store / iOS Segmented Switch: Today | Roadmap */}
      <div
        role="tablist"
        aria-label="Handstand sections"
        className="p-1 rounded-full bg-[var(--app-subtle,#EEF2F7)] grid grid-cols-2 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'today'}
          onClick={() => setSubTab('today')}
          className={`min-h-[38px] rounded-full text-xs font-bold transition-all ${
            subTab === 'today'
              ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
              : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
          }`}
        >
          {t('handstand.subToday')}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'roadmap'}
          onClick={() => {
            setSubTab('roadmap');
            setFreestandingOpen(false);
          }}
          className={`min-h-[38px] rounded-full text-xs font-bold transition-all ${
            subTab === 'roadmap'
              ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
              : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
          }`}
        >
          {t('v8.roadmapLink')}
        </button>
      </div>

      {subTab === 'roadmap' ? (
        <div key="roadmap" className="animate-tab-enter">
          <Suspense fallback={<PageLoadingSkeleton />}>
            <RoadmapScreen />
          </Suspense>
        </div>
      ) : freestandingOpen ? (
        /* Freestanding Hold Quick Timer View */
        <div key="hold" className="space-y-3 animate-tab-enter">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFreestandingOpen(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-xs font-bold text-[var(--app-text,#111827)]"
            >
              <ArrowLeft size={14} />
              <span>{t('handstand.backToToday')}</span>
            </button>
            <span className="text-xs font-bold text-[#0D5BFF] inline-flex items-center gap-1">
              <Timer size={13} />
              <span>{t('workout.freestandingHold')}</span>
            </span>
          </div>
          <FreestandingHoldView />
        </div>
      ) : (
        <div key="today" className="space-y-5 animate-tab-enter">
          {/* 1. Weekly Goal White Card */}
          <HomeGreetingHeader
            appProfile={appProfile}
            workoutLogs={workoutLogs}
            strengthLogs={extraStats.strengthLogs}
            expressLogs={extraStats.expressLogs}
            progression={progression}
            xpState={xpState}
            freezeState={freezeState}
            onOpenFreeze={() => setFreezeOpen(true)}
          />

          {/* Smart Evening Streak-Saver Nudge (>= 18:00, streak >= 1, not trained today) */}
          {showEveningNudge && (
            <div className="rounded-2xl p-3.5 bg-[#FFFBEB] border border-[#FDE68A] flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
                  <Moon size={16} strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#111827] leading-tight truncate">
                    {t('v7.nudgeTitle', { streak: activeStreak })}
                  </p>
                  <p className="text-[11px] text-[#6B7280] leading-snug truncate mt-0.5">
                    {t('v7.nudgeSub')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerSetHaptic();
                    setExpressOpen(true);
                  }}
                  className="h-8 px-3 rounded-full bg-[#0D5BFF] text-white font-bold text-[11px] inline-flex items-center gap-1"
                >
                  <Zap size={11} fill="currentColor" />
                  <span>{t('v7.nudgeCta')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNudgeDismissed(true)}
                  aria-label="Dismiss reminder"
                  className="w-7 h-7 rounded-full bg-white border border-[#E8EDF5] text-[#6B7280] flex items-center justify-center"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          )}

          {/* 2. Swipeable Challenge Hero Carousel (Handstand + Strength) */}
          <TodayCard
            dayInfo={currentDayInfo}
            completedCount={completedDays.length}
            strengthTodayPlan={strengthTodayPlan}
            strengthCompletedInLevel={strengthCompletedInLevel}
            onCompleteRestDay={handleCompleteRestDay}
            onOpenRoadmap={() => setSubTab('roadmap')}
            isRestCompleting={isRestCompleting}
          />

          {/* Compact Collapsible Muscle Focus Card (Today's Handstand Target Zones) */}
          <MuscleFocusCard
            focusType={currentDayInfo?.type === 'rest' ? 'recovery' : 'handstand'}
            collapsible={true}
            defaultExpanded={false}
          />

          {/* 3. Body Focus Quick Hub */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-lg font-extrabold tracking-tight text-[var(--app-text,#111827)]">
                {t('v8.bodyFocusTitle')}
              </h2>
              <button
                type="button"
                onClick={handleToggleSplitMode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] transition-colors"
              >
                {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM ? (
                  <Sun size={12} className="text-[#0D5BFF]" />
                ) : (
                  <Layers size={12} className="text-[#D97706]" />
                )}
                <span>
                  {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                    ? t('split.amPmShort')
                    : t('split.combinedShort')}
                </span>
              </button>
            </div>

            {/* Horizontal Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-0.5">
              {FOCUS_FILTERS.map((pill) => {
                const active = focusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      triggerSetHaptic();
                      setFocusFilter(pill.id);
                    }}
                    className={`shrink-0 h-9 px-4 rounded-full text-xs border transition-colors ${
                      active
                        ? 'bg-[#EEF4FF] border-[#0D5BFF] text-[#0D5BFF] font-bold'
                        : 'bg-[var(--app-subtle,#F1F4F9)] border-transparent text-[var(--app-text-secondary,#4B5563)] font-semibold hover:text-[var(--app-text,#111827)]'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {/* Clean Body Focus Routine List */}
            <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] divide-y divide-[var(--app-border,#EDF0F5)] overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              {filteredFocusRoutines.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenFocusRoutine(item)}
                  className="w-full p-3.5 flex items-center gap-3.5 text-left hover:bg-[var(--app-subtle,#F8FAFC)] transition-colors"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-[76px] h-[76px] rounded-2xl object-cover shrink-0 bg-[#F1F4F9]"
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-[15px] font-bold text-[var(--app-text,#111827)] leading-snug truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                      {item.meta}
                    </p>
                    <div className="flex items-center gap-0.5 pt-0.5" aria-label={`Difficulty ${item.difficulty} of 3`}>
                      {[1, 2, 3].map((lvl) => (
                        <Zap
                          key={lvl}
                          size={13}
                          strokeWidth={2}
                          className={
                            lvl <= item.difficulty
                              ? 'text-[#0D5BFF] fill-[#0D5BFF]'
                              : 'text-[#DDE3EC] fill-[#DDE3EC]'
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
                </button>
              ))}
            </div>
          </section>

          {/* Compact Freestanding Hold Stopwatch Shortcut */}
          <button
            type="button"
            onClick={() => {
              triggerSetHaptic();
              setFreestandingOpen(true);
            }}
            className="w-full rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--app-subtle,#F8FAFC)] transition-colors shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
                <Timer size={18} strokeWidth={2.1} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                  {t('workout.freestandingHold')}
                </p>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                  {t('workout.launchStopwatch')}
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-[var(--app-text-muted,#9CA3AF)] shrink-0" />
          </button>

          {/* Optional Placement Link (Day 1 zero-state only) */}
          {showOptionalPlacementLink && (
            <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-xs">
              <span className="text-[var(--app-text-secondary,#6B7280)] flex items-center gap-1.5 truncate">
                <Compass size={14} className="text-[#0D5BFF] shrink-0" />
                <span className="truncate">{t('workout.placementPrompt')}</span>
              </span>
              <Link
                to="/placement"
                className="text-[#0D5BFF] font-bold shrink-0"
              >
                {t('workout.placementLink')}
              </Link>
            </div>
          )}

          {/* Editorial 26-Week Progression Path Grouped by Phase */}
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between px-0.5">
              <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)]">
                {t('workout.progressionPath')}
              </h3>
              <span className="text-xs font-bold text-[#0D5BFF] tabular-nums">
                Day {unlockedDay} / 182
              </span>
            </div>

            <div className="space-y-5">
              {phases.map((phaseDef) => {
                const startWeek = Math.floor((phaseDef.startDay - 1) / 7) + 1;
                const endWeek = Math.ceil(phaseDef.endDay / 7);
                const phaseWeeks = weeksData.filter(
                  ({ weekNum }) => weekNum >= startWeek && weekNum <= endWeek
                );
                const completedWeeksCount = phaseWeeks.filter(
                  ({ days }) =>
                    days.length > 0 &&
                    days.every(
                      (d) =>
                        getDayStatus(d.day, progression, new Date(), { phaseTestResults }) ===
                        'completed'
                    )
                ).length;
                const isPhaseDone =
                  phaseWeeks.length > 0 && completedWeeksCount === phaseWeeks.length;
                const isPhaseCurrent =
                  unlockedDay >= phaseDef.startDay && unlockedDay <= phaseDef.endDay;

                return (
                  <div key={phaseDef.phase} className="space-y-2">
                    {/* Editorial Phase Header Divider */}
                    <div className="flex items-center justify-between gap-2 px-1 py-1">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-1 h-8 rounded-full shrink-0 ${
                            isPhaseDone
                              ? 'bg-[#10B981]'
                              : isPhaseCurrent
                                ? 'bg-[#0D5BFF]'
                                : 'bg-[#CBD5E1] dark:bg-[#334155]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0D5BFF] leading-none">
                            {t('v84.phaseLabel', { phase: phaseDef.phase })} • {phaseDef.name}
                          </p>
                          <p className="text-xs font-bold text-[var(--app-text-secondary,#6B7280)] mt-1 tabular-nums leading-none">
                            Weeks {startWeek}–{endWeek}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                          isPhaseDone
                            ? 'bg-emerald-50 text-emerald-700'
                            : isPhaseCurrent
                              ? 'bg-[#EEF4FF] text-[#0D5BFF]'
                              : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)]'
                        }`}
                      >
                        {completedWeeksCount}/{phaseWeeks.length} {t('v84.weeksShort')}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {phaseWeeks.map(({ weekNum, days }) => (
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
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Celebratory Clean White Unlock Modal when completing Rest Day */}
      <HandstandUnlockModal
        open={Boolean(unlockModal)}
        completedDay={unlockModal?.completedDay}
        unlockedNextDay={unlockModal?.unlockedNextDay}
        streak={unlockModal?.streak}
        isReplay={Boolean(unlockModal?.isReplay)}
        setsCompleted={unlockModal?.setsCompleted || 0}
        totalSets={unlockModal?.totalSets || 0}
        durationMinutes={unlockModal?.durationMinutes || 10}
        exerciseCount={unlockModal?.exerciseCount || 3}
        musclesTrained={unlockModal?.musclesTrained || []}
        prevXp={unlockModal?.prevXp || 0}
        onGoToNextDay={() => {
          const next = unlockModal?.unlockedNextDay;
          setUnlockModal(null);
          if (next) navigate(`/day/${next}`);
        }}
        onClose={() => setUnlockModal(null)}
      />

      {/* 10-Min Express Mode Modal (Evening Nudge + Core Focus Card) */}
      {expressOpen && (
        <Suspense fallback={null}>
          <ExpressWorkoutModal
            open={true}
            onClose={() => setExpressOpen(false)}
            onCompleteExpress={handleCompleteExpress}
          />
        </Suspense>
      )}

      {/* Weekly Streak Freeze Confirmation Modal */}
      {freezeOpen && (
        <Suspense fallback={null}>
          <StreakFreezeModal
            open={true}
            onClose={() => setFreezeOpen(false)}
            freezeState={freezeState}
            streak={unifiedActivity.currentStreak}
            trainedToday={trainedToday}
            activating={activatingFreeze}
            onConfirmActivate={handleActivateFreeze}
          />
        </Suspense>
      )}
    </div>
  );
}
