import { memo } from 'react';
import { ChevronDown, ChevronUp, CheckCircle2, Lock } from 'lucide-react';
import { DayListItem } from './DayListItem';
import { getDayStatus } from '../progression/progression';

export const WeekAccordion = memo(function WeekAccordion({
  weekNumber,
  days = [],
  isOpen = false,
  onToggle,
  progression,
  phaseTestResults = [],
}) {
  const statuses = days.map((d) =>
    getDayStatus(d.day, progression, new Date(), { phaseTestResults })
  );
  const completedCount = statuses.filter((s) => s === 'completed').length;
  const isAllCompleted = completedCount === days.length && days.length > 0;
  const isCurrentWeek = statuses.some((s) => s === 'unlocked');
  const isFullyLocked = statuses.every((s) => s === 'locked');
  const pct = days.length > 0 ? Math.round((completedCount / days.length) * 100) : 0;
  const phaseNum = days[0]?.phase || 1;

  return (
    <div
      className={`cv-list-item rounded-2xl border transition-colors duration-150 overflow-hidden ${
        isCurrentWeek
          ? 'bg-[#0C1624]/95 border-neon/45 shadow-[0_0_20px_rgba(57,255,20,0.08)]'
          : isAllCompleted
            ? 'bg-[#0A131C]/85 border-emerald-500/30'
            : 'bg-[#090E17]/75 border-white/[0.08]'
      }`}
    >
      {/* Accordion Header */}
      <button
        type="button"
        onClick={() => onToggle(weekNumber)}
        className="w-full min-h-[54px] px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex items-center justify-center w-8 h-8 rounded-xl font-mono text-xs font-black border shrink-0 ${
              isCurrentWeek
                ? 'bg-neon/20 border-neon/60 text-neon'
                : isAllCompleted
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-zinc-900 border-white/10 text-zinc-400'
            }`}
          >
            {isFullyLocked ? <Lock size={13} /> : `W${weekNumber}`}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-zinc-100">Week {weekNumber}</span>
              <span className="text-[10px] font-mono text-zinc-500">• P{phaseNum}</span>

              {isCurrentWeek && (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full bg-neon/15 text-neon border border-neon/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-neon animate-pulse" />
                  <span>Active</span>
                </span>
              )}

              {isAllCompleted && (
                <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1">
                  <CheckCircle2 size={10} /> Done
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              <div className="w-20 h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isAllCompleted ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-neon'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-zinc-400">
                {completedCount}/{days.length} days
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-zinc-400 shrink-0">
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {/* Accordion Body */}
      {isOpen && (
        <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-white/[0.07]">
          {days.map((dayInfo, idx) => (
            <DayListItem key={dayInfo.day} dayInfo={dayInfo} status={statuses[idx]} />
          ))}
        </div>
      )}
    </div>
  );
});
