import { CheckCircle2, XCircle } from 'lucide-react';

export function PhaseTestOutcome({ outcome, onReturn }) {
  if (!outcome) return null;

  return (
    <div
      className={`rounded-xl p-4 border space-y-3 ${
        outcome.passed
          ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
          : 'bg-red-950/40 border-red-900/60 text-red-200'
      }`}
    >
      <div className="flex items-center gap-2">
        {outcome.passed ? (
          <CheckCircle2 size={20} className="text-neon" />
        ) : (
          <XCircle size={20} className="text-red-400" />
        )}
        <h3 className="text-base font-bold text-zinc-100">
          {outcome.passed ? 'Phase Test Passed!' : 'Phase Test Incomplete'}
        </h3>
      </div>

      <p className="text-xs text-zinc-300">
        {outcome.passed
          ? 'Outstanding work! You met benchmark criteria and advanced to the next phase.'
          : `You did not meet all required targets. Retest becomes available on: ${outcome.nextRetestTime}.`}
      </p>

      <div className="space-y-1 pt-1 border-t border-zinc-800/60">
        {outcome.results.map((r) => (
          <div key={r.testId} className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">{r.testId}:</span>
            <span className={r.passed ? 'text-neon font-bold' : 'text-red-400 font-bold'}>
              {r.value} {r.metric} (Target: {r.target}) {r.passed ? '✓' : '✗'}
            </span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onReturn}
        className="w-full mt-2 min-h-[44px] rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold text-xs active:scale-[0.98] transition-all"
      >
        Return to Workout Tab
      </button>
    </div>
  );
}
