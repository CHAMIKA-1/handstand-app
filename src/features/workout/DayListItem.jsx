import { memo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, Coffee, Award, Play, RotateCcw } from 'lucide-react';

export const DayListItem = memo(function DayListItem({ dayInfo, status = 'locked' }) {
  if (!dayInfo) return null;

  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';
  const isCurrent = status === 'unlocked';
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';
  const prevDay = Math.max(1, Number(dayInfo.day) - 1);

  const content = (
    <div
      className={`min-h-[58px] rounded-xl p-3 flex items-center justify-between gap-2.5 border transition-all ${
        isLocked
          ? 'bg-[#080C14]/60 border-white/[0.06] text-zinc-500 opacity-60 cursor-not-allowed select-none'
          : isCompleted
            ? 'bg-[#0A131C]/90 border-emerald-500/35 hover:border-emerald-400/70 text-zinc-100 active:scale-[0.99]'
            : 'bg-gradient-to-r from-emerald-950/55 via-[#0B1622] to-cyan-950/45 border-neon/65 hover:border-neon text-zinc-50 shadow-[0_0_18px_rgba(57,255,20,0.14)] active:scale-[0.99]'
      }`}
    >
      {/* Left: Status Badge + Day Title */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div
          className={`shrink-0 flex items-center justify-center w-8 h-8 rounded-xl border ${
            isLocked
              ? 'bg-zinc-900/90 border-white/10 text-zinc-500'
              : isCompleted
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-400'
                : 'bg-neon/20 border-neon/60 text-neon shadow-[0_0_10px_rgba(57,255,20,0.3)]'
          }`}
        >
          {isLocked ? (
            <Lock size={14} />
          ) : isCompleted ? (
            <CheckCircle2 size={16} />
          ) : isTest ? (
            <Award size={15} className="text-amber-300" />
          ) : isRest ? (
            <Coffee size={15} className="text-cyan-300" />
          ) : (
            <Play size={14} fill="currentColor" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`text-xs font-mono font-extrabold ${
                isLocked ? 'text-zinc-500' : isCurrent ? 'text-neon' : 'text-zinc-200'
              }`}
            >
              Day {dayInfo.day}
            </span>

            {isCurrent && (
              <span className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-full bg-neon/20 border border-neon/60 text-[9px] font-mono font-black uppercase text-neon">
                <span className="w-1.5 h-1.5 rounded-full bg-neon animate-pulse" />
                <span>Current</span>
              </span>
            )}

            {isCompleted && (
              <span className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-full bg-cyan-500/15 border border-cyan-400/40 text-[9px] font-mono font-bold text-cyan-300">
                <RotateCcw size={9} />
                <span>Redo / Practice Again</span>
              </span>
            )}

            {!isLocked && (isRest || isTest) && (
              <span
                className={`text-[9px] uppercase font-mono font-bold px-1.5 py-[1px] rounded border ${
                  isTest
                    ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                    : 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40'
                }`}
              >
                {dayInfo.type}
              </span>
            )}
          </div>

          <p
            className={`text-xs font-medium truncate mt-0.5 ${
              isLocked ? 'text-zinc-500' : 'text-zinc-200'
            }`}
          >
            {dayInfo.title}
          </p>

          {isLocked && (
            <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
              Complete Day {prevDay} to unlock
            </p>
          )}
        </div>
      </div>

      {/* Right Meta */}
      <div className="shrink-0 text-right">
        <span className="text-[11px] font-mono font-bold text-zinc-400 block">
          {dayInfo.estimatedMinutes}m
        </span>
        <span
          className={`text-[9px] font-mono font-bold uppercase block mt-0.5 ${
            isLocked
              ? 'text-zinc-600'
              : isCompleted
                ? 'text-emerald-400'
                : 'text-neon'
          }`}
        >
          {isLocked ? 'Locked' : isCompleted ? 'Done ✓' : 'Start →'}
        </span>
      </div>
    </div>
  );

  if (isLocked) {
    return (
      <div aria-disabled="true" title={`Complete Day ${prevDay} to unlock`}>
        {content}
      </div>
    );
  }

  return (
    <Link to={`/day/${dayInfo.day}`} className="block">
      {content}
    </Link>
  );
});
