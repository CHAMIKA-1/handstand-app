import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  CalendarCheck2,
  HeartPulse,
  Scale,
  Sparkles,
  Wind,
} from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useLanguage } from '../i18n/LanguageContext';
import { toLocalDateString } from '../progression/progression';
import { getWorkoutCheckins, getFreestandingHolds } from '../health/trackingRepo';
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
} from '../strength/strengthRepo';
import { DailyRoutineTab } from '../strength/DailyRoutineTab';
import { BulkProgressTab } from '../strength/BulkProgressTab';
import { HealthMetricsCard } from '../health/HealthMetricsCard';
import { ConsistencyHeatmapCard } from '../health/ConsistencyHeatmapCard';
import { FreestandingProgressChart } from '../workout/FreestandingProgressChart';
import { CheckinHistoryCard } from '../health/CheckinHistoryCard';
import { MuscleRecoveryMap } from '../../components/recovery/MuscleRecoveryMap';
import { PageLoadingSkeleton } from '../../components/common/SkeletonCard';

const BreathingVisualizerModal = lazy(() =>
  import('../../components/wellness/BreathingVisualizerModal')
);

const SUB_TABS = [
  { id: 'routine', labelKey: 'daily.subRoutine', icon: CalendarCheck2 },
  { id: 'bulk', labelKey: 'daily.subBodyBulk', icon: Scale },
  { id: 'recovery', labelKey: 'daily.subRecovery', icon: HeartPulse },
];

