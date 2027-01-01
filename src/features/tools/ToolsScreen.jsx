import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Lock,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trophy,
  Video,
  Wind,
  Zap,
} from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getFreestandingHolds } from '../health/trackingRepo';
import {
  fetchDailyRoutineHistory,
  fetchStrengthWorkoutLogs,
  getLocalWorkoutLogs,
} from '../strength/strengthRepo';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import {
  getExpressWorkoutLogs,
  recordExpressWorkout,
} from '../gamification/streakFreeze';
import { syncLeaderboardIfOptedIn } from '../leaderboard/leaderboardRepo';
import { useToast } from '../../components/common/ToastContext';
import { triggerSetHaptic } from '../../lib/haptics';

const FormCheckCameraModal = lazy(() =>
  import('../../components/camera/FormCheckCameraModal')
);
const ExpressWorkoutModal = lazy(() =>
  import('../../components/workout/ExpressWorkoutModal')
);
const ProgressVaultModal = lazy(() =>
  import('../../components/health/ProgressVaultModal')
);
const LeaderboardModal = lazy(() =>
  import('../../components/leaderboard/LeaderboardModal')
);
const FitnessWrappedModal = lazy(() =>
  import('../../components/analytics/FitnessWrappedModal')
);
const BreathingVisualizerModal = lazy(() =>
  import('../../components/wellness/BreathingVisualizerModal')
);
const HoldStopwatchModal = lazy(() =>
  import('../../components/tools/HoldStopwatchModal')
);
const CustomWorkoutBuilderModal = lazy(() =>
  import('../../components/tools/CustomWorkoutBuilderModal')
);

