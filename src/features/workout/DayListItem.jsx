import { memo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, Coffee, Award, Play, ChevronRight } from 'lucide-react';

export const DayListItem = memo(function DayListItem({ dayInfo, status = 'locked' }) {
  if (!dayInfo) return null;

  const isLocked = status === 'locked';
  const isCompleted = status === 'completed';
  const isCurrent = status === 'unlocked';
  const isRest = dayInfo.type === 'rest';
  const isTest = dayInfo.type === 'test';
  const prevDay = Math.max(1, Number(dayInfo.day) - 1);

  const content = (
    <div
      className={`min-h-[58px] rounded-xl p-3 flex items-center justify-between gap-2.5 border transition-colors ${
        isLocked
          ? 'bg-[var(--app-subtle,#F8FAFC)] border-[var(--app-border,#EDF0F5)] opacity-60 cursor-not-allowed select-none'
          : isCompleted
            ? 'bg-[var(--app-surface,#FFFFFF)] border-[var(--app-border,#E8EDF5)] hover:bg-[var(--app-subtle,#F8FAFC)]'
            : 'bg-[#EFF6FF] border-[#0D5BFF]/40 hover:bg-[#DBEAFE]/60'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div
          className={`shrink-0 flex items-center justify-center w-9 h-9 rounded-full ${
            isLocked
              ? 'bg-[var(--app-border,#E8EDF5)] text-[var(--app-text-muted,#9CA3AF)]'
              : isCompleted
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                : 'bg-[#0D5BFF] text-white'
          }`}
        >
          {isLocked ? (
            <Lock size={14} />
          ) : isCompleted ? (
            <CheckCircle2 size={16} />
          ) : isTest ? (
            <Award size={15} />
          ) : isRest ? (
            <Coffee size={15} />
          ) : (
            <Play size={13} fill="currentColor" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                isLocked
                  ? 'text-[var(--app-text-muted,#9CA3AF)]'
                  : isCurrent
                    ? 'text-[#0D5BFF]'
                    : 'text-[var(--app-text,#111827)]'
              }`}
            >
              Day {dayInfo.day}
            </span>
            <span className="text-xs font-semibold text-[var(--app-text,#111827)] truncate min-w-0 flex-1">
              • {dayInfo.title}
            </span>
          </div>

          <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)] mt-0.5 tabular-nums">
            {isLocked
              ? `Complete Day ${prevDay} to unlock`
              : `${dayInfo.estimatedMinutes} min${isCompleted ? ' • Replay anytime' : ''}`}
          </p>
        </div>
      </div>

      <div className="shrink-0 flex items-center gap-1">
        {isCurrent && (
          <span className="text-[11px] font-bold text-[#0D5BFF]">Start</span>
        )}
        {!isLocked && (
          <ChevronRight
            size={16}
            className={isCurrent ? 'text-[#0D5BFF]' : 'text-[var(--app-text-muted,#9CA3AF)]'}
          />
        )}
      </div>
    </div>
  );

  if (isLocked) {
    return (
      <div aria-disabled="true" title={`Complete Day ${prevDay} to unlock`}>
        {content}
      </div>
    );
  }

  return (
    <Link to={`/day/${dayInfo.day}`} className="block">
      {content}
    </Link>
  );
});
