import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, Compass, Dumbbell, Timer } from 'lucide-react';
import workoutPlan from '../../data/workoutPlan.json';
import { useAuth } from '../auth/useAuth';
import { useProgression } from '../progression/useProgression';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import { getDayInfo } from '../progression/progression';
import { getLocalWorkoutLogs } from '../strength/strengthRepo';
import { WorkoutSkeleton } from '../../components/common/SkeletonCard';
import { HomeGreetingHeader } from './HomeGreetingHeader';
import { TodayCard } from './TodayCard';
import { WeekAccordion } from './WeekAccordion';
import { FreestandingHoldView } from './FreestandingHoldView';
import { HandstandUnlockModal } from './HandstandUnlockModal';
import { playCompletionTone, unlockAudio, getSoundEnabled } from './audioCues';
import { triggerCelebrateHaptic } from '../../lib/haptics';

export function WorkoutScreen() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { appProfile } = useUserAppProfile();
  const {
    progression,
    unlockedDay,
    completedDays,
    workoutLogs,
    phaseTestResults,
    loading,
    completeRestDay,
  } = useProgression();

  const [activeMode, setActiveMode] = useState('plan'); // 'plan' | 'freestanding'
  const [openWeek, setOpenWeek] = useState(1);
  const [isRestCompleting, setIsRestCompleting] = useState(false);
  const [unlockModal, setUnlockModal] = useState(null);

  // Group workoutPlan into 26 weeks
  const weeksData = useMemo(() => {
    const map = new Map();
    for (let w = 1; w <= 26; w += 1) {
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

  // Auto-expand ONLY the user's current active week by default
  useEffect(() => {
    const activeInfo = getDayInfo(unlockedDay);
    if (activeInfo?.week) {
      setOpenWeek(activeInfo.week);
    }
  }, [unlockedDay]);

  const handleToggleWeek = (weekNumber) => {
    setOpenWeek((prev) => (prev === weekNumber ? null : weekNumber));
  };

  const currentDayInfo = useMemo(() => {
    return getDayInfo(unlockedDay) || workoutPlan[0];
  }, [unlockedDay]);

  const handleCompleteRestDay = async (dayNumber) => {
    try {
      unlockAudio();
      setIsRestCompleting(true);
      const res = await completeRestDay(dayNumber);
      if (getSoundEnabled()) playCompletionTone();
      triggerCelebrateHaptic();
      setUnlockModal({
        completedDay: dayNumber,
        unlockedNextDay: res?.unlockedNextDay || Math.min(182, dayNumber + 1),
        streak: res?.current_streak || 1,
        isReplay: Boolean(res?.wasReplay),
      });
    } catch (err) {
      console.error('Failed to complete rest day:', err);
    } finally {
      setIsRestCompleting(false);
    }
  };

  const strengthLogs = useMemo(
    () => (user?.id ? getLocalWorkoutLogs(user.id) : []),
    [user?.id, completedDays.length]
  );

  if (loading) {
    return <WorkoutSkeleton />;
  }

  const showOptionalPlacementLink = unlockedDay === 1 && completedDays.length === 0;

  return (
    <div className="space-y-4 pb-6">
      {/* Personal Greeting Header + Mon-Sun Weekly Activity Strip */}
      <HomeGreetingHeader
        appProfile={appProfile}
        streak={progression?.current_streak || 0}
        workoutLogs={workoutLogs}
        strengthLogs={strengthLogs}
      />

      {/* Clean Top Pill Switcher */}
      <div
        role="tablist"
        aria-label="Workout Tools"
        className="p-1 rounded-2xl bg-[#070B14]/95 border border-white/12 grid grid-cols-2 gap-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'plan'}
          onClick={() => setActiveMode('plan')}
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeMode === 'plan'
              ? 'bg-gradient-to-r from-[#22C55E] to-[#39FF14] text-zinc-950 shadow-[0_0_16px_rgba(57,255,20,0.28)]'
              : 'text-zinc-400 hover:text-zinc-100'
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
          className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeMode === 'freestanding'
              ? 'bg-gradient-to-r from-[#06B6D4] to-[#38BDF8] text-zinc-950 shadow-[0_0_16px_rgba(6,182,212,0.3)]'
              : 'text-zinc-400 hover:text-zinc-100'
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
          {/* Hero Active Card at the Top (Phase, Week, Day X / 182, Focus, Start CTA) */}
          <TodayCard
            dayInfo={currentDayInfo}
            progression={progression}
            completedCount={completedDays.length}
            onCompleteRestDay={handleCompleteRestDay}
            onOpenFreestanding={() => setActiveMode('freestanding')}
            isRestCompleting={isRestCompleting}
          />

          {/* Compact Optional Placement Link tucked discreetly below active card */}
          {showOptionalPlacementLink && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#090F1A]/80 border border-white/[0.08] text-[11px]">
              <span className="text-zinc-400 flex items-center gap-1.5 truncate">
                <Compass size={13} className="text-cyan-400 shrink-0" />
                <span className="truncate">Already experienced with wall handstands?</span>
              </span>
              <Link
                to="/placement"
                className="text-cyan-300 hover:text-cyan-200 font-bold shrink-0"
              >
                Placement Test →
              </Link>
            </div>
          )}

          {/* Compact Wrist Safety Notice */}
          <div className="bg-[#090F1A]/70 border border-white/[0.08] rounded-xl px-3.5 py-2.5 flex items-center gap-2.5">
            <ShieldAlert size={15} className="text-amber-400 shrink-0" />
            <p className="text-[11px] text-zinc-400 leading-snug">
              <strong className="text-zinc-200">Wrist Safety:</strong> Warm up wrists thoroughly; stop immediately on sharp joint pain.
            </p>
          </div>

          {/* Clean Collapsible 26-Week List (auto-expands active week only) */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">
                26-Week Progression Path
              </h3>
              <span className="text-[11px] font-mono text-emerald-300 font-bold">
                Day {unlockedDay} / 182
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

      {/* Celebratory Unlock Modal when completing Rest Day */}
      <HandstandUnlockModal
        open={Boolean(unlockModal)}
        completedDay={unlockModal?.completedDay}
        unlockedNextDay={unlockModal?.unlockedNextDay}
        streak={unlockModal?.streak}
        isReplay={Boolean(unlockModal?.isReplay)}
        onGoToNextDay={() => {
          const next = unlockModal?.unlockedNextDay;
          setUnlockModal(null);
          if (next) navigate(`/day/${next}`);
        }}
        onClose={() => setUnlockModal(null)}
      />
    </div>
  );
}
