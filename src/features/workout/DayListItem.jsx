import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, Coffee, Award, Play } from 'lucide-react';

export function DayListItem({ dayInfo, status = 'locked' }) {
  if (!dayInfo) return null;

  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';

  const content = (
    <div
      className={`min-h-[52px] rounded-xl p-3 flex items-center justify-between border transition-all ${
        isLocked
          ? 'bg-zinc-900/40 border-zinc-800/40 text-zinc-500 opacity-45 pointer-events-none cursor-not-allowed select-none'
          : isCompleted
            ? 'bg-zinc-900/80 border-emerald-900/50 hover:border-emerald-700/60 text-zinc-200 active:scale-[0.99]'
            : 'bg-zinc-900 border-neon/40 hover:border-neon text-zinc-100 shadow-[0_0_10px_rgba(57,255,20,0.08)] active:scale-[0.99]'
      }`}
    >
      {/* Left info */}
      <div className="flex items-center gap-3 overflow-hidden">
        {/* Status Indicator Icon */}
        <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-lg bg-zinc-800/80">
          {isLocked ? (
            <Lock size={14} className="text-zinc-500" />
          ) : isCompleted ? (
            <CheckCircle2 size={16} className="text-neon" />
          ) : isTest ? (
            <Award size={15} className="text-amber-400" />
          ) : isRest ? (
            <Coffee size={15} className="text-cyan-400" />
          ) : (
            <Play size={14} className="text-neon" fill="currentColor" />
          )}
        </div>

        {/* Title & Type */}
        <div className="truncate">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-zinc-400">
              Day {dayInfo.day}
            </span>
            <span
              className={`text-[10px] uppercase font-semibold px-1.5 py-0.2 rounded ${
                isTest
                  ? 'bg-amber-950/80 text-amber-400 border border-amber-800/50'
                  : isRest
                    ? 'bg-cyan-950/80 text-cyan-400 border border-cyan-800/50'
                    : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {dayInfo.type}
            </span>
          </div>
          <p className="text-xs font-medium text-zinc-200 truncate mt-0.5">
            {dayInfo.title}
          </p>
        </div>
      </div>

      {/* Right meta */}
      <div className="shrink-0 ml-2 text-right">
        <span className="text-[11px] font-mono text-zinc-400 block">
          {dayInfo.estimatedMinutes}m
        </span>
        <span className="text-[10px] text-zinc-400 block capitalize">
          {status}
        </span>
      </div>
    </div>
  );

  if (isLocked) {
    return <div aria-disabled="true">{content}</div>;
  }

  return (
    <Link to={`/day/${dayInfo.day}`} className="block">
      {content}
    </Link>
  );
}
