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
      className={`cv-list-item pro-card rounded-2xl p-4 transition-colors duration-150 ${
        isCurrent
          ? 'border-[#22C55E]/50 shadow-[0_0_20px_rgba(34,197,94,0.12)]'
          : isCompleted
            ? 'border-cyan-500/35'
            : 'opacity-70 border-white/[0.06]'
      }`}
    >
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
              isCompleted
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                : isCurrent
                  ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40'
                  : 'bg-zinc-900 text-zinc-500 border border-white/10'
            }`}
          >
            {isCompleted ? <CheckCircle2 size={18} /> : phaseDef.phase}
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2 flex-wrap">
              <span className="truncate">{phaseDef.name}</span>
              {isCurrent && (
                <span className="text-[10px] uppercase font-bold text-[#22C55E] bg-[#22C55E]/10 px-2 py-0.5 rounded-full border border-[#22C55E]/30">
                  Active
                </span>
              )}
              {isCompleted && (
                <span className="text-[10px] uppercase font-bold text-cyan-300 bg-cyan-950/80 px-2 py-0.5 rounded-full border border-cyan-500/30">
                  Cleared
                </span>
              )}
            </h3>
            <span className="text-[11px] font-mono text-zinc-400">
              {`Weeks ${startWeek}–${endWeek} • Days ${phaseDef.startDay}–${phaseDef.endDay}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono text-zinc-300">
            {`${completedDaysCount}/${totalPhaseDays}d`}
          </span>
          {isLocked ? (
            <Lock size={15} className="text-zinc-500" />
          ) : (
            <button
              type="button"
              onClick={() => setExpanded((p) => !p)}
              aria-label={`Toggle Phase ${phaseDef.phase} days`}
              className="p-1.5 rounded-lg bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white"
            >
              {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          )}
        </div>
      </div>

      {/* Phase Progress Bar */}
      <div className="mt-3 h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            isCompleted ? 'bg-cyan-400' : 'bg-[#22C55E]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Benchmark Target */}
      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-zinc-400 flex items-center gap-1 shrink-0">
          <Award size={12} className="text-amber-400" />
          Target:
        </span>
        <span className="font-mono text-zinc-200 text-right truncate">
          {phaseDef.tests?.map((t) => t.label).join(' & ') || 'Complete all phase days'}
          {passedTest && <span className="ml-1.5 text-[#22C55E] font-bold">✓</span>}
        </span>
      </div>

      {/* Expandable Completed Days & Check-in Inspector */}
      {!isLocked && expanded && (
        <div className="mt-3 pt-3 border-t border-white/10 space-y-2.5">
          {completedList.length === 0 ? (
            <p className="text-[11px] text-zinc-500">
              No completed days in this phase yet.
            </p>
          ) : (
            <>
              <p className="text-[11px] text-zinc-400">
                Inspect a completed day to review check-ins or open the session:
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
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-mono transition-all ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                          : 'bg-[#0A0F14]/80 border-[#22C55E]/35 text-[#22C55E] hover:bg-emerald-950/40'
                      }`}
                    >
                      {`D${d.day}${hasCheckin ? ' ★' : ''}`}
                    </button>
                  );
                })}
              </div>

              {selectedDay && (
                <div className="bg-[#0A0F14]/85 border border-white/10 rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-zinc-100 flex items-center gap-1.5">
                      <Calendar size={12} className="text-cyan-400" />
                      {`Day ${selectedDay.day}: ${selectedDay.title}`}
                    </span>
                    <Link
                      to={`/day/${selectedDay.day}`}
                      className="text-[11px] text-[#22C55E] font-semibold flex items-center gap-0.5 shrink-0"
                    >
                      View <ArrowRight size={11} />
                    </Link>
                  </div>
                  {checkinsByDay.get(selectedDay.day) ? (
                    <div className="text-[11px] text-zinc-300 space-y-0.5">
                      <p>
                        Check-in:{' '}
                        <span className="font-mono text-cyan-300">
                          {checkinsByDay.get(selectedDay.day).difficulty} •{' '}
                          {checkinsByDay.get(selectedDay.day).wrist_comfort}
                        </span>
                      </p>
                      {checkinsByDay.get(selectedDay.day).note && (
                        <p className="text-zinc-400">
                          “{checkinsByDay.get(selectedDay.day).note}”
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-500">No post-workout check-in saved for this day.</p>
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
