import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { CalendarCheck2, ChevronRight, Dumbbell, HeartPulse, Scale, Sparkles } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { toLocalDateString } from '../progression/progression';
import { canAccessStrength } from './strengthAuth';
import { getDayTheme } from './dayThemes';
import { getLocalWorkoutLogs as getLocalHandstandLogs } from '../../lib/localStore';
import { computeMuscleRecovery } from '../recovery/muscleRecoveryEngine';
import {
  addBodyWeightLog,
  computeRoutineStreak,
  createEmptyRoutineLog,
  defaultRoutinePreferences,
  deleteBodyWeightLog,
  fetchBodyWeightLogs,
  fetchDailyRoutineHistory,
  fetchRoutinePreferences,
  fetchStrengthCycleState,
  fetchStrengthWorkoutLogs,
  saveRoutinePreferences,
  saveTodayRoutineLog,
  syncPendingStrengthData,
  toggleRoutineItem,
  updateStrengthCycleState,
} from './strengthRepo';
import { StrengthWorkoutTab } from './StrengthWorkoutTab';
import { DailyRoutineTab } from './DailyRoutineTab';
import { BulkProgressTab } from './BulkProgressTab';
import { StrengthSkeleton } from '../../components/common/SkeletonCard';

const SUB_TABS = [
  { id: 'strength', labelKey: 'strength.tabStrength', icon: Dumbbell },
  { id: 'routine', labelKey: 'strength.tabRoutine', icon: CalendarCheck2 },
  { id: 'bulk', labelKey: 'strength.tabBulk', icon: Scale },
];

