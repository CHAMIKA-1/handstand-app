import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  ChevronDown,
  ChevronUp,
  Award,
  ArrowRight,
  Calendar,
} from 'lucide-react';

export function RoadmapPhaseCard({
  phaseDef,
  status, // 'completed' | 'current' | 'locked'
  phaseDays,
  completedDaysCount,
  passedTest,
  checkinsByDay,
}) {
  const [expanded, setExpanded] = useState(status === 'current');
  const [selectedDay, setSelectedDay] = useState(null);

  const totalPhaseDays = phaseDays.length || 1;
  const pct = Math.min(100, Math.round((completedDaysCount / totalPhaseDays) * 100));
  const startWeek = Math.floor((phaseDef.startDay - 1) / 7) + 1;
  const endWeek = Math.ceil(phaseDef.endDay / 7);

  const isCurrent = status === 'current';
  const isCompleted = status === 'completed';
  const isLocked = status === 'locked';

  const completedList = phaseDays.filter((d) => d.isCompleted);

  return (
    <div
      className={`cv-list-item rounded-2xl bg-[var(--app-surface,#FFFFFF)] border p-4 transition-colors shadow-[0_2px_10px_rgba(15,23,42,0.03)] ${
        isCurrent
          ? 'border-[#0D5BFF]/45'
          : isCompleted
            ? 'border-emerald-200'
            : 'border-[var(--app-border,#E8EDF5)] opacity-75'
      }`}
    >
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 tabular-nums ${
              isCompleted
                ? 'bg-emerald-50 text-[#10B981] border border-emerald-200'
                : isCurrent
                  ? 'bg-[#0D5BFF] text-white'
                  : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-muted,#9CA3AF)]'
            }`}
          >
            {isCompleted ? <CheckCircle2 size={18} /> : phaseDef.phase}
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[var(--app-text,#111827)] flex items-center gap-2 flex-wrap">
              <span className="truncate">{phaseDef.name}</span>
              {isCurrent && (
                <span className="text-[10px] font-bold text-[#0D5BFF] bg-[#EFF6FF] px-2 py-0.5 rounded-full">
                  Active
                </span>
              )}
              {isCompleted && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Done
                </span>
              )}
            </h3>
            <span className="text-xs font-medium text-[var(--app-text-secondary,#6B7280)] tabular-nums">
              {`Weeks ${startWeek}–${endWeek} • Days ${phaseDef.startDay}–${phaseDef.endDay}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-[var(--app-text-secondary,#6B7280)] tabular-nums">
            {`${completedDaysCount}/${totalPhaseDays}d`}
          </span>
          {isLocked ? (
            <Lock size={15} className="text-[var(--app-text-muted,#9CA3AF)]" />
          ) : (
            <button
              type="button"
              onClick={() => setExpanded((p) => !p)}
              aria-label={`Toggle Phase ${phaseDef.phase} days`}
              className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center transition-colors"
            >
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          )}
        </div>
      </div>

      {/* Phase Progress Bar */}
      <div className="mt-3 h-1.5 w-full bg-[var(--app-subtle,#E8EDF5)] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isCompleted ? 'bg-[#10B981]' : 'bg-[#0D5BFF]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Benchmark Target */}
      <div className="mt-3 pt-2.5 border-t border-[var(--app-border,#EDF0F5)] flex items-center justify-between gap-2 text-xs">
        <span className="text-[var(--app-text-secondary,#6B7280)] flex items-center gap-1 shrink-0 font-medium">
          <Award size={13} className="text-[#D97706]" />
          <span>Target:</span>
        </span>
        <span className="font-semibold text-[var(--app-text,#111827)] text-right truncate">
          {phaseDef.tests?.map((t) => t.label).join(' & ') || 'Complete all phase days'}
          {passedTest && <span className="ml-1.5 text-[#10B981] font-bold">✓</span>}
        </span>
      </div>

      {/* Expandable Completed Days & Check-in Inspector */}
      {!isLocked && expanded && (
        <div className="mt-3 pt-3 border-t border-[var(--app-border,#EDF0F5)] space-y-2.5">
          {completedList.length === 0 ? (
            <p className="text-xs text-[var(--app-text-muted,#9CA3AF)]">
              No completed days in this phase yet.
            </p>
          ) : (
            <>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                Tap a completed day to review check-ins or open the session:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {completedList.map((d) => {
                  const hasCheckin = Boolean(checkinsByDay.get(d.day));
                  const active = selectedDay?.day === d.day;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setSelectedDay(active ? null : d)}
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {`D${d.day}${hasCheckin ? ' •' : ''}`}
                    </button>
                  );
                })}
              </div>

              {selectedDay && (
                <div className="bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--app-text,#111827)] flex items-center gap-1.5 min-w-0">
                      <Calendar size={13} className="text-[#0D5BFF] shrink-0" />
                      <span className="whitespace-nowrap shrink-0">{`Day ${selectedDay.day}:`}</span>
                      <span className="truncate">{selectedDay.title}</span>
                    </span>
                    <Link
                      to={`/day/${selectedDay.day}`}
                      className="text-xs text-[#0D5BFF] font-bold inline-flex items-center gap-0.5 shrink-0"
                    >
                      <span>Open</span>
                      <ArrowRight size={12} />
                    </Link>
                  </div>
                  {checkinsByDay.get(selectedDay.day) ? (
                    <div className="text-xs text-[var(--app-text-secondary,#6B7280)] space-y-0.5">
                      <p>
                        Check-in:{' '}
                        <span className="font-semibold text-[var(--app-text,#111827)]">
                          {checkinsByDay.get(selectedDay.day).difficulty} •{' '}
                          {checkinsByDay.get(selectedDay.day).wrist_comfort}
                        </span>
                      </p>
                      {checkinsByDay.get(selectedDay.day).note && (
                        <p className="italic">
                          “{checkinsByDay.get(selectedDay.day).note}”
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--app-text-muted,#9CA3AF)]">
                      No post-workout check-in saved for this day.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
