import { Calendar, Flame } from 'lucide-react';
import { buildSixMonthConsistency } from './healthMetricsEngine';

export function ConsistencyHeatmapCard({
  progression,
  phaseTestResults = [],
  workoutLogs = [],
  checkins = [],
}) {
  const {
    weeks,
    completedTrainingCount,
    completedRestCount,
    totalCompleted,
    completionPct,
  } = buildSixMonthConsistency({
    progression,
    phaseTestResults,
    workoutLogs,
    checkins,
  });

  const streak = Number(progression?.current_streak) || 0;

  return (
    <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
            <Calendar size={15} />
          </div>
          <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            6-Month Consistency
          </h3>
        </div>
        <span className="text-xs font-bold text-amber-600 inline-flex items-center gap-1 tabular-nums">
          <Flame size={13} className="text-rose-500" /> {`${streak}d streak`}
        </span>
      </div>

      {/* 26-Week × 7-Day Matrix */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-grid grid-flow-col gap-1 min-w-full justify-between">
          {weeks.map((wk) => (
            <div key={wk.weekNumber} className="grid grid-rows-7 gap-1">
              {wk.days.map((d) => {
                const bgCls = d.isCompleted
                  ? d.type === 'rest'
                    ? 'bg-sky-300 border-sky-400/60'
                    : d.hasCheckin
                      ? 'bg-[#0D5BFF] border-[#0D5BFF]'
                      : 'bg-[#3B82F6] border-[#3B82F6]'
                  : d.isCurrent
                    ? 'bg-[#EEF4FF] border-[#0D5BFF]'
                    : 'bg-[var(--app-subtle,#F1F4F9)] border-[var(--app-border,#E8EDF5)]';

                return (
                  <div
                    key={d.dayNumber}
                    title={`Day ${d.dayNumber} (${d.type})${d.isCompleted ? ' • Done' : ''}`}
                    className={`w-2.5 h-2.5 rounded-[3px] border ${bgCls}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--app-border,#E8EDF5)] text-xs text-[var(--app-text-secondary,#6B7280)]">
        <span className="tabular-nums">
          <strong className="text-[var(--app-text,#111827)]">{`${totalCompleted}/182`}</strong>{' '}
          {`days (${completionPct}%) • ${completedTrainingCount} workouts, ${completedRestCount} rest`}
        </span>
        <div className="flex items-center gap-1.5 text-[11px] shrink-0">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#0D5BFF] inline-block" /> Work
          <span className="w-2.5 h-2.5 rounded-[3px] bg-sky-300 inline-block ml-1" /> Rest
        </div>
      </div>
    </div>
  );
}
