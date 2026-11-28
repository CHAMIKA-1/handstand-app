import { CalendarDays, Flame } from 'lucide-react';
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
    <div className="pro-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#22C55E] text-xs font-semibold uppercase tracking-wider">
          <CalendarDays size={15} />
          <span>6-Month Consistency Heatmap</span>
        </div>
        <span className="text-[11px] font-mono text-orange-400 inline-flex items-center gap-1">
          <Flame size={12} /> {`${streak}d streak`}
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
                    ? 'bg-cyan-400/80 border-cyan-300/60'
                    : d.hasCheckin
                      ? 'bg-[#22C55E] border-[#22C55E] shadow-[0_0_6px_rgba(34,197,94,0.45)]'
                      : 'bg-[#22C55E]/75 border-[#22C55E]/50'
                  : d.isCurrent
                    ? 'bg-cyan-950 border-cyan-400 animate-pulse'
                    : 'bg-zinc-900 border-white/[0.06]';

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

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10 text-[11px] text-zinc-400">
        <span>
          <strong className="text-zinc-100 font-mono">{`${totalCompleted}/182`}</strong>{' '}
          {`days (${completionPct}%) • ${completedTrainingCount} workouts, ${completedRestCount} rest`}
        </span>
        <div className="flex items-center gap-1.5 text-[10px] shrink-0">
          <span className="w-2 h-2 rounded-[2px] bg-[#22C55E] inline-block" /> Work
          <span className="w-2 h-2 rounded-[2px] bg-cyan-400 inline-block ml-1" /> Rest
        </div>
      </div>
    </div>
  );
}
