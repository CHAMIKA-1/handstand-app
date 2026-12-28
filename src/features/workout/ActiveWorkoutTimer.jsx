import { Play, Pause, RotateCcw, SkipForward, Timer, Flame, Plus } from 'lucide-react';
import { formatCountdown } from './activeSessionEngine';

export function ActiveWorkoutTimer({
  step,
  timeLeft,
  prepLeft = 0,
  goFlash = false,
  totalDuration,
  isRunning,
  onToggleRun,
  onReset,
  onSkipNext,
  onAddRest,
}) {
  if (!step) return null;

  const isRest = step.phase === 'rest';
  const isPrep = isRunning && !isRest && prepLeft > 0;
  const total = Math.max(1, totalDuration || step.durationSeconds || 1);
  const progressPct = isPrep
    ? Math.min(100, Math.max(0, ((3 - prepLeft) / 3) * 100))
    : Math.min(100, Math.max(0, ((total - timeLeft) / total) * 100));
  const isFinalAlert = isRunning && !isPrep && timeLeft >= 1 && timeLeft <= 3;

  const containerTone = isPrep
    ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 shadow-[0_0_26px_rgba(245,158,11,0.45)]'
    : isFinalAlert
      ? isRest
        ? 'bg-cyan-950/45 border-cyan-300 ring-2 ring-cyan-400/50 shadow-[0_0_26px_rgba(34,211,238,0.48)]'
        : 'bg-zinc-900 border-neon ring-2 ring-neon/50 shadow-[0_0_26px_rgba(57,255,20,0.45)]'
      : isRest
        ? 'bg-cyan-950/25 border-cyan-800/50'
        : 'bg-zinc-900 border-zinc-800';

  const digitColor = isPrep
    ? 'text-amber-300 scale-110'
    : goFlash
      ? 'text-neon scale-110'
      : isFinalAlert
        ? isRest
          ? 'text-cyan-200 scale-105'
          : 'text-neon scale-105'
        : isRest
          ? 'text-cyan-300'
          : 'text-zinc-100';

  return (
    <div className={`relative overflow-hidden rounded-2xl p-4 border shadow-lg transition-all duration-150 ${containerTone}`}>
      {/* Synchronized peripheral flash overlay on final 3-2-1 seconds */}
      {isFinalAlert && (
        <div
          key={`flash-${step.id}-${timeLeft}`}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-2xl border-2 ${
            isRest
              ? 'border-cyan-300 bg-cyan-400/10 timer-flash-rest'
              : 'border-neon bg-neon/10 timer-flash-work'
          }`}
        />
      )}

      {/* Mode & Target Header */}
      <div className="relative z-10 flex items-center justify-between text-xs mb-2 gap-2">
        <span
          className={`inline-flex items-center gap-1.5 font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
            isRest
              ? 'text-cyan-400 bg-cyan-950/70 border-cyan-800/60'
              : 'text-neon bg-emerald-950/60 border-emerald-800/50'
          }`}
        >
          {isRest ? <Timer size={12} /> : <Flame size={12} />}
          {isPrep
            ? `Get Ready • ${prepLeft}`
            : goFlash
              ? step.isHold ? 'HOLD!' : 'GO!'
              : isFinalAlert
                ? `${isRest ? 'Rest' : 'Hold'} • ${timeLeft}`
                : isRest
                  ? 'Rest Interval'
                  : 'Active Set'}
        </span>

        <span className="font-mono text-zinc-300 font-semibold truncate">
          {isRest
            ? `Next: Set ${step.nextSetNumber}/${step.nextTotalSets}`
            : `Set ${step.setNumber} of ${step.totalSets} • ${step.targetText}`}
        </span>
      </div>

      {/* Countdown Digits */}
      <div className="relative z-10 py-2 text-center">
        <div
          className={`text-5xl font-mono font-extrabold tracking-tight tabular-nums transition-transform duration-150 ${digitColor}`}
          aria-live="polite"
        >
          {isPrep ? prepLeft : goFlash ? (step.isHold ? 'HOLD!' : 'GO!') : formatCountdown(timeLeft)}
        </div>
        {!isRest && !step.isHold && (
          <p className="text-[11px] text-zinc-400 mt-1">
            Complete <strong className="text-zinc-200">{step.targetText}</strong> or tap Next when finished
          </p>
        )}
        {isRest && (
          <p className="text-[11px] text-cyan-300/80 mt-1">
            Recover &amp; prepare for <strong className="text-zinc-100">{step.exercise?.name}</strong> ({step.nextTargetText})
          </p>
        )}
      </div>

      {/* Interval Progress Bar */}
      <div className="relative z-10 h-2 w-full bg-zinc-800 rounded-full overflow-hidden my-3">
        <div
          className={`h-full transition-all duration-300 ${
            isRest ? 'bg-cyan-400' : 'bg-neon'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Control Buttons */}
      <div className={`relative z-10 pt-1 ${isRest && onAddRest ? 'flex items-center gap-1.5' : 'grid grid-cols-3 gap-2.5'}`}>
        <button
          type="button"
          onClick={onReset}
          className={`min-h-[48px] rounded-xl bg-zinc-800 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-1 hover:bg-zinc-700 active:scale-[0.97] transition-all border border-zinc-700/60 ${
            isRest && onAddRest ? 'px-2.5 shrink-0' : ''
          }`}
        >
          <RotateCcw size={15} />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={onToggleRun}
          className={`min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 active:scale-[0.97] transition-all ${
            isRest && onAddRest ? 'flex-1 px-2' : ''
          } ${
            isRest
              ? 'bg-cyan-400 text-zinc-950 hover:bg-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
              : 'bg-neon text-zinc-950 hover:bg-neon/90 shadow-[0_0_15px_rgba(57,255,20,0.3)]'
          }`}
        >
          {isRunning ? (
            <>
              <Pause size={16} fill="currentColor" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play size={16} fill="currentColor" />
              <span>Start</span>
            </>
          )}
        </button>

        {isRest && onAddRest && (
          <button
            type="button"
            onClick={onAddRest}
            aria-label="Add 15 seconds to rest"
            className="min-h-[48px] px-3 rounded-full bg-cyan-950/90 border border-cyan-500/45 text-cyan-300 font-mono font-bold text-xs flex items-center justify-center gap-0.5 hover:bg-cyan-900/70 active:scale-[0.96] transition-all shrink-0"
          >
            <Plus size={13} />
            <span>15s</span>
          </button>
        )}

        <button
          type="button"
          onClick={onSkipNext}
          className={`min-h-[48px] rounded-xl bg-zinc-800 text-zinc-200 font-semibold text-xs flex items-center justify-center gap-1 hover:bg-zinc-700 active:scale-[0.97] transition-all border border-zinc-700/60 ${
            isRest && onAddRest ? 'px-2.5 shrink-0 whitespace-nowrap' : ''
          }`}
        >
          <span>{isRest ? 'Skip Rest' : 'Next'}</span>
          <SkipForward size={15} />
        </button>
      </div>
    </div>
  );
}
