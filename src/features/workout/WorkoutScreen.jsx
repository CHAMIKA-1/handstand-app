import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Compass, Dumbbell, Timer } from 'lucide-react';
import workoutPlan from '../../data/workoutPlan.json';
import { useProgression } from '../progression/useProgression';
import { getDayInfo } from '../progression/progression';
import { AppSplash } from '../navigation/AppSplash';
import { PhaseHeader } from './PhaseHeader';
import { TodayCard } from './TodayCard';
import { WeekAccordion } from './WeekAccordion';
import { FreestandingHoldView } from './FreestandingHoldView';

export function WorkoutScreen() {
  const {
    progression,
    phaseTestResults,
    loading,
    completeRestDay,
  } = useProgression();

  const [activeMode, setActiveMode] = useState('plan'); // 'plan' | 'freestanding'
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
    return <AppSplash message="Loading training progression..." />;
  }

  const isEligibleForPlacement =
    progression.current_phase === 1 &&
    progression.current_unlocked_day === 1 &&
    phaseTestResults.length === 0;

  return (
    <div className="space-y-4 pb-6">
      {/* Compact Top Pill Switcher (keeps 4-item bottom nav uncluttered) */}
      <div
        role="tablist"
        aria-label="Workout Tools"
        className="bg-zinc-900 border border-zinc-800 rounded-full p-1 grid grid-cols-2 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'plan'}
          onClick={() => setActiveMode('plan')}
          className={`min-h-[38px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeMode === 'plan'
              ? 'bg-neon text-zinc-950 shadow-[0_0_12px_rgba(57,255,20,0.28)]'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Dumbbell size={14} />
          <span>Training Plan</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'freestanding'}
          onClick={() => setActiveMode('freestanding')}
          className={`min-h-[38px] rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeMode === 'freestanding'
              ? 'bg-cyan-400 text-zinc-950 shadow-[0_0_12px_rgba(34,211,238,0.28)]'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Timer size={14} />
          <span>Freestanding Hold</span>
        </button>
      </div>

      {activeMode === 'freestanding' ? (
        <FreestandingHoldView />
      ) : (
        <>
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
        onOpenFreestanding={() => setActiveMode('freestanding')}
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
        </>
      )}
    </div>
  );
}