export function DailyScreen({ initialSubTab = 'routine' }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile, session, updateProfile, recordBodyMetric } = useAuth();
  const { t } = useLanguage();
  const { progression, phaseTestResults, workoutLogs } = useProgression();
  const userId = user?.id || session?.user?.id || '';

  const queryTab = searchParams.get('tab');
  const resolvedInitial =
    queryTab === 'routine' || queryTab === 'bulk' || queryTab === 'recovery'
      ? queryTab
      : initialSubTab;

  const [activeTab, setActiveTab] = useState(resolvedInitial);
  const [todayRoutineLog, setTodayRoutineLog] = useState(() =>
    createEmptyRoutineLog(userId)
  );
  const [routinePrefs, setRoutinePrefs] = useState(() => defaultRoutinePreferences());
  const [routineStreak, setRoutineStreak] = useState(0);
  const [weightLogs, setWeightLogs] = useState([]);
  const [strengthLogs, setStrengthLogs] = useState([]);
  const [totalStrengthSessions, setTotalStrengthSessions] = useState(0);
  const [checkins, setCheckins] = useState([]);
  const [holds, setHolds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [breatheOpen, setBreatheOpen] = useState(false);

  useEffect(() => {
    if (queryTab === 'routine' || queryTab === 'bulk' || queryTab === 'recovery') {
      setActiveTab(queryTab);
    }
  }, [queryTab]);

  // Clear state cleanly on user switch
  useEffect(() => {
    setTodayRoutineLog(createEmptyRoutineLog(userId));
    setRoutinePrefs(defaultRoutinePreferences());
    setRoutineStreak(0);
    setWeightLogs([]);
    setStrengthLogs([]);
    setTotalStrengthSessions(0);
    setCheckins([]);
    setHolds([]);
    setLoading(Boolean(userId));
  }, [userId]);

  const loadAll = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      await syncPendingStrengthData(userId).catch(() => {});
      const [routineRes, prefs, weights, sLogs, cycle, cRows, hRows] = await Promise.all([
        fetchDailyRoutineHistory(userId, 90).catch(() => ({
          todayLog: createEmptyRoutineLog(userId),
          history: [],
        })),
        fetchRoutinePreferences(userId, user || session?.user).catch(() =>
          defaultRoutinePreferences()
        ),
        fetchBodyWeightLogs(userId).catch(() => []),
        fetchStrengthWorkoutLogs(userId, 120).catch(() => []),
        fetchStrengthCycleState(userId).catch(() => null),
        getWorkoutCheckins(userId).catch(() => []),
        getFreestandingHolds(userId).catch(() => []),
      ]);

      setTodayRoutineLog(routineRes.todayLog || createEmptyRoutineLog(userId));
      setRoutinePrefs(prefs);
      setRoutineStreak(computeRoutineStreak(routineRes.history));
      setWeightLogs(Array.isArray(weights) ? weights : []);
      setStrengthLogs(Array.isArray(sLogs) ? sLogs : []);
      setTotalStrengthSessions(
        Math.max(
          Number(cycle?.total_completed_sessions) || 0,
          Array.isArray(sLogs) ? sLogs.length : 0
        )
      );
      setCheckins(Array.isArray(cRows) ? cRows : []);
      setHolds(Array.isArray(hRows) ? hRows : []);
    } finally {
      setLoading(false);
    }
  }, [userId, user, session?.user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!userId || typeof window === 'undefined') return undefined;
    const handleSync = () => loadAll();
    window.addEventListener('handstand-progression-updated', handleSync);
    window.addEventListener('strength-data-reset', handleSync);
    window.addEventListener('strength-progression-updated', handleSync);
    window.addEventListener('online', handleSync);
    return () => {
      window.removeEventListener('handstand-progression-updated', handleSync);
      window.removeEventListener('strength-data-reset', handleSync);
      window.removeEventListener('strength-progression-updated', handleSync);
      window.removeEventListener('online', handleSync);
    };
  }, [userId, loadAll]);

  // Reset checklist cleanly on midnight calendar date change
  useEffect(() => {
    if (!userId || typeof window === 'undefined') return undefined;
    const id = window.setInterval(() => {
      const currentDate = toLocalDateString();
      if (todayRoutineLog?.log_date && todayRoutineLog.log_date !== currentDate) {
        loadAll();
      }
    }, 60000);
    return () => window.clearInterval(id);
  }, [userId, todayRoutineLog?.log_date, loadAll]);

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

  const handleSaveMetrics = async ({ height_cm, weight_kg, age, gender }) => {
    await updateProfile({ height_cm, weight_kg, age, gender });
    await recordBodyMetric({ weight_kg });
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Clean Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-400">
            <Activity size={11} />
            <span>{t('daily.eyebrow')}</span>
          </div>
          <h1 className="text-lg font-black tracking-tight text-zinc-50 leading-tight truncate">
            {t('daily.title')}
          </h1>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-cyan-500/12 border border-cyan-400/35 text-cyan-200 text-[10px] font-mono font-bold shrink-0">
          {todayRoutineLog?.completion_percent || 0}% Today
        </span>
      </div>

      {/* 3-Tab Segmented Sub-Navigation: Routine | Body & Bulk | Recovery */}
      <div
        role="tablist"
        aria-label="Daily hub sections"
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
              className={`btn-spring min-h-[42px] rounded-xl px-2 py-1.5 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all duration-200 ${
                isActive
                  ? 'bg-gradient-to-r from-[#06B6D4]/25 via-[#22C55E]/20 to-[#39FF14]/20 border border-cyan-400/60 text-zinc-50 shadow-[0_0_16px_rgba(6,182,212,0.22)]'
                  : 'border border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Icon
                size={13}
                className={isActive ? 'text-cyan-300' : 'text-zinc-500'}
              />
              <span className="truncate">{t(tab.labelKey)}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <PageLoadingSkeleton />
      ) : activeTab === 'routine' ? (
        <div key="routine" className="animate-tab-enter">
          <DailyRoutineTab
            todayLog={todayRoutineLog}
            streak={routineStreak}
            routinePrefs={routinePrefs}
            onToggleItem={handleToggleRoutine}
            onSaveRoutinePrefs={handleSaveRoutinePrefs}
            onJumpToStrength={() => navigate('/strength')}
          />
        </div>
      ) : activeTab === 'bulk' ? (
        <div key="bulk" className="space-y-4 animate-tab-enter">
          <BulkProgressTab
            userId={userId}
            weightLogs={weightLogs}
            workoutLogs={strengthLogs}
            totalSessions={totalStrengthSessions}
            onAddWeight={handleAddWeight}
            onDeleteWeight={handleDeleteWeight}
            showVaultShortcut={false}
          />

          <HealthMetricsCard profile={profile} onSaveMetrics={handleSaveMetrics} />

          <ConsistencyHeatmapCard
            progression={progression}
            phaseTestResults={phaseTestResults}
            workoutLogs={workoutLogs}
            checkins={checkins}
          />

          <FreestandingProgressChart holds={holds} />
        </div>
      ) : (
        <div key="recovery" className="space-y-4 animate-tab-enter">
          <MuscleRecoveryMap
            handstandLogs={workoutLogs}
            strengthLogs={strengthLogs}
          />

          {/* Direct Launch Card for Guided Breathing & Cooldown Visualizer */}
          <button
            type="button"
            onClick={() => setBreatheOpen(true)}
            className="w-full text-left pro-card rounded-2xl p-4 border border-cyan-400/40 bg-gradient-to-r from-cyan-500/14 via-[#0B1220] to-violet-500/14 flex items-center justify-between gap-3 hover:border-cyan-300 transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(6,182,212,0.38)]">
                <Wind size={20} strokeWidth={2.3} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
                  <Sparkles size={10} />
                  <span>CNS &amp; Heart-Rate Cooldown</span>
                </p>
                <h3 className="text-sm font-black text-zinc-50 truncate">
                  {t('v4.breatheTitle')}
                </h3>
                <p className="text-[11px] text-zinc-400 truncate">
                  Box 4-4-4-4 &amp; Post-Workout Relax 4-7-8
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-cyan-500/18 border border-cyan-400/45 text-cyan-200 text-[11px] font-bold shrink-0">
              Launch
            </span>
          </button>

          <CheckinHistoryCard checkins={checkins} />
        </div>
      )}

      {breatheOpen && (
        <Suspense fallback={null}>
          <BreathingVisualizerModal
            open={true}
            initialMode="box"
            onClose={() => setBreatheOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

export default DailyScreen;
