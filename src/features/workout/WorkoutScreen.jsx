import { Suspense, lazy, useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Compass,
  Dumbbell,
  Flame,
  GitBranch,
  Layers,
  Moon,
  ShieldAlert,
  Sun,
  Target,
  Timer,
  X,
  Zap,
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
import {
  DAYS_PER_STRENGTH_LEVEL,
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
import { playCompletionTone, unlockAudio, getSoundEnabled } from './audioCues';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const RoadmapScreen = lazy(() => import('../roadmap/RoadmapScreen'));
const StreakFreezeModal = lazy(() => import('../../components/gamification/StreakFreezeModal'));
const ExpressWorkoutModal = lazy(() => import('../../components/workout/ExpressWorkoutModal'));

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
      strengthProgression: prev.strengthProgression?.user_id === user.id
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

  const todayStr = toLocalDateString();
  const { handstandDoneToday, strengthDoneToday, trainedToday } = useMemo(() => {
    const hsToday = (workoutLogs || []).some(
      (l) => (l?.completed_on || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    const strToday = (extraStats.strengthLogs || []).some(
      (l) => (l?.workout_date || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    const expToday = (extraStats.expressLogs || []).some(
      (l) => (l?.completed_on || (l?.completed_at ? toLocalDateString(l.completed_at) : null)) === todayStr
    );
    return {
      handstandDoneToday: hsToday || expToday,
      strengthDoneToday: strToday,
      trainedToday: hsToday || strToday || expToday,
    };
  }, [workoutLogs, extraStats.strengthLogs, extraStats.expressLogs, todayStr]);

  const strengthUnlockedDay = Number(extraStats.strengthProgression?.unlocked_day) || 1;
  const strengthTodayPlan = useMemo(
    () => getStrengthDayPlan(strengthUnlockedDay),
    [strengthUnlockedDay]
  );
  const strengthLevelPct = Math.round(
    (strengthTodayPlan.dayInLevel / DAYS_PER_STRENGTH_LEVEL) * 100
  );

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
  const activeStreak = progression?.current_streak || 0;
  const showEveningNudge =
    new Date().getHours() >= 18 &&
    activeStreak >= 1 &&
    !trainedToday &&
    !nudgeDismissed;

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
          className={`btn-spring min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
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
          className={`btn-spring min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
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
        <div key="roadmap" className="animate-tab-enter">
          <Suspense fallback={<PageLoadingSkeleton />}>
            <RoadmapScreen />
          </Suspense>
        </div>
      ) : (
        <div key="today" className="space-y-4 animate-tab-enter">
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

          {/* V6: Compact "Today's Mission" AM/PM Home Hub Card */}
          <section className="pro-card rounded-2xl p-3.5 border border-white/12 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Target size={13} className="text-cyan-400 shrink-0" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-200 truncate">
                  {t('v6.todaysMission')}
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleSplitMode}
                className="btn-spring inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/12 hover:border-cyan-400/50 text-[10px] font-mono font-bold text-cyan-300 shrink-0"
                title={
                  splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                    ? t('split.amPmDesc')
                    : t('split.combinedDesc')
                }
              >
                {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM ? (
                  <Sun size={11} className="text-cyan-300" />
                ) : (
                  <Layers size={11} className="text-amber-300" />
                )}
                <span>
                  {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                    ? t('split.amPmShort')
                    : t('split.combinedShort')}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {/* Row 1: AM / Part 1 — Handstand Target */}
              <Link
                to={
                  currentDayInfo?.type === 'rest' || currentDayInfo?.type === 'test'
                    ? `/day/${unlockedDay}`
                    : `/day/${unlockedDay}?guided=1`
                }
                className={`btn-spring rounded-xl px-3 py-2.5 border flex items-center justify-between gap-2.5 transition-colors ${
                  handstandDoneToday
                    ? 'bg-emerald-500/[0.08] border-emerald-400/35'
                    : 'bg-white/[0.03] border-white/10 hover:border-emerald-400/45'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      handstandDoneToday
                        ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                        : 'bg-emerald-500/12 border border-emerald-400/30 text-[#39FF14]'
                    }`}
                  >
                    <Flame size={15} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                        {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                          ? t('v6.amTag')
                          : t('v6.part1Tag')}
                      </span>
                      <span className="text-xs font-black text-zinc-100 truncate">
                        Handstand • Day {unlockedDay}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                      Phase {currentDayInfo?.phase || 1} — {currentDayInfo?.title || 'Skill Focus'}
                    </p>
                  </div>
                </div>

                {handstandDoneToday ? (
                  <span className="animate-check-pop inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                    <CheckCircle2 size={12} />
                    <span>{t('v6.missionDone')}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-[#39FF14]/15 border border-[#39FF14]/45 text-[#39FF14] text-[10px] font-mono font-bold shrink-0">
                    <span>{t('v6.missionStart')}</span>
                    <ChevronRight size={12} />
                  </span>
                )}
              </Link>

              {/* Row 2: PM / Part 2 — Strength Target + Level Progress */}
              <Link
                to="/strength"
                className={`btn-spring rounded-xl px-3 py-2.5 border flex items-center justify-between gap-2.5 transition-colors ${
                  strengthDoneToday
                    ? 'bg-emerald-500/[0.08] border-emerald-400/35'
                    : 'bg-white/[0.03] border-white/10 hover:border-amber-400/45'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      strengthDoneToday
                        ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                        : 'bg-amber-500/12 border border-amber-400/30 text-amber-300'
                    }`}
                  >
                    <Dumbbell size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 shrink-0">
                        {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                          ? t('v6.pmTag')
                          : t('v6.part2Tag')}
                      </span>
                      <span className="text-xs font-black text-zinc-100 truncate">
                        L{strengthTodayPlan.level} • Day {strengthTodayPlan.programDay} ({strengthTodayPlan.name})
                      </span>
                    </div>
                    <div className="mt-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
                        <span className="truncate">
                          {t('v6.missionLevelProgress', {
                            day: strengthTodayPlan.dayInLevel,
                            level: strengthTodayPlan.level,
                          })}
                        </span>
                        <span className="text-amber-300/90 font-bold tabular-nums shrink-0">
                          {strengthLevelPct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-800/90 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-300"
                          style={{ width: `${Math.max(4, strengthLevelPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {strengthDoneToday ? (
                  <span className="animate-check-pop inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                    <CheckCircle2 size={12} />
                    <span>{t('v6.missionDone')}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-300 text-[10px] font-mono font-bold shrink-0">
                    <span>{t('v6.missionStart')}</span>
                    <ChevronRight size={12} />
                  </span>
                )}
              </Link>
            </div>
          </section>

          {/* V7: Smart Evening Streak-Saver Nudge (>= 18:00, streak >= 1, not trained today) */}
          {showEveningNudge && (
            <div className="rounded-2xl p-3.5 bg-gradient-to-r from-amber-500/18 via-[#181209] to-orange-500/14 border border-amber-400/45 shadow-[0_8px_24px_rgba(245,158,11,0.14)] flex items-center justify-between gap-2.5 animate-tab-enter">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
                  <Moon size={16} strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-amber-100 leading-tight truncate">
                    {t('v7.nudgeTitle', { streak: activeStreak })}
                  </p>
                  <p className="text-[11px] text-amber-200/80 leading-snug truncate mt-0.5">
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
                  className="min-h-[34px] px-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-zinc-950 font-black text-[11px] inline-flex items-center gap-1 shadow-[0_0_14px_rgba(245,158,11,0.3)] hover:brightness-105 btn-spring"
                >
                  <Zap size={12} fill="currentColor" />
                  <span>{t('v7.nudgeCta')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNudgeDismissed(true)}
                  aria-label="Dismiss evening streak reminder"
                  className="w-7 h-7 rounded-lg bg-black/40 border border-white/10 text-zinc-400 hover:text-zinc-100 flex items-center justify-center"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          )}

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
        </div>
      )}

      {/* Celebratory Unlock Modal when completing Rest Day */}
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

      {/* 10-Min Express Mode Modal launched from Evening Streak-Saver Nudge */}
      {expressOpen && (
        <Suspense fallback={null}>
          <ExpressWorkoutModal
            open={true}
            onClose={() => setExpressOpen(false)}
            onCompleteExpress={handleCompleteExpress}
          />
        </Suspense>
      )}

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
