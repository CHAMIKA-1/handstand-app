import { CheckCircle2, ChevronLeft, RotateCcw, ShieldAlert } from 'lucide-react';

export function WorkoutCuesPanel({
  exercise,
  note,
  isRest,
  canGoPrev,
  onPreviousStep,
  canRedo,
  onRedoExercise,
}) {
  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
          {isRest ? 'Up Next Form Cues' : 'Form Cues'}
        </span>

        <div className="flex items-center gap-1.5">
          {canRedo && onRedoExercise && (
            <button
              type="button"
              onClick={onRedoExercise}
              className="text-[11px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1 py-1 px-2 rounded bg-cyan-950/60 border border-cyan-800/50 active:scale-95 transition-all"
            >
              <RotateCcw size={11} /> Redo Exercise
            </button>
          )}
          {canGoPrev && (
            <button
              type="button"
              onClick={onPreviousStep}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center gap-0.5 py-1 px-2 rounded bg-zinc-800/80"
            >
              <ChevronLeft size={12} /> Prev Step
            </button>
          )}
        </div>
      </div>

      {note && <p className="text-xs text-cyan-300 font-medium">{note}</p>}

      {exercise?.cues?.length > 0 && (
        <ul className="space-y-1.5">
          {exercise.cues.map((cue, idx) => (
            <li key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
              <CheckCircle2 size={13} className="text-neon shrink-0 mt-0.5" />
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Safety Text (Always Visible per Domain Rule 24) */}
      <div className="flex items-start gap-2 text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-900/40 rounded-xl p-2.5 mt-1">
        <ShieldAlert size={14} className="shrink-0 mt-0.5 text-amber-400" />
        <span>
          {exercise?.safety || 'Stop immediately if you feel sharp joint or tendon pain.'}
        </span>
      </div>
    </div>
  );
}
