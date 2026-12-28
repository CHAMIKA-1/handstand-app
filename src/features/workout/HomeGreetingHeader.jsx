import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Target } from 'lucide-react';
import { UserAvatar } from '../../components/profile/AthleteAvatars';
import { toLocalDateString } from '../progression/progression';

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getCurrentWeekDates(now = new Date()) {
  const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(now.getDate() + mondayOffset);

  return WEEKDAY_LABELS.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    return {
      label,
      dateStr: toLocalDateString(d),
    };
  });
}

export function HomeGreetingHeader({
  appProfile,
  streak = 0,
  workoutLogs = [],
  strengthLogs = [],
}) {
  const now = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toLocalDateString(now), [now]);
  const greeting = getTimeGreeting(now);
  const firstName = String(appProfile?.display_name || 'Athlete').trim().split(/\s+/)[0];

  const trainedDateSet = useMemo(() => {
    const set = new Set();
    for (const log of workoutLogs || []) {
      const ds = log?.completed_on || (log?.completed_at ? toLocalDateString(log.completed_at) : null);
      if (ds) set.add(ds);
    }
    for (const sLog of strengthLogs || []) {
      const ds = sLog?.workout_date || (sLog?.completed_at ? toLocalDateString(sLog.completed_at) : null);
      if (ds) set.add(ds);
    }
    return set;
  }, [workoutLogs, strengthLogs]);

  const weekDays = useMemo(() => getCurrentWeekDates(now), [now]);
  const trainedThisWeek = weekDays.filter((d) => trainedDateSet.has(d.dateStr)).length;

  return (
    <div className="pro-card rounded-2xl p-3.5 space-y-3 border-white/12">
      {/* Top Greeting Row */}
      <div className="flex items-center justify-between gap-3">
        <Link to="/profile" className="flex items-center gap-3 min-w-0 group">
          <UserAvatar
            avatarUrl={appProfile?.avatar_url}
            avatarPreset={appProfile?.avatar_preset}
            displayName={appProfile?.display_name}
            size={44}
            className="group-hover:scale-105 transition-transform"
          />
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-zinc-400 leading-none">
              {greeting},
            </p>
            <h2 className="text-base font-black text-zinc-50 truncate mt-0.5 leading-tight">
              {firstName}
            </h2>
            {appProfile?.fitness_goal && (
              <p className="text-[10px] text-cyan-300/90 flex items-center gap-1 truncate mt-0.5">
                <Target size={10} strokeWidth={2} className="shrink-0" />
                <span className="truncate">{appProfile.fitness_goal}</span>
              </p>
            )}
          </div>
        </Link>

        {/* Active Streak Pill */}
        <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-orange-500/12 border border-orange-500/30 text-orange-300 tabular-nums">
          <Flame size={14} strokeWidth={2} className="text-orange-400 fill-orange-400/80" />
          <span className="text-xs font-mono font-extrabold">{streak}d</span>
        </div>
      </div>

      {/* Mon–Sun Weekly Activity Strip */}
      <div className="pt-2.5 border-t border-white/[0.08] space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
          <span className="uppercase tracking-wider">This Week</span>
          <span className="tabular-nums text-zinc-300 font-semibold">
            {trainedThisWeek}/7 days active
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const isTrained = trainedDateSet.has(day.dateStr);
            const isToday = day.dateStr === todayStr;

            return (
              <div
                key={day.dateStr}
                className={`rounded-xl py-1.5 flex flex-col items-center justify-center gap-1 border transition-all ${
                  isToday
                    ? 'bg-white/[0.06] border-[var(--accent-border,rgba(57,255,20,0.45))]'
                    : 'bg-[#070C14]/70 border-white/[0.06]'
                }`}
              >
                <span
                  className={`text-[9px] font-mono uppercase ${
                    isToday ? 'text-zinc-100 font-bold' : 'text-zinc-500'
                  }`}
                >
                  {day.label}
                </span>
                <span
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    isTrained
                      ? 'bg-[var(--accent-primary,#39FF14)] shadow-[0_0_8px_var(--accent-primary,#39FF14)]'
                      : isToday
                        ? 'border border-cyan-400/70 bg-cyan-400/20'
                        : 'bg-zinc-800'
                  }`}
                  title={isTrained ? `${day.label}: Trained` : `${day.label}: Rest / Not yet logged`}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
