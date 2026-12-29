import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  Lock,
  Sparkles,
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

const TOOL_CARDS = [
  {
    id: 'camera',
    titleKey: 'tools.camera.title',
    descKey: 'tools.camera.desc',
    badge: 'Grid + Slow-Mo',
    icon: Video,
    iconBg: 'from-cyan-400 to-sky-500 text-zinc-950 shadow-[0_0_18px_rgba(6,182,212,0.4)]',
    cardTone: 'border-cyan-400/35 from-cyan-500/14 via-[#0A1120] to-sky-500/10 hover:border-cyan-300',
    badgeTone: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200',
  },
  {
    id: 'express',
    titleKey: 'tools.express.title',
    descKey: 'tools.express.desc',
    badge: '+50 XP',
    icon: Zap,
    iconBg: 'from-[#22C55E] to-[#39FF14] text-zinc-950 shadow-[0_0_18px_rgba(57,255,20,0.38)]',
    cardTone: 'border-emerald-400/35 from-emerald-500/14 via-[#0A131C] to-cyan-500/10 hover:border-emerald-300',
    badgeTone: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200',
  },
  {
    id: 'vault',
    titleKey: 'tools.vault.title',
    descKey: 'tools.vault.desc',
    badge: '100% Local',
    icon: Lock,
    iconBg: 'from-teal-400 to-emerald-400 text-zinc-950 shadow-[0_0_18px_rgba(20,184,166,0.38)]',
    cardTone: 'border-teal-400/35 from-teal-500/14 via-[#09141C] to-emerald-500/10 hover:border-teal-300',
    badgeTone: 'bg-teal-500/15 border-teal-400/40 text-teal-200',
  },
  {
    id: 'leaderboard',
    titleKey: 'tools.leaderboard.title',
    descKey: 'tools.leaderboard.desc',
    badge: 'Opt-In',
    icon: Trophy,
    iconBg: 'from-yellow-300 via-amber-400 to-orange-500 text-zinc-950 shadow-[0_0_18px_rgba(245,158,11,0.4)]',
    cardTone: 'border-amber-400/35 from-amber-500/14 via-[#13111B] to-orange-500/10 hover:border-amber-300',
    badgeTone: 'bg-amber-500/15 border-amber-400/40 text-amber-200',
  },
  {
    id: 'wrapped',
    titleKey: 'tools.wrapped.title',
    descKey: 'tools.wrapped.desc',
    badge: '4 Slides',
    icon: Sparkles,
    iconBg: 'from-fuchsia-400 via-violet-500 to-cyan-400 text-zinc-950 shadow-[0_0_18px_rgba(217,70,239,0.4)]',
    cardTone: 'border-fuchsia-400/35 from-fuchsia-500/14 via-[#111022] to-violet-500/10 hover:border-fuchsia-300',
    badgeTone: 'bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-200',
  },
  {
    id: 'breathing',
    titleKey: 'tools.breathing.title',
    descKey: 'tools.breathing.desc',
    badge: '4-4-4-4 / 4-7-8',
    icon: Wind,
    iconBg: 'from-violet-400 to-cyan-400 text-zinc-950 shadow-[0_0_18px_rgba(139,92,246,0.4)]',
    cardTone: 'border-violet-400/35 from-violet-500/14 via-[#0D1122] to-cyan-500/10 hover:border-violet-300',
    badgeTone: 'bg-violet-500/15 border-violet-400/40 text-violet-200',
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
    <div className="space-y-4 pb-6 animate-tab-enter">
      {/* Pro Tools Hub Header */}
      <div className="px-0.5 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-400">
            <LayoutGrid size={12} />
            <span>{t('tools.eyebrow')}</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/12 text-[10px] font-mono text-zinc-300 tabular-nums">
            {xpState.totalXp.toLocaleString()} XP
          </span>
        </div>
        <h1 className="text-lg font-black tracking-tight text-zinc-50 leading-tight">
          {t('tools.title')}
        </h1>
        <p className="text-xs text-zinc-400 leading-snug">
          {t('tools.subtitle')}
        </p>
      </div>

      {/* Spacious 2-Column Neon Glass Card Grid */}
      <div className="grid grid-cols-2 gap-3">
        {TOOL_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleOpenTool(card.id)}
              className={`btn-spring pro-card rounded-2xl p-4 border bg-gradient-to-br text-left flex flex-col justify-between gap-3.5 min-h-[154px] transition-all duration-200 group ${card.cardTone}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${card.iconBg}`}
                >
                  <Icon size={21} strokeWidth={2.2} />
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded-md border text-[9px] font-mono font-bold shrink-0 ${card.badgeTone}`}
                >
                  {card.badge}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="text-sm font-black text-zinc-50 leading-tight">
                  {t(card.titleKey)}
                </h2>
                <p className="text-[11px] text-zinc-400 leading-snug line-clamp-2">
                  {t(card.descKey)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Lazy-Loaded Portaled Modals (z-[9999]) */}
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
    </div>
  );
}

export default ToolsScreen;
