import { Link } from 'react-router-dom';
import {
  Play,
  Clock,
  Flame,
  Dumbbell,
  Coffee,
  Award,
  CheckCircle2,
  Loader2,
  Timer,
} from 'lucide-react';
import exercisesData from '../../data/exercises.json';
import { toLocalDateString } from '../progression/progression';

function getExerciseName(id) {
  return exercisesData.find((e) => e.id === id)?.name || id;
}

export function TodayCard({
  dayInfo,
  progression,
  onCompleteRestDay,
  onOpenFreestanding,
  isRestCompleting = false,
}) {
  if (!dayInfo) return null;

  const todayStr = toLocalDateString(new Date());
  const isCompletedToday = progression?.last_completed_on === todayStr;
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';
  const streak = progression?.current_streak || 0;
  const blocks = dayInfo.blocks || [];
  const exerciseCount = blocks.length;

  return (
    <div className="pro-card rounded-2xl p-5 relative overflow-hidden">
      <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-[#22C55E]/15 blur-2xl pointer-events-none" />

      {/* Top meta row */}
      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 mb-2">
        <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#22C55E]">
          {`Phase ${dayInfo.phase} • Wk ${dayInfo.week} • Day ${dayInfo.day}`}
        </span>
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A0F14]/80 border border-white/10 font-mono text-zinc-200 shrink-0">
          <Flame size={13} className="text-orange-500 fill-orange-500" />
          <span>{`${streak}d streak`}</span>
        </div>
      </div>

      {/* Title */}
      <h2 className="text-xl font-bold text-zinc-100 leading-snug">{dayInfo.title}</h2>

      {/* Stats */}
      <div className="flex items-center flex-wrap gap-2.5 mt-3 text-xs text-zinc-400">
        <span className="flex items-center gap-1">
          <Clock size={13} className="text-cyan-400" />
          <span>{`${dayInfo.estimatedMinutes} min`}</span>
        </span>
        <span className="flex items-center gap-1">
          <Dumbbell size={13} className="text-[#22C55E]" />
          <span>{`${exerciseCount} ${isRest ? 'mobility blocks' : 'exercises'}`}</span>
        </span>
        <span className="capitalize px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-semibold text-zinc-300">
          {dayInfo.type}
        </span>
      </div>

      {/* Inline Exercise Preview Cards */}
      {blocks.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-1.5">
          {blocks.slice(0, 4).map((b, i) => (
            <div
              key={`${b.exerciseId}-${i}`}
              className="flex items-center justify-between gap-2 bg-[#0A0F14]/70 border border-white/[0.07] rounded-xl px-3 py-2 text-xs"
            >
              <span className="text-zinc-200 font-medium truncate">
                {`${i + 1}. ${getExerciseName(b.exerciseId)}`}
              </span>
              <span className="font-mono text-[11px] text-cyan-300 shrink-0">
                {b.holdSeconds
                  ? `${b.sets || 1}×${b.holdSeconds}s`
                  : b.reps
                    ? `${b.sets || 1}×${b.reps}`
                    : `${b.sets || 1} sets`}
              </span>
            </div>
          ))}
          {blocks.length > 4 && (
            <p className="text-[11px] font-mono text-zinc-500 pl-1">
              {`+ ${blocks.length - 4} more exercises in full session`}
            </p>
          )}
        </div>
      )}

      {/* Primary Action Buttons */}
      <div className="mt-5 pt-4 border-t border-white/10 space-y-2.5">
        {isRest ? (
          <button
            type="button"
            onClick={() => onCompleteRestDay(dayInfo.day)}
            disabled={isRestCompleting || isCompletedToday}
            className={`w-full min-h-[48px] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
              isCompletedToday
                ? 'bg-zinc-800 text-zinc-400 cursor-default'
                : 'bg-cyan-500 text-zinc-950 hover:bg-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
            }`}
          >
            {isRestCompleting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Logging Rest Day...</span>
              </>
            ) : isCompletedToday ? (
              <>
                <CheckCircle2 size={16} className="text-[#22C55E]" />
                <span>Rest Day Completed</span>
              </>
            ) : (
              <>
                <Coffee size={16} />
                <span>Rest day done</span>
              </>
            )}
          </button>
        ) : isTest ? (
          <Link
            to={`/phase-test/${dayInfo.phase}`}
            className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-amber-400 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-300 active:scale-[0.98] transition-all shadow-[0_0_15px_rgba(251,191,36,0.3)]"
          >
            <Award size={16} />
            <span>Start Phase Test</span>
          </Link>
        ) : (
          <Link
            to={`/day/${dayInfo.day}`}
            className={`w-full min-h-[48px] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
              isCompletedToday
                ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700 border border-white/10'
                : 'bg-[#22C55E] text-zinc-950 hover:bg-[#22C55E]/90 shadow-[0_0_18px_rgba(34,197,94,0.32)]'
            }`}
          >
            {isCompletedToday ? (
              <>
                <CheckCircle2 size={16} className="text-[#22C55E]" />
                <span>Completed Today • View Session</span>
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" />
                <span>{`Start Session (Day ${dayInfo.day})`}</span>
              </>
            )}
          </Link>
        )}

        {onOpenFreestanding && (
          <button
            type="button"
            onClick={onOpenFreestanding}
            className="w-full min-h-[40px] rounded-xl bg-[#0A0F14]/70 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-cyan-950/40 active:scale-[0.98] transition-all"
          >
            <Timer size={14} />
            <span>Quick Launch Freestanding Hold Stopwatch</span>
          </button>
        )}
      </div>
    </div>
  );
}
