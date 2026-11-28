import { useEffect, useState } from 'react';
import { Activity, Heart } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { getWorkoutCheckins, getFreestandingHolds } from './trackingRepo';
import { HealthMetricsCard } from './HealthMetricsCard';
import { ConsistencyHeatmapCard } from './ConsistencyHeatmapCard';
import { FreestandingProgressChart } from '../workout/FreestandingProgressChart';
import { CheckinHistoryCard } from './CheckinHistoryCard';

export function HealthScreen() {
  const { user, profile, updateProfile, recordBodyMetric } = useAuth();
  const { progression, phaseTestResults, workoutLogs } = useProgression();
  const [checkins, setCheckins] = useState([]);
  const [holds, setHolds] = useState([]);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setCheckins([]);
      setHolds([]);
      return undefined;
    }

    Promise.all([
      getWorkoutCheckins(user.id).catch(() => []),
      getFreestandingHolds(user.id).catch(() => []),
    ]).then(([cRows, hRows]) => {
      if (!active) return;
      setCheckins(Array.isArray(cRows) ? cRows : []);
      setHolds(Array.isArray(hRows) ? hRows : []);
    });

    return () => {
      active = false;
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

      <HealthMetricsCard profile={profile} onSaveMetrics={handleSaveMetrics} />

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
