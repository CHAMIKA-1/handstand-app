import { Link } from 'react-router-dom';
import { Play, Clock, Flame, Dumbbell, Coffee, Award, CheckCircle2, Loader2 } from 'lucide-react';
import { toLocalDateString } from '../progression/progression';

export function TodayCard({
  dayInfo,
  progression,
  onCompleteRestDay,
  isRestCompleting = false,
}) {
  if (!dayInfo) return null;

  const todayStr = toLocalDateString(new Date());
  const isCompletedToday = progression?.last_completed_on === todayStr;
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';
  const streak = progression?.current_streak || 0;
  const exerciseCount = dayInfo.blocks?.length || 0;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
      {/* Glow accent */}
      <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-neon/10 blur-2xl pointer-events-none" />

      {/* Top meta row */}
      <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
        <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-neon">
          Today&apos;s Routine • Day {dayInfo.day}
        </span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-800/80 border border-zinc-700/60 font-mono text-zinc-200">
          <Flame size={13} className="text-orange-500 fill-orange-500" />
          <span>{streak}d streak</span>
        </div>
      </div>

      {/* Title */}
      <h2 className="text-xl font-bold text-zinc-100 leading-snug">
        {dayInfo.title}
      </h2>

      {/* Badges / Stats */}
      <div className="flex items-center gap-3 mt-3 text-xs text-zinc-400">
        <span className="flex items-center gap-1">
          <Clock size={13} className="text-cyan-400" />
          <span>{dayInfo.estimatedMinutes} min</span>
        </span>
        <span className="flex items-center gap-1">
          <Dumbbell size={13} className="text-neon" />
          <span>{exerciseCount} {isRest ? 'mobility blocks' : 'exercises'}</span>
        </span>
        <span className="capitalize px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-semibold text-zinc-300">
          {dayInfo.type}
        </span>
      </div>

      {/* Primary Action Button */}
      <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between gap-3">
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
                <CheckCircle2 size={16} className="text-neon" />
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
                ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                : 'bg-neon text-zinc-950 hover:bg-neon/90 shadow-[0_0_15px_rgba(57,255,20,0.3)]'
            }`}
          >
            {isCompletedToday ? (
              <>
                <CheckCircle2 size={16} className="text-neon" />
                <span>Completed Today • View Session</span>
              </>
            ) : (
              <>
                <Play size={16} fill="currentColor" />
                <span>Start Session (Day {dayInfo.day})</span>
              </>
            )}
          </Link>
        )}
      </div>
    </div>
  );
}
