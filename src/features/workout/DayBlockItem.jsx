import { Dumbbell, ShieldAlert, Timer } from 'lucide-react';
import exercises from '../../data/exercises.json';

const SECTION_COLORS = {
  warmup: 'text-amber-400 bg-amber-950/60 border-amber-800/40',
  skill: 'text-cyan-400 bg-cyan-950/60 border-cyan-800/40',
  strength: 'text-neon bg-emerald-950/60 border-emerald-800/40',
  cooldown: 'text-indigo-400 bg-indigo-950/60 border-indigo-800/40',
};

export function DayBlockItem({ block, index }) {
  if (!block) return null;

  const exercise = exercises.find((e) => e.id === block.exerciseId);
  const exerciseName = exercise?.name || block.exerciseId;
  const sectionClass = SECTION_COLORS[block.section] || 'text-zinc-400 bg-zinc-800 border-zinc-700';

  const workText = block.holdSeconds
    ? `${block.holdSeconds}s hold`
    : block.reps
      ? `${block.reps} reps`
      : null;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 space-y-2">
      {/* Top row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-md bg-zinc-800 text-zinc-300 text-[11px] font-mono flex items-center justify-center font-bold">
            {index + 1}
          </span>
          <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${sectionClass}`}>
            {block.section}
          </span>
        </div>

        {/* Volume badge */}
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-300">
          <span className="px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700/50">
            {block.sets} {block.sets === 1 ? 'set' : 'sets'}
          </span>
          {workText && (
            <span className="text-zinc-100 font-bold">
              • {workText}
            </span>
          )}
        </div>
      </div>

      {/* Exercise title & details */}
      <div>
        <h4 className="text-sm font-bold text-zinc-100 flex items-center gap-1.5">
          <Dumbbell size={14} className="text-zinc-400" />
          {exerciseName}
        </h4>
        {block.note && (
          <p className="text-xs text-zinc-400 mt-0.5">
            {block.note}
          </p>
        )}
      </div>

      {/* Rest interval */}
      {block.restSeconds > 0 && (
        <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-400 pt-1 border-t border-zinc-800/60">
          <Timer size={12} className="text-cyan-400" />
          <span>Rest {block.restSeconds}s between sets</span>
        </div>
      )}

      {/* Safety alert if present */}
      {exercise?.safety && (
        <div className="flex items-start gap-1.5 text-[11px] text-amber-400/90 bg-amber-950/20 rounded p-1.5 border border-amber-900/30">
          <ShieldAlert size={12} className="shrink-0 mt-0.5" />
          <span>{exercise.safety}</span>
        </div>
      )}
    </div>
  );
}
