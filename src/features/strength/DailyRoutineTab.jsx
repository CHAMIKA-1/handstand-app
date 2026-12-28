import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Dumbbell,
  Flame,
  Moon,
  Sparkles,
  Sun,
  Utensils,
} from 'lucide-react';
import { getRoutineScheduleForDate } from './strengthData';
import { InlineBlockTimer } from './StrengthTimerControls';

function getLiveMinutes(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes();
}

function getCategoryIcon(category) {
  switch (category) {
    case 'diet':
      return Utensils;
    case 'strength':
      return Dumbbell;
    case 'mind':
      return Sparkles;
    case 'recovery':
      return Moon;
    default:
      return Sun;
  }
}

export function DailyRoutineTab({
  todayLog,
  streak = 0,
  onToggleItem,
  onJumpToStrength,
}) {
  const navigate = useNavigate();
  const [nowDate, setNowDate] = useState(() => new Date());

  // Refresh live clock every 30s so NOW / UP NEXT highlight & midnight date rollover stay live
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowDate(new Date());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const schedule = useMemo(() => getRoutineScheduleForDate(nowDate), [nowDate]);
  const completedMap = todayLog?.completed_items || {};

  const { doneCount, totalCount, percent } = useMemo(() => {
    const total = schedule.items.length || 1;
    const done = schedule.items.filter((item) => Boolean(completedMap[item.id])).length;
    return {
      doneCount: done,
      totalCount: total,
      percent: Math.round((done / total) * 100),
    };
  }, [schedule.items, completedMap]);

  // Determine active NOW block or UP NEXT block based on local device time
  const highlightInfo = useMemo(() => {
    const nowMin = getLiveMinutes(nowDate);
    const activeItem = schedule.items.find(
      (item) => nowMin >= item.startMin && nowMin < item.endMin
    );
    if (activeItem) {
      return { id: activeItem.id, badge: 'NOW' };
    }
    const nextItem = schedule.items.find((item) => item.startMin > nowMin);
    if (nextItem) {
      return { id: nextItem.id, badge: 'UP NEXT' };
    }
    const lastItem = schedule.items[schedule.items.length - 1];
    return lastItem ? { id: lastItem.id, badge: 'WIND DOWN' } : { id: null, badge: '' };
  }, [nowDate, schedule.items]);

  // SVG completion ring geometry
  const ringSize = 86;
  const strokeWidth = 7;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percent / 100) * circumference;

  const formattedDate = nowDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const formattedTime = nowDate.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="space-y-4">
      {/* Top Completion Ring + Streak + Mode Hero Card */}
      <div className="strength-card rounded-2xl p-4 border border-cyan-500/30 flex items-center gap-4">
        {/* Glowing SVG Progress Ring */}
        <div className="relative w-[86px] h-[86px] shrink-0 flex items-center justify-center">
          <svg width={ringSize} height={ringSize} className="-rotate-90">
            <defs>
              <linearGradient id="routineRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F97316" />
                <stop offset="50%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke="url(#routineRingGrad)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 0.5s ease',
                filter: 'drop-shadow(0 0 8px rgba(6,182,212,0.55))',
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-mono font-black text-zinc-50 leading-none">
              {percent}%
            </span>
            <span className="text-[9px] font-mono text-zinc-400 mt-0.5">
              {doneCount}/{totalCount}
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                schedule.isWeekend
                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                  : 'bg-amber-500/15 border-amber-500/45 text-amber-300'
              }`}
            >
              <Calendar size={10} />
              <span>
                {schedule.isWeekend ? 'Weekend Mode — 8:00 AM Wake' : 'Weekday Mode'}
              </span>
            </span>
          </div>

          <div>
            <h2 className="text-sm font-extrabold text-zinc-50 leading-tight">
              Daily Habits &amp; Bulk Diet Timeline
            </h2>
            <p className="text-[11px] font-mono text-zinc-400 mt-0.5 flex items-center gap-1.5">
              <Clock size={11} className="text-cyan-400" />
              <span>
                {formattedDate} • {formattedTime}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#090F18] border border-amber-500/30 text-[11px] font-mono font-bold text-[#F59E0B]">
              <Flame size={12} />
              <span>{streak}d Streak</span>
            </span>
            <span className="text-[10px] text-zinc-500">Resets daily at midnight</span>
          </div>
        </div>
      </div>

      {/* Live Timeline Checklist */}
      <div className="relative space-y-2.5">
        {schedule.items.map((item) => {
          const isChecked = Boolean(completedMap[item.id]);
          const isHighlighted = highlightInfo.id === item.id;
          const Icon = getCategoryIcon(item.category);

          return (
            <div
              key={item.id}
              className={`strength-card rounded-2xl p-3.5 border transition-all ${
                isHighlighted
                  ? 'border-cyan-400/75 shadow-[0_0_24px_rgba(6,182,212,0.22)] ring-1 ring-amber-400/30'
                  : isChecked
                    ? 'border-amber-500/35 bg-[#0E1622]/75'
                    : 'border-white/10'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* 1-Tap Check Button */}
                <button
                  type="button"
                  onClick={() => onToggleItem?.(item.id)}
                  aria-label={`Toggle ${item.title}`}
                  className={`mt-0.5 w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 transition-all active:scale-90 ${
                    isChecked
                      ? 'bg-gradient-to-br from-[#F97316] to-[#F59E0B] border-amber-300 text-zinc-950 shadow-[0_0_14px_rgba(245,158,11,0.5)] set-check-pop'
                      : 'bg-zinc-900/90 border-white/20 text-zinc-500 hover:border-cyan-400/60'
                  }`}
                >
                  {isChecked ? <Check size={15} strokeWidth={3} /> : <Icon size={13} />}
                </button>

                {/* Content */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-bold text-cyan-300">
                      {item.timeLabel}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isHighlighted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/25 to-cyan-500/25 border border-cyan-400/60 text-[9px] font-mono font-black uppercase tracking-wider text-amber-200 animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
                          <span>{highlightInfo.badge}</span>
                        </span>
                      )}
                      {item.isStrengthSession && isChecked && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[9px] font-mono font-bold text-emerald-300">
                          LOGGED ✓
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleItem?.(item.id)}
                    className="text-left w-full"
                  >
                    <h3
                      className={`text-sm font-bold leading-snug transition-colors ${
                        isChecked ? 'text-zinc-400 line-through decoration-amber-400/60' : 'text-zinc-100'
                      }`}
                    >
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                      {item.subtitle}
                    </p>
                  </button>

                  {/* Quick Jump Actions */}
                  {item.actionLink && (
                    <div className="pt-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(item.actionLink.to)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-xs font-bold hover:bg-emerald-500/25 transition-all"
                      >
                        <span>{item.actionLink.label}</span>
                      </button>
                    </div>
                  )}

                  {item.isStrengthSession && !isChecked && onJumpToStrength && (
                    <div className="pt-1.5">
                      <button
                        type="button"
                        onClick={onJumpToStrength}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-300 text-xs font-bold hover:bg-amber-500/25 transition-all"
                      >
                        <span>Open Strength Workout</span>
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  )}

                  {/* Inline Routine Countdown Timers (5m Meditation / 6m Face Exercise) */}
                  {Array.isArray(item.timers) && item.timers.length > 0 && (
                    <div
                      className={`pt-2 grid gap-2 ${
                        item.timers.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {item.timers.map((t) => (
                        <InlineBlockTimer
                          key={t.id}
                          title={t.label}
                          durationSeconds={t.seconds}
                          accent={t.tone === 'calm' ? 'cyan' : 'amber'}
                          tone={t.tone}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
