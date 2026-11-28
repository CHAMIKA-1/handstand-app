import { useEffect, useState, useMemo } from 'react';
import { Milestone, Trophy } from 'lucide-react';
import phases from '../../data/phases.json';
import workoutPlan from '../../data/workoutPlan.json';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { isPhasePassed, isPhaseUnlocked, getDayStatus } from '../progression/progression';
import { getWorkoutCheckins } from '../health/trackingRepo';
import { AppSplash } from '../navigation/AppSplash';
import { RoadmapPhaseCard } from './RoadmapPhaseCard';

export function RoadmapScreen() {
  const { user } = useAuth();
  const { progression, phaseTestResults, loading } = useProgression();
  const [checkins, setCheckins] = useState([]);

  useEffect(() => {
    let active = true;
    if (!user?.id) return undefined;
    getWorkoutCheckins(user.id, 182)
      .then((rows) => {
        if (active) setCheckins(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  const checkinsByDay = useMemo(() => {
    const map = new Map();
    checkins.forEach((c) => {
      if (!map.has(c.day_number)) {
        map.set(c.day_number, c);
      }
    });
    return map;
  }, [checkins]);

  if (loading) {
    return <AppSplash message="Loading 6-month roadmap..." />;
  }

  const currentUnlockedDay = Number(progression?.current_unlocked_day) || 1;
  const currentPhase = Number(progression?.current_phase) || 1;
  const completedCount = workoutPlan.filter(
    (d) => getDayStatus(d.day, progression, new Date(), { phaseTestResults }) === 'completed'
  ).length;
  const overallPct = Math.min(100, Math.round((completedCount / workoutPlan.length) * 100));

  return (
    <div className="space-y-4">
      {/* Live Curriculum Hero Card */}
      <div className="pro-card rounded-2xl p-4 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#22C55E]/15 blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <Milestone size={16} />
            <span>6-Month Curriculum</span>
          </div>
          <span className="text-[11px] font-mono text-[#22C55E] font-bold">
            {`${overallPct}% Complete`}
          </span>
        </div>

        <h2 className="text-lg font-bold text-zinc-100 mt-1">Handstand Progression Roadmap</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          26 weeks across 6 milestones. Tap any unlocked phase to inspect completed days &amp; check-ins.
        </p>

        <div className="mt-3 h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#06B6D4] to-[#22C55E] transition-all duration-500"
            style={{ width: `${overallPct}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="bg-[#0A0F14]/80 border border-white/10 rounded-xl p-2.5">
            <span className="text-[10px] text-zinc-400 block">Phase</span>
            <p className="text-sm font-bold text-[#22C55E] font-mono">{`Phase ${currentPhase}`}</p>
          </div>
          <div className="bg-[#0A0F14]/80 border border-white/10 rounded-xl p-2.5">
            <span className="text-[10px] text-zinc-400 block">Days Done</span>
            <p className="text-sm font-bold text-cyan-400 font-mono">
              {`${completedCount} / ${workoutPlan.length}`}
            </p>
          </div>
          <div className="bg-[#0A0F14]/80 border border-white/10 rounded-xl p-2.5">
            <span className="text-[10px] text-zinc-400 block">Streak</span>
            <p className="text-sm font-bold text-orange-400 font-mono inline-flex items-center gap-1">
              <Trophy size={12} /> {`${progression?.current_streak || 0}d`}
            </p>
          </div>
        </div>
      </div>

      {/* 6 Milestone Nodes */}
      <div className="space-y-3">
        {phases.map((phaseDef) => {
          const phaseDays = workoutPlan
            .filter((d) => d.phase === phaseDef.phase)
            .map((d) => ({
              ...d,
              isCompleted:
                getDayStatus(d.day, progression, new Date(), { phaseTestResults }) === 'completed',
            }));

          const completedDaysInPhase = phaseDays.filter((d) => d.isCompleted).length;
          const passed = isPhasePassed(phaseDef.phase, phaseTestResults);
          const unlocked = isPhaseUnlocked(phaseDef.phase, phaseTestResults, progression);

          let status = 'locked';
          if (
            completedDaysInPhase === phaseDays.length &&
            (passed || !phaseDef.tests?.length || currentPhase > phaseDef.phase)
          ) {
            status = 'completed';
          } else if (unlocked && (currentPhase === phaseDef.phase || currentUnlockedDay >= phaseDef.startDay)) {
            status = 'current';
          } else if (currentPhase > phaseDef.phase) {
            status = 'completed';
          } else if (unlocked) {
            status = 'current';
          }

          return (
            <RoadmapPhaseCard
              key={phaseDef.phase}
              phaseDef={phaseDef}
              status={status}
              phaseDays={phaseDays}
              completedDaysCount={completedDaysInPhase}
              passedTest={passed}
              checkinsByDay={checkinsByDay}
            />
          );
        })}
      </div>
    </div>
  );
}
