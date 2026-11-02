import { ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import { DayListItem } from './DayListItem';
import { getDayStatus } from '../progression/progression';

export function WeekAccordion({
  weekNumber,
  days = [],
  isOpen = false,
  onToggle,
  progression,
  phaseTestResults = [],
}) {
  const completedCount = days.filter(
    (d) => getDayStatus(d.day, progression, new Date(), { phaseTestResults }) === 'completed'
  ).length;

  const isAllCompleted = completedCount === days.length && days.length > 0;
  const isCurrentWeek = days.some(
    (d) => getDayStatus(d.day, progression, new Date(), { phaseTestResults }) === 'unlocked'
  );

  return (
    <div
      className={`rounded-2xl border transition-all overflow-hidden ${
        isCurrentWeek
          ? 'bg-zinc-900/90 border-neon/30 shadow-[0_0_15px_rgba(57,255,20,0.05)]'
          : 'bg-zinc-900/60 border-zinc-800/80'
      }`}
    >
      {/* Accordion Header */}
      <button
        type="button"
        onClick={() => onToggle(weekNumber)}
        className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-left hover:bg-zinc-800/40 active:bg-zinc-800/60 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-zinc-800 font-mono text-xs font-bold text-zinc-200">
            W{weekNumber}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-zinc-100">
                Week {weekNumber}
              </span>
              {isCurrentWeek && (
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-neon/10 text-neon border border-neon/20">
                  Current
                </span>
              )}
              {isAllCompleted && (
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 flex items-center gap-1">
                  <CheckCircle2 size={10} /> Done
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              {completedCount} of {days.length} days completed
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-zinc-400">
          <span className="text-xs font-mono">
            {completedCount}/{days.length}
          </span>
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {/* Accordion Body */}
      {isOpen && (
        <div className="px-3 pb-3 pt-1 space-y-2 border-t border-zinc-800/60">
          {days.map((dayInfo) => {
            const status = getDayStatus(dayInfo.day, progression, new Date(), {
              phaseTestResults,
            });
            return (
              <DayListItem
                key={dayInfo.day}
                dayInfo={dayInfo}
                status={status}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