const TOOL_CARDS = [
  {
    id: 'hold-timer',
    titleKey: 'v81.holdTimerTitle',
    descKey: 'v81.holdTimerCardDesc',
    badge: 'Audio + PB',
    icon: Timer,
    iconBg: 'bg-[#EEF4FF] text-[#0D5BFF]',
  },
  {
    id: 'camera',
    titleKey: 'tools.camera.title',
    descKey: 'tools.camera.desc',
    badge: 'Grid + Slow-Mo',
    icon: Video,
    iconBg: 'bg-[#EEF4FF] text-[#0D5BFF]',
  },
  {
    id: 'express',
    titleKey: 'tools.express.title',
    descKey: 'tools.express.desc',
    badge: '+50 XP',
    icon: Zap,
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  {
    id: 'vault',
    titleKey: 'tools.vault.title',
    descKey: 'tools.vault.desc',
    badge: 'On-Device',
    icon: Lock,
    iconBg: 'bg-teal-50 text-teal-600',
  },
  {
    id: 'leaderboard',
    titleKey: 'tools.leaderboard.title',
    descKey: 'tools.leaderboard.desc',
    badge: 'Opt-In',
    icon: Trophy,
    iconBg: 'bg-amber-50 text-amber-600',
  },
  {
    id: 'wrapped',
    titleKey: 'tools.wrapped.title',
    descKey: 'tools.wrapped.desc',
    badge: '4 Slides',
    icon: Sparkles,
    iconBg: 'bg-indigo-50 text-indigo-600',
  },
  {
    id: 'breathing',
    titleKey: 'tools.breathing.title',
    descKey: 'tools.breathing.desc',
    badge: '4-4-4-4',
    icon: Wind,
    iconBg: 'bg-sky-50 text-sky-600',
  },
  {
    id: 'custom-builder',
    titleKey: 'v84.builderTitle',
    descKey: 'v84.builderCardDesc',
    badge: '51 Moves',
    icon: SlidersHorizontal,
    iconBg: 'bg-[#EEF4FF] text-[#0D5BFF]',
  },
];

export function ToolsScreen() {
  const { user } = useAuth();
  const { appProfile, updateAppProfile } = useUserAppProfile();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const {
    progression,
    unlockedDay,
    completedDays,
    workoutLogs,
    refreshProgression,
  } = useProgression();

  const [activeTool, setActiveTool] = useState(null);
  const [telemetry, setTelemetry] = useState({
    holds: [],
    strengthLogs: [],
    routineHistory: [],
    expressLogs: [],
  });

  const loadTelemetry = useCallback(() => {
    if (!user?.id) {
      setTelemetry({ holds: [], strengthLogs: [], routineHistory: [], expressLogs: [] });
      return;
    }
    const localExpress = getExpressWorkoutLogs(user.id);
    const localStrength = getLocalWorkoutLogs(user.id);
    setTelemetry((prev) => ({
      ...prev,
      strengthLogs: prev.strengthLogs.length ? prev.strengthLogs : localStrength,
      expressLogs: localExpress,
    }));

    Promise.all([
      getFreestandingHolds(user.id).catch(() => []),
      fetchStrengthWorkoutLogs(user.id, 120).catch(() => localStrength),
      fetchDailyRoutineHistory(user.id, 90).catch(() => ({ history: [] })),
    ]).then(([holds, sLogs, routineRes]) => {
      setTelemetry({
        holds: Array.isArray(holds) ? holds : [],
        strengthLogs: Array.isArray(sLogs) ? sLogs : [],
        routineHistory: Array.isArray(routineRes?.history) ? routineRes.history : [],
        expressLogs: getExpressWorkoutLogs(user.id),
      });
    });
  }, [user?.id]);

  useEffect(() => {
    loadTelemetry();
    if (typeof window === 'undefined') return undefined;
    const handleSync = () => loadTelemetry();
    window.addEventListener('handstand-progression-updated', handleSync);
    window.addEventListener('strength-data-reset', handleSync);
    window.addEventListener('strength-progression-updated', handleSync);
    return () => {
      window.removeEventListener('handstand-progression-updated', handleSync);
      window.removeEventListener('strength-data-reset', handleSync);
      window.removeEventListener('strength-progression-updated', handleSync);
    };
  }, [loadTelemetry]);

  const xpState = useMemo(
    () =>
      computeAthleteXpAndRank({
        completedDaysCount: completedDays.length,
        strengthLogs: telemetry.strengthLogs,
        routineHistory: telemetry.routineHistory,
        holds: telemetry.holds,
        expressLogs: telemetry.expressLogs,
      }),
    [completedDays.length, telemetry]
  );

  const handleOpenTool = (toolId) => {
    triggerSetHaptic();
    setActiveTool(toolId);
  };

  const handleCompleteExpress = async () => {
    if (!user?.id) return;
    const res = await recordExpressWorkout(user.id, progression);
    loadTelemetry();
    await refreshProgression();
    syncLeaderboardIfOptedIn(user.id, appProfile, {
      progression: res.progression,
      expressLogs: res.logs,
    }).catch(() => {});

    showToast({
      type: 'success',
      title: '10-Min Express Complete! (+50 XP)',
      message: `Streak protected (${res?.progression?.current_streak || 1}d). Your Day ${unlockedDay} plan stays ready!`,
    });
  };

  return (
    <div className="space-y-4 pb-8 animate-tab-enter">
      {/* Clean Play Store Tools Hub Header */}
      <div className="px-0.5 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0D5BFF]">
            {t('tools.eyebrow')}
          </p>
          <span className="px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-xs font-bold tabular-nums">
            {xpState.totalXp.toLocaleString()} XP
          </span>
        </div>
        <h1 className="text-xl font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
          {t('tools.title')}
        </h1>
        <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-snug">
          {t('tools.subtitle')}
        </p>
      </div>

      {/* Consistent 2-Column Clean White Play Store Card Grid */}
      <div className="grid grid-cols-2 gap-3">
        {TOOL_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleOpenTool(card.id)}
              className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] hover:border-[#0D5BFF]/35 hover:shadow-[0_8px_24px_rgba(13,91,255,0.08)] p-4 text-left flex flex-col justify-between gap-3.5 min-h-[156px] transition-all duration-200 active:scale-[0.98] outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30 group"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                >
                  <Icon size={21} strokeWidth={2} />
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] text-[10px] font-semibold shrink-0">
                  {card.badge}
                </span>
              </div>

              <div className="flex items-end justify-between gap-1.5">
                <div className="space-y-1 min-w-0">
                  <h2 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
                    {t(card.titleKey)}
                  </h2>
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-snug line-clamp-2">
                    {t(card.descKey)}
                  </p>
                </div>
                <ChevronRight
                  size={16}
                  className="text-[var(--app-text-muted,#9CA3AF)] group-hover:text-[#0D5BFF] shrink-0 mb-0.5 transition-colors"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Lazy-Loaded Portaled Modals (z-[9999]) */}
      {activeTool === 'hold-timer' && (
        <Suspense fallback={null}>
          <HoldStopwatchModal
            open={true}
            onClose={() => setActiveTool(null)}
            userId={user?.id}
            onHoldSaved={loadTelemetry}
          />
        </Suspense>
      )}

      {activeTool === 'camera' && (
        <Suspense fallback={null}>
          <FormCheckCameraModal
            open={true}
            onClose={() => setActiveTool(null)}
          />
        </Suspense>
      )}

      {activeTool === 'express' && (
        <Suspense fallback={null}>
          <ExpressWorkoutModal
            open={true}
            onClose={() => setActiveTool(null)}
            onCompleteExpress={handleCompleteExpress}
          />
        </Suspense>
      )}

      {activeTool === 'vault' && (
        <Suspense fallback={null}>
          <ProgressVaultModal
            open={true}
            onClose={() => setActiveTool(null)}
            userId={user?.id}
          />
        </Suspense>
      )}

      {activeTool === 'leaderboard' && (
        <Suspense fallback={null}>
          <LeaderboardModal
            open={true}
            onClose={() => setActiveTool(null)}
            userId={user?.id}
            appProfile={appProfile}
            updateAppProfile={updateAppProfile}
            xpState={xpState}
            currentStreak={progression?.current_streak || 0}
          />
        </Suspense>
      )}

      {activeTool === 'wrapped' && (
        <Suspense fallback={null}>
          <FitnessWrappedModal
            open={true}
            onClose={() => setActiveTool(null)}
            appProfile={appProfile}
            progression={progression}
            completedDays={completedDays}
            workoutLogs={workoutLogs}
            strengthLogs={telemetry.strengthLogs}
            routineHistory={telemetry.routineHistory}
            holds={telemetry.holds}
            expressLogs={telemetry.expressLogs}
          />
        </Suspense>
      )}

      {activeTool === 'breathing' && (
        <Suspense fallback={null}>
          <BreathingVisualizerModal
            open={true}
            initialMode="box"
            onClose={() => setActiveTool(null)}
          />
        </Suspense>
      )}

      {activeTool === 'custom-builder' && (
        <Suspense fallback={null}>
          <CustomWorkoutBuilderModal
            open={true}
            onClose={() => setActiveTool(null)}
            userId={user?.id}
            gearConfig={appProfile?.strength_gear}
          />
        </Suspense>
      )}
    </div>
  );
}

export default ToolsScreen;
