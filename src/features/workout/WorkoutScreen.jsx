import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Compass, Loader2 } from 'lucide-react';
import workoutPlan from '../../data/workoutPlan.json';
import { useProgression } from '../progression/useProgression';
import { getDayInfo } from '../progression/progression';
import { PhaseHeader } from './PhaseHeader';
import { TodayCard } from './TodayCard';
import { WeekAccordion } from './WeekAccordion';

export function WorkoutScreen() {
  const {
    progression,
    phaseTestResults,
    loading,
    completeRestDay,
  } = useProgression();

  const [openWeek, setOpenWeek] = useState(1);
  const [isRestCompleting, setIsRestCompleting] = useState(false);

  // Group workoutPlan into 26 weeks
  const weeksData = useMemo(() => {
    const map = new Map();
    for (let w = 1; w <= 26; w++) {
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

  // Sync open week with user's current unlocked day
  useEffect(() => {
    if (progression?.current_unlocked_day) {
      const currentDayInfo = getDayInfo(progression.current_unlocked_day);
      if (currentDayInfo?.week) {
        setOpenWeek(currentDayInfo.week);
      }
    }
  }, [progression?.current_unlocked_day]);

  const handleToggleWeek = (weekNumber) => {
    setOpenWeek((prev) => (prev === weekNumber ? null : weekNumber));
  };

  const currentDayInfo = useMemo(() => {
    return getDayInfo(progression.current_unlocked_day) || workoutPlan[0];
  }, [progression.current_unlocked_day]);

  const handleCompleteRestDay = async (dayNumber) => {
    try {
      setIsRestCompleting(true);
      await completeRestDay(dayNumber);
    } catch (err) {
      console.error('Failed to complete rest day:', err);
    } finally {
      setIsRestCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-400 gap-3">
        <Loader2 size={24} className="animate-spin text-neon" />
        <span className="text-xs font-mono">Loading training progression...</span>
      </div>
    );
  }

  const isEligibleForPlacement =
    progression.current_phase === 1 &&
    progression.current_unlocked_day === 1 &&
    phaseTestResults.length === 0;

  return (
    <div className="space-y-4 pb-6">
      {/* Current Phase Header */}
      <PhaseHeader currentPhase={progression.current_phase} />

      {/* Placement Option Banner for Fresh Users (SRS 3.8 / Task Item 5) */}
      {isEligibleForPlacement && (
        <div className="bg-gradient-to-r from-cyan-950/40 to-zinc-900 border border-cyan-800/40 rounded-xl p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <Compass size={18} className="text-cyan-400 shrink-0" />
            <div className="truncate">
              <span className="text-xs font-bold text-zinc-200 block">
                Have training experience?
              </span>
              <span className="text-[11px] text-zinc-400 block truncate">
                Take the placement test to qualify for Phase 2 or 3.
              </span>
            </div>
          </div>
          <Link
            to="/placement"
            className="shrink-0 px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-bold hover:bg-cyan-500/30 active:scale-95 transition-all"
          >
            Placement
          </Link>
        </div>
      )}

      {/* Today's Workout Card */}
      <TodayCard
        dayInfo={currentDayInfo}
        progression={progression}
        onCompleteRestDay={handleCompleteRestDay}
        isRestCompleting={isRestCompleting}
      />

      {/* Safety Banner (SRS Section 3.9 & Domain Rule 24) */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5 flex items-start gap-3">
        <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-zinc-400 leading-relaxed">
          <span className="text-zinc-200 font-medium block">Safety First</span>
          Warm up wrists thoroughly. Stop immediately if you feel sharp joint or tendon pain.
        </div>
      </div>

      {/* 26 Weeks Curriculum List */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            26-Week Training Program
          </h3>
          <span className="text-[11px] font-mono text-zinc-400">
            Day {progression.current_unlocked_day}/182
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
    </div>
  );
}
