import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ChevronRight, Heart, Lock, Play, Sparkles, Wind } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getWorkoutCheckins, getFreestandingHolds } from './trackingRepo';
import { fetchDailyRoutineHistory, fetchStrengthWorkoutLogs } from '../strength/strengthRepo';
import { getExpressWorkoutLogs } from '../gamification/streakFreeze';
import { MuscleRecoveryMap } from '../../components/recovery/MuscleRecoveryMap';
import { HealthMetricsCard } from './HealthMetricsCard';
import { ConsistencyHeatmapCard } from './ConsistencyHeatmapCard';
import { FreestandingProgressChart } from '../workout/FreestandingProgressChart';
import { CheckinHistoryCard } from './CheckinHistoryCard';

const ProgressVaultModal = lazy(() => import('../../components/health/ProgressVaultModal'));
const FitnessWrappedModal = lazy(() => import('../../components/analytics/FitnessWrappedModal'));
const BreathingVisualizerModal = lazy(() => import('../../components/wellness/BreathingVisualizerModal'));

export function HealthScreen() {
  const { user, profile, updateProfile, recordBodyMetric } = useAuth();
  const { appProfile } = useUserAppProfile();
  const { t } = useLanguage();
  const { progression, completedDays, phaseTestResults, workoutLogs } = useProgression();
  const [checkins, setCheckins] = useState([]);
  const [holds, setHolds] = useState([]);
  const [strengthLogs, setStrengthLogs] = useState([]);
  const [routineHistory, setRoutineHistory] = useState([]);
  const [expressLogs, setExpressLogs] = useState([]);

  const [vaultOpen, setVaultOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [breatheOpen, setBreatheOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchHealthData = () => {
      if (!user?.id) {
        setCheckins([]);
        setHolds([]);
        setStrengthLogs([]);
        setRoutineHistory([]);
        setExpressLogs([]);
        return;
      }
      Promise.all([
        getWorkoutCheckins(user.id).catch(() => []),
        getFreestandingHolds(user.id).catch(() => []),
        fetchStrengthWorkoutLogs(user.id, 100).catch(() => []),
        fetchDailyRoutineHistory(user.id, 90).catch(() => ({ history: [] })),
      ]).then(([cRows, hRows, sRows, routineRes]) => {
        if (!active) return;
        setCheckins(Array.isArray(cRows) ? cRows : []);
        setHolds(Array.isArray(hRows) ? hRows : []);
        setStrengthLogs(Array.isArray(sRows) ? sRows : []);
        setRoutineHistory(Array.isArray(routineRes?.history) ? routineRes.history : []);
        setExpressLogs(getExpressWorkoutLogs(user.id));
      });
    };

    fetchHealthData();
    if (typeof window !== 'undefined') {
      window.addEventListener('handstand-progression-updated', fetchHealthData);
      window.addEventListener('strength-data-reset', fetchHealthData);
    }

    return () => {
      active = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('handstand-progression-updated', fetchHealthData);
        window.removeEventListener('strength-data-reset', fetchHealthData);
      }
    };
  }, [user?.id]);

  const handleSaveMetrics = async ({ height_cm, weight_kg, age, gender }) => {
    await updateProfile({ height_cm, weight_kg, age, gender });
    await recordBodyMetric({ weight_kg });
  };

  return (
    <div className="space-y-4">
      <div className="pro-card rounded-2xl p-4">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <Activity size={16} />
          <span>Body, Consistency &amp; Recovery</span>
        </div>
        <h2 className="text-lg font-bold text-zinc-100 mt-1">Calisthenics Health Telemetry</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          Interactive BMI/BMR metrics, muscle recovery map, 6-month training heatmap, private vault, and wrist logs.
        </p>
      </div>

      {/* Zero-state fresh start prompt */}
      {completedDays.length === 0 && holds.length === 0 && checkins.length === 0 && (
        <div className="pro-card rounded-2xl p-4 border-emerald-400/35 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-zinc-100">Ready to start from Day 1?</p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Complete your first Handstand session to light up your consistency heatmap and wrist logs.
            </p>
          </div>
          <Link
            to="/day/1"
            className="shrink-0 min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#39FF14] text-zinc-950 font-black text-xs flex items-center gap-1"
          >
            <Play size={12} fill="currentColor" />
            <span>Start Day 1</span>
          </Link>
        </div>
      )}

      {/* V4 Quick Launch Row: Fitness Wrapped + Breathe & Recover */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setWrappedOpen(true)}
          className="pro-card rounded-2xl p-3.5 border border-amber-400/40 bg-gradient-to-br from-amber-500/15 via-[#0B1220] to-fuchsia-500/15 text-left space-y-2 hover:border-amber-300 transition-all active:scale-[0.98]"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-zinc-950 flex items-center justify-center shadow-[0_0_14px_rgba(250,204,21,0.35)]">
            <Sparkles size={17} strokeWidth={2.3} />
          </div>
          <div>
            <p className="text-xs font-black text-zinc-50 leading-tight">
              {t('v4.wrappedTitle')}
            </p>
            <p className="text-[10px] text-zinc-400 mt-0.5 line-clamp-2">
              {t('v4.wrappedSub')}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setBreatheOpen(true)}
          className="pro-card rounded-2xl p-3.5 border border-cyan-400/40 bg-gradient-to-br from-cyan-500/15 via-[#0B1220] to-violet-500/15 text-left space-y-2 hover:border-cyan-300 transition-all active:scale-[0.98]"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-zinc-950 flex items-center justify-center shadow-[0_0_14px_rgba(6,182,212,0.35)]">
            <Wind size={17} strokeWidth={2.3} />
          </div>
          <div>
            <p className="text-xs font-black text-zinc-50 leading-tight">
              {t('v4.breatheBtn')}
            </p>
            <p className="text-[10px] text-zinc-400 mt-0.5 line-clamp-2">
              Box 4-4-4-4 &amp; Relax 4-7-8
            </p>
          </div>
        </button>
      </div>

      {/* Private Before & After Progress Vault Card */}
      <button
        type="button"
        onClick={() => setVaultOpen(true)}
        className="w-full text-left pro-card rounded-2xl p-4 border border-emerald-400/40 bg-gradient-to-r from-emerald-500/14 via-[#0B1420] to-cyan-500/12 flex items-center justify-between gap-3 hover:border-emerald-300 transition-all group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.38)]">
            <Lock size={19} strokeWidth={2.3} />
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-300 truncate">
              {t('v4.vaultBadge')}
            </p>
            <h3 className="text-sm font-extrabold text-zinc-50 truncate">
              {t('v4.vaultTitle')}
            </h3>
            <p className="text-[11px] text-zinc-400 truncate">{t('v4.vaultSub')}</p>
          </div>
        </div>
        <ChevronRight
          size={18}
          className="text-emerald-300 shrink-0 group-hover:translate-x-0.5 transition-transform"
        />
      </button>

      <HealthMetricsCard profile={profile} onSaveMetrics={handleSaveMetrics} />

      <MuscleRecoveryMap
        handstandLogs={workoutLogs}
        strengthLogs={strengthLogs}
      />

      <ConsistencyHeatmapCard
        progression={progression}
        phaseTestResults={phaseTestResults}
        workoutLogs={workoutLogs}
        checkins={checkins}
      />

      <FreestandingProgressChart holds={holds} />

      <CheckinHistoryCard checkins={checkins} />

      <div className="pro-card rounded-xl p-3 flex items-center gap-3">
        <Heart size={16} className="text-rose-400 shrink-0" />
        <span className="text-xs text-zinc-400">
          Body metrics and wrist logs help tailor safe calisthenics progression and tendon recovery.
        </span>
      </div>

      {/* V4 Modals (lazy-loaded on tap) */}
      {vaultOpen && (
        <Suspense fallback={null}>
          <ProgressVaultModal
            open={true}
            onClose={() => setVaultOpen(false)}
            userId={user?.id}
          />
        </Suspense>
      )}

      {wrappedOpen && (
        <Suspense fallback={null}>
          <FitnessWrappedModal
            open={true}
            onClose={() => setWrappedOpen(false)}
            appProfile={appProfile}
            progression={progression}
            completedDays={completedDays}
            workoutLogs={workoutLogs}
            strengthLogs={strengthLogs}
            routineHistory={routineHistory}
            holds={holds}
            expressLogs={expressLogs}
          />
        </Suspense>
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


export default HealthScreen;
