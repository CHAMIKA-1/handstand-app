import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Lock, ArrowRight, History } from 'lucide-react';
import { getCompletedExerciseGroups } from './activeSessionEngine';

export function CompletedStepsDrawer({
  steps,
  stepIndex,
  highestReachedIndex,
  onSelectStep,
  onReturnToFurthest,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const groups = getCompletedExerciseGroups(steps, highestReachedIndex);
  const reachedWorkCount = groups.reduce(
    (sum, g) => sum + g.items.filter((i) => i.isReached).length,
    0
  );
  const totalWorkCount = groups.reduce((sum, g) => sum + g.items.length, 0);
  const isReviewingEarlier = stepIndex < highestReachedIndex;

  return (
    <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden">
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-center gap-2 text-xs font-semibold text-zinc-200 hover:text-white transition-colors min-h-[36px]"
        >
          <History size={14} className="text-cyan-400 shrink-0" />
          <span>{`Completed Exercises (${reachedWorkCount}/${totalWorkCount})`}</span>
          {isOpen ? <ChevronUp size={14} className="text-zinc-400" /> : <ChevronDown size={14} className="text-zinc-400" />}
        </button>

        {isReviewingEarlier && (
          <button
            type="button"
            onClick={onReturnToFurthest}
            className="min-h-[34px] px-2.5 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-[11px] font-semibold flex items-center gap-1 hover:bg-cyan-900/60 active:scale-95 transition-all shrink-0"
          >
            <span>{`Resume Step ${highestReachedIndex + 1}`}</span>
            <ArrowRight size={12} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="px-3.5 pb-3.5 pt-1 border-t border-zinc-800/80 space-y-2.5 max-h-60 overflow-y-auto">
          <p className="text-[11px] text-zinc-400">
            Tap any completed or attempted set below to redo it. Future sets stay locked until reached.
          </p>

          {groups.map((group) => (
            <div key={group.blockIndex} className="space-y-1.5">
              <div className="text-[11px] font-semibold text-zinc-300 truncate">
                {group.blockIndex + 1}. {group.exerciseName}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((item) => {
                  const isCurrent = item.stepIndex === stepIndex;
                  const unlocked = item.isReached;

                  return (
                    <button
                      key={item.step.id}
                      type="button"
                      disabled={!unlocked}
                      aria-disabled={!unlocked}
                      onClick={() => {
                        if (!unlocked) return;
                        onSelectStep(item.stepIndex);
                      }}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1 transition-all ${
                        isCurrent
                          ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 ring-1 ring-cyan-400/50 font-bold'
                          : unlocked
                            ? 'bg-emerald-950/40 border-neon/40 text-neon hover:bg-emerald-900/50 active:scale-95'
                            : 'bg-zinc-950/70 border-zinc-800/80 text-zinc-600 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      {unlocked ? (
                        <CheckCircle2 size={11} className={isCurrent ? 'text-cyan-300' : 'text-neon'} />
                      ) : (
                        <Lock size={11} className="text-zinc-600" />
                      )}
                      <span>Set {item.setNumber}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
