import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck2,
  ChevronRight,
  HeartPulse,
  Scale,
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
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0D5BFF]">
            {t('daily.eyebrow')}
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
            {t('daily.title')}
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-xs font-bold tabular-nums shrink-0">
          {todayRoutineLog?.completion_percent || 0}% Today
        </span>
      </div>

      {/* Play Store 3-Tab Segmented Switcher: Routine | Body & Bulk | Recovery */}
      <div
        role="tablist"
        aria-label="Daily hub sections"
        className="p-1 rounded-full bg-[var(--app-subtle,#EEF2F7)] grid grid-cols-3 gap-1"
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
              className={`min-h-[40px] rounded-full px-2.5 py-1.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30 ${
                isActive
                  ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                  : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
              }`}
            >
              <Icon size={14} strokeWidth={2.1} />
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

          {/* Clean White Launch Card for Guided Breathing & Cooldown Visualizer */}
          <button
            type="button"
            onClick={() => setBreatheOpen(true)}
            className="w-full text-left rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 flex items-center justify-between gap-3 hover:border-[#0D5BFF]/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
                <Wind size={20} strokeWidth={2.1} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#0D5BFF]">
                  CNS &amp; Heart-Rate Cooldown
                </p>
                <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)] truncate">
                  {t('v4.breatheTitle')}
                </h3>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                  Box 4-4-4-4 &amp; Post-Workout Relax 4-7-8
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0D5BFF] text-white text-xs font-bold shrink-0">
              <span>Start</span>
              <ChevronRight size={14} />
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
