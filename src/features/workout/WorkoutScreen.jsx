import { Suspense, lazy, useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, Compass, Dumbbell, Timer, Zap, ChevronRight, Video } from 'lucide-react';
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
import { getFreestandingHolds } from '../health/trackingRepo';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import {
  activateStreakFreezeForToday,
  getExpressWorkoutLogs,
  getStreakFreezeState,
  recordExpressWorkout,
} from '../gamification/streakFreeze';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { WorkoutSkeleton } from '../../components/common/SkeletonCard';
import { useToast } from '../../components/common/ToastContext';
import { HomeGreetingHeader } from './HomeGreetingHeader';
import { TodayCard } from './TodayCard';
import { WeekAccordion } from './WeekAccordion';
import { FreestandingHoldView } from './FreestandingHoldView';
import { HandstandUnlockModal } from './HandstandUnlockModal';
import { playCompletionTone, unlockAudio, getSoundEnabled } from './audioCues';
import { triggerCelebrateHaptic } from '../../lib/haptics';

const LeaderboardModal = lazy(() => import('../../components/leaderboard/LeaderboardModal'));
const ExpressWorkoutModal = lazy(() => import('../../components/workout/ExpressWorkoutModal'));
const StreakFreezeModal = lazy(() => import('../../components/gamification/StreakFreezeModal'));
const FormCheckCameraModal = lazy(() => import('../../components/camera/FormCheckCameraModal'));

export function WorkoutScreen() {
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

  const [activeMode, setActiveMode] = useState('plan'); // 'plan' | 'freestanding'
  const [openWeek, setOpenWeek] = useState(1);
  const [isRestCompleting, setIsRestCompleting] = useState(false);
  const [unlockModal, setUnlockModal] = useState(null);

  // V3 modals & live telemetry
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [expressOpen, setExpressOpen] = useState(false);
  const [formCamOpen, setFormCamOpen] = useState(false);
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [activatingFreeze, setActivatingFreeze] = useState(false);
  const [extraStats, setExtraStats] = useState({
    holds: [],
    strengthLogs: [],
    routineHistory: [],
    expressLogs: [],
  });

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
    return () => {
      window.removeEventListener('handstand-progression-updated', handleSync);
      window.removeEventListener('strength-data-reset', handleSync);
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

  // Auto-expand ONLY the user's current active week by default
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

  const handleCompleteExpress = async () => {
    if (!user?.id) return;
    const res = await recordExpressWorkout(user.id, progression);
    loadExtraStats();
    await refreshProgression();
    syncLeaderboardIfOptedIn(user.id, appProfile, {
      progression: res.progression,
      expressLogs: res.logs,
    }).catch(() => {});

    showToast({
      type: 'success',
      title: '10-Min Express Complete! (+50 XP)',
      message: `Streak protected (${res?.progression?.current_streak || 1}d). Your Day ${unlockedDay} plan stays ready whenever you are!`,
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

  return (
    <div className="space-y-4 pb-6">
      {/* Personal Greeting Header + Rank Pill + Leaderboard + Streak Freeze + Weekly Strip */}
      <HomeGreetingHeader
        appProfile={appProfile}
        streak={progression?.current_streak || 0}
        workoutLogs={workoutLogs}
        strengthLogs={extraStats.strengthLogs}
        expressLogs={extraStats.expressLogs}
        xpState={xpState}
        freezeState={freezeState}
        onOpenLeaderboard={() => setLeaderboardOpen(true)}
        onOpenFreeze={() => setFreezeOpen(true)}
      />

      {/* Clean Top Pill Switcher */}
      <div
        role="tablist"
        aria-label="Workout Tools"
        className="p-1 rounded-2xl bg-[#070B14]/95 border border-white/12 grid grid-cols-2 gap-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'plan'}
          onClick={() => setActiveMode('plan')}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeMode === 'plan'
              ? 'bg-gradient-to-r from-[#22C55E] to-[#39FF14] text-zinc-950 shadow-[0_0_16px_rgba(57,255,20,0.28)]'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Dumbbell size={14} />
          <span>{t('workout.trainingPlan')}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'freestanding'}
          onClick={() => setActiveMode('freestanding')}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeMode === 'freestanding'
              ? 'bg-gradient-to-r from-[#06B6D4] to-[#38BDF8] text-zinc-950 shadow-[0_0_16px_rgba(6,182,212,0.3)]'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Timer size={14} />
          <span>{t('workout.freestandingHold')}</span>
        </button>
      </div>

      {activeMode === 'freestanding' ? (
        <FreestandingHoldView />
      ) : (
        <>
          {/* Hero Active Card at the Top (Phase, Week, Day X / 182, Focus, Start CTA) */}
          <TodayCard
            dayInfo={currentDayInfo}
            progression={progression}
            completedCount={completedDays.length}
            onCompleteRestDay={handleCompleteRestDay}
            onOpenFreestanding={() => setActiveMode('freestanding')}
            isRestCompleting={isRestCompleting}
          />

          {/* Compact 10-Min Express + Form-Check Camera Quick Launchers */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setExpressOpen(true)}
              className="w-full rounded-2xl p-3.5 bg-gradient-to-r from-cyan-500/14 via-[#0B1422] to-emerald-500/14 border border-cyan-400/40 hover:border-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.14)] flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#39FF14] text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(6,182,212,0.38)]">
                  <Zap size={19} strokeWidth={2.4} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-zinc-50 truncate">
                      {t('workout.expressMode')}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/18 border border-emerald-400/40 text-emerald-300 text-[9px] font-mono font-bold shrink-0">
                      +50 XP
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300/90 truncate mt-0.5">
                    {t('workout.expressSub')}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={16}
                className="text-cyan-300 shrink-0 group-hover:translate-x-0.5 transition-transform"
              />
            </button>

            <button
              type="button"
              onClick={() => setFormCamOpen(true)}
              className="w-full rounded-2xl px-3.5 py-2.5 bg-[#090F1B] border border-white/12 hover:border-cyan-400/50 flex items-center justify-between gap-3 text-left transition-all active:scale-[0.99] group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                  <Video size={15} strokeWidth={2.1} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-zinc-100 truncate">
                    {t('v4.formCam')}
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {t('v4.formCamSub')}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={15}
                className="text-zinc-400 group-hover:text-cyan-300 shrink-0 transition-colors"
              />
            </button>
          </div>

          {/* Compact Optional Placement Link tucked discreetly below active card */}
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

      {/* 10-Min Busy Day Express Circuit Modal (lazy-loaded on tap) */}
      {expressOpen && (
        <Suspense fallback={null}>
          <ExpressWorkoutModal
            open={true}
            onClose={() => setExpressOpen(false)}
            onCompleteExpress={handleCompleteExpress}
          />
        </Suspense>
      )}

      {/* Opt-In Community Leaderboard Modal (lazy-loaded on tap) */}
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

      {/* Form-Check Alignment Camera Modal (lazy-loaded on tap) */}
      {formCamOpen && (
        <Suspense fallback={null}>
          <FormCheckCameraModal
            open={true}
            onClose={() => setFormCamOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