export function StrengthScreen() {
  const { user, session } = useAuth();
  const { appProfile } = useUserAppProfile();
  const { t } = useLanguage();
  const location = useLocation();
  const isAllowed = canAccessStrength(user, session);
  const userId = user?.id || session?.user?.id || '';

  const [activeTab, setActiveTab] = useState('strength');
  const [viewedCycleDay, setViewedCycleDay] = useState(1);
  const [cycleState, setCycleState] = useState(null);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [todayRoutineLog, setTodayRoutineLog] = useState(() =>
    createEmptyRoutineLog(userId)
  );
  const [routinePrefs, setRoutinePrefs] = useState(() => defaultRoutinePreferences());
  const [routineStreak, setRoutineStreak] = useState(0);
  const [weightLogs, setWeightLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Immediately reset in-memory state when switching accounts on the same device
  useEffect(() => {
    setCycleState(null);
    setWorkoutLogs([]);
    setTodayRoutineLog(createEmptyRoutineLog(userId));
    setRoutinePrefs(defaultRoutinePreferences());
    setRoutineStreak(0);
    setWeightLogs([]);
    setViewedCycleDay(1);
    setLoading(Boolean(userId && isAllowed));
  }, [userId, isAllowed]);

  const loadAll = useCallback(async () => {
    if (!userId || !isAllowed) {
      setLoading(false);
      return;
    }
    try {
      await syncPendingStrengthData(userId);
      const [cycle, wLogs, routineRes, prefs, weights] = await Promise.all([
        fetchStrengthCycleState(userId),
        fetchStrengthWorkoutLogs(userId),
        fetchDailyRoutineHistory(userId),
        fetchRoutinePreferences(userId, user || session?.user),
        fetchBodyWeightLogs(userId),
      ]);

      setCycleState(cycle);
      setViewedCycleDay(cycle?.current_day || 1);
      setWorkoutLogs(wLogs);
      setTodayRoutineLog(routineRes.todayLog);
      setRoutinePrefs(prefs);
      setRoutineStreak(computeRoutineStreak(routineRes.history));
      setWeightLogs(weights);
    } finally {
      setLoading(false);
    }
  }, [userId, isAllowed, user, session?.user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Automatically sync offline changes when browser reconnects & refresh on full reset
  useEffect(() => {
    if (!userId || !isAllowed || typeof window === 'undefined') return undefined;
    const handleOnline = () => {
      syncPendingStrengthData(userId).then(() => loadAll());
    };
    const handleReset = () => {
      loadAll();
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('strength-data-reset', handleReset);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('strength-data-reset', handleReset);
    };
  }, [userId, isAllowed, loadAll]);

  // Reset daily routine checklist cleanly when a new local calendar date begins
  useEffect(() => {
    if (!userId || !isAllowed || typeof window === 'undefined') return undefined;
    const id = window.setInterval(() => {
      const currentDate = toLocalDateString();
      if (todayRoutineLog?.log_date && todayRoutineLog.log_date !== currentDate) {
        loadAll();
      }
    }, 60000);
    return () => window.clearInterval(id);
  }, [userId, isAllowed, todayRoutineLog?.log_date, loadAll]);

  const recoverySummary = useMemo(() => {
    const hsLogs = userId ? getLocalHandstandLogs(userId) : [];
    return computeMuscleRecovery({
      handstandLogs: hsLogs,
      strengthLogs: workoutLogs,
    });
  }, [userId, workoutLogs]);

  // Redirect unauthenticated visitors to /login
  if (!isAllowed) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const activeTheme = getDayTheme(viewedCycleDay || cycleState?.current_day || 1);

  const handleWorkoutCompleted = async (result) => {
    setCycleState(result.cycleState);
    const updatedLogs = [result.log, ...workoutLogs];
    setWorkoutLogs(updatedLogs);
    if (result.routineLog) {
      setTodayRoutineLog(result.routineLog);
    }
    const routineRes = await fetchDailyRoutineHistory(userId);
    setRoutineStreak(computeRoutineStreak(routineRes.history));
    syncLeaderboardIfOptedIn(userId, appProfile, {
      strengthLogs: updatedLogs,
      routineHistory: routineRes.history,
    }).catch(() => {});
  };

  const handleSwitchCycleDay = async (dayNumber) => {
    if (!userId) return;
    const updated = await updateStrengthCycleState(userId, { current_day: dayNumber });
    setCycleState(updated);
  };

  const handleToggleRoutine = async (itemId) => {
    if (!userId) return;
    const updated = await toggleRoutineItem(userId, itemId, undefined, routinePrefs);
    setTodayRoutineLog(updated);
    const routineRes = await fetchDailyRoutineHistory(userId);
    setRoutineStreak(computeRoutineStreak(routineRes.history));
  };

  const handleSaveRoutinePrefs = async (nextPrefs) => {
    if (!userId) return;
    const savedPrefs = await saveRoutinePreferences(userId, nextPrefs);
    setRoutinePrefs(savedPrefs);
    // Recalculate today's completion percent against the newly customized routine
    const updatedLog = await saveTodayRoutineLog(
      userId,
      todayRoutineLog?.completed_items || {},
      new Date(),
      savedPrefs
    );
    setTodayRoutineLog(updatedLog);
    const routineRes = await fetchDailyRoutineHistory(userId);
    setRoutineStreak(computeRoutineStreak(routineRes.history));
  };

  const handleAddWeight = async (payload) => {
    if (!userId) return;
    const { logs } = await addBodyWeightLog(userId, payload);
    setWeightLogs(logs);
  };

  const handleDeleteWeight = async (logId) => {
    if (!userId) return;
    const updated = await deleteBodyWeightLog(userId, logId);
    setWeightLogs(updated);
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div>
          <div
            className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest"
            style={{ color: activeTheme.primaryHex }}
          >
            <Sparkles size={11} />
            <span>{t('strength.eyebrow')}</span>
          </div>
          <h1 className="text-lg font-black tracking-tight text-zinc-50 leading-tight">
            {t('strength.title')}
          </h1>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full border text-[10px] font-mono font-black ${activeTheme.badgeClass}`}
        >
          Day {cycleState?.current_day || 1}/4
        </span>
      </div>

      {/* Smooth Obsidian Segmented Top Switcher */}
      <div
        role="tablist"
        aria-label="Strength module sections"
        className="p-1 rounded-2xl bg-[#070B14]/95 border border-white/12 grid grid-cols-3 gap-1 shadow-[0_10px_28px_rgba(0,0,0,0.5)]"
      >
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] rounded-xl px-2 py-1.5 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-[#F97316]/25 via-[#F59E0B]/20 to-[#06B6D4]/25 border border-[#F59E0B]/65 text-zinc-50 shadow-[0_0_18px_rgba(245,158,11,0.24)]'
                  : 'border border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Icon
                size={13}
                style={isActive ? { color: activeTheme.primaryHex } : undefined}
                className={isActive ? '' : 'text-zinc-500'}
              />
              <span className="truncate">{t(tab.labelKey)}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-view Body */}
      {loading ? (
        <StrengthSkeleton />
      ) : activeTab === 'strength' ? (
        <div className="space-y-4">
          {/* Compact Muscle Recovery Quick-View Strip */}
          <Link
            to="/health"
            className="strength-card rounded-2xl px-3.5 py-2.5 border border-cyan-500/25 flex items-center justify-between gap-2.5 hover:border-cyan-400/60 transition-all group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                <HeartPulse size={15} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                  <span>{t('strength.bodyRecovery')}</span>
                  <span className="font-mono text-emerald-300 tabular-nums">
                    {recoverySummary.overallReadinessPct}%
                  </span>
                </p>
                <p className="text-[10px] font-mono text-zinc-400 truncate">
                  {recoverySummary.fatiguedCount > 0
                    ? `${recoverySummary.fatiguedCount} fatigued • ${recoverySummary.recoveringCount} recovering • Tap for map`
                    : recoverySummary.recoveringCount > 0
                      ? `${recoverySummary.recoveringCount} recovering • ${recoverySummary.freshCount} fresh • Tap for map`
                      : 'All 9 muscle groups fresh • View recovery map'}
                </p>
              </div>
            </div>
            <ChevronRight
              size={15}
              className="text-cyan-400 shrink-0 group-hover:translate-x-0.5 transition-transform"
            />
          </Link>

          <StrengthWorkoutTab
            userId={userId}
            cycleState={cycleState}
            workoutLogs={workoutLogs}
            onWorkoutCompleted={handleWorkoutCompleted}
            onSwitchCycleDay={handleSwitchCycleDay}
            onSelectedDayChange={setViewedCycleDay}
          />
        </div>
      ) : activeTab === 'routine' ? (
        <DailyRoutineTab
          todayLog={todayRoutineLog}
          streak={routineStreak}
          routinePrefs={routinePrefs}
          onToggleItem={handleToggleRoutine}
          onSaveRoutinePrefs={handleSaveRoutinePrefs}
          onJumpToStrength={() => setActiveTab('strength')}
        />
      ) : (
        <BulkProgressTab
          userId={userId}
          weightLogs={weightLogs}
          workoutLogs={workoutLogs}
          totalSessions={cycleState?.total_completed_sessions || workoutLogs.length}
          onAddWeight={handleAddWeight}
          onDeleteWeight={handleDeleteWeight}
        />
      )}
    </div>
  );
}


export default StrengthScreen;
