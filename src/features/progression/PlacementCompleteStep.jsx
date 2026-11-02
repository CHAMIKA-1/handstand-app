import { CheckCircle2 } from 'lucide-react';

export function PlacementCompleteStep({ outcome, onGoToWorkouts }) {
  if (!outcome) return null;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 text-center">
      <div className="w-12 h-12 rounded-full bg-emerald-950/80 border border-neon/40 flex items-center justify-center mx-auto text-neon">
        <CheckCircle2 size={24} />
      </div>
      <h2 className="text-lg font-bold text-zinc-100">Placement Complete</h2>
      <p className="text-xs text-zinc-300 leading-relaxed">{outcome.reason}</p>
      <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 font-mono text-xs text-zinc-200">
        Starting Phase: <span className="text-cyan-400 font-bold">{outcome.startingPhase}</span> • Starting Day: <span className="text-neon font-bold">{outcome.startingUnlockedDay}</span>
      </div>
      <button
        type="button"
        onClick={onGoToWorkouts}
        className="w-full min-h-[44px] rounded-xl bg-neon text-zinc-950 font-bold text-xs hover:bg-neon/90 active:scale-[0.98] transition-all"
      >
        Go to Workouts
      </button>
    </div>
  );
}
