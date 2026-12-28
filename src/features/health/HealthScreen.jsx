import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Heart, Play } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { getWorkoutCheckins, getFreestandingHolds } from './trackingRepo';
import { fetchStrengthWorkoutLogs } from '../strength/strengthRepo';
import { MuscleRecoveryMap } from '../../components/recovery/MuscleRecoveryMap';
import { HealthMetricsCard } from './HealthMetricsCard';
import { ConsistencyHeatmapCard } from './ConsistencyHeatmapCard';
import { FreestandingProgressChart } from '../workout/FreestandingProgressChart';
import { CheckinHistoryCard } from './CheckinHistoryCard';

export function HealthScreen() {
  const { user, profile, updateProfile, recordBodyMetric } = useAuth();
  const { progression, completedDays, phaseTestResults, workoutLogs } = useProgression();
  const [checkins, setCheckins] = useState([]);
  const [holds, setHolds] = useState([]);
  const [strengthLogs, setStrengthLogs] = useState([]);

  useEffect(() => {
    let active = true;
    const fetchHealthData = () => {
      if (!user?.id) {
        setCheckins([]);
        setHolds([]);
        setStrengthLogs([]);
        return;
      }
      Promise.all([
        getWorkoutCheckins(user.id).catch(() => []),
        getFreestandingHolds(user.id).catch(() => []),
        fetchStrengthWorkoutLogs(user.id, 30).catch(() => []),
      ]).then(([cRows, hRows, sRows]) => {
        if (!active) return;
        setCheckins(Array.isArray(cRows) ? cRows : []);
        setHolds(Array.isArray(hRows) ? hRows : []);
        setStrengthLogs(Array.isArray(sRows) ? sRows : []);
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
          Interactive BMI/BMR metrics, 6-month training heatmap, freestanding hold PB chart, and wrist logs.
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
    </div>
  );
}
