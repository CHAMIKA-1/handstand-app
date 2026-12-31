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
      className={`cv-list-item rounded-2xl border overflow-hidden transition-colors bg-[var(--app-surface,#FFFFFF)] ${
        isCurrentWeek
          ? 'border-[#0D5BFF]/45 shadow-[0_2px_12px_rgba(13,91,255,0.06)]'
          : 'border-[var(--app-border,#E8EDF5)]'
      }`}
    >
      {/* Accordion Header */}
      <button
        type="button"
        onClick={() => onToggle(weekNumber)}
        className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[var(--app-subtle,#F8FAFC)] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex items-center justify-center w-9 h-9 rounded-xl text-xs font-extrabold shrink-0 tabular-nums ${
              isCurrentWeek
                ? 'bg-[#0D5BFF] text-white'
                : isAllCompleted
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)]'
            }`}
          >
            {isFullyLocked ? <Lock size={14} /> : `W${weekNumber}`}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-[var(--app-text,#111827)]">
                Week {weekNumber}
              </span>
              <span className="text-xs font-medium text-[var(--app-text-muted,#9CA3AF)]">
                Phase {phaseNum}
              </span>

              {isAllCompleted && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 size={10} /> Done
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              <div className="w-20 h-1.5 rounded-full bg-[var(--app-subtle,#E8EDF5)] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isAllCompleted ? 'bg-emerald-500' : 'bg-[#0D5BFF]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                {completedCount}/{days.length} days
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center text-[var(--app-text-muted,#9CA3AF)] shrink-0">
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {/* Accordion Body */}
      {isOpen && (
        <div className="px-3 pb-3 pt-2 space-y-2 border-t border-[var(--app-border,#EDF0F5)]">
          {days.map((dayInfo, idx) => (
            <DayListItem key={dayInfo.day} dayInfo={dayInfo} status={statuses[idx]} />
          ))}
        </div>
      )}
    </div>
  );
});
