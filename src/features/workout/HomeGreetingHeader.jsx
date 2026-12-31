import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Check, Shield } from 'lucide-react';
import { toLocalDateString } from '../progression/progression';
import { useLanguage } from '../i18n/LanguageContext';

const WEEKDAY_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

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
      dayNum: d.getDate(),
      dateStr: toLocalDateString(d),
    };
  });
}

export function HomeGreetingHeader({
  appProfile,
  workoutLogs = [],
  strengthLogs = [],
  expressLogs = [],
  xpState = null,
  freezeState = null,
  onOpenFreeze,
}) {
  const { t } = useLanguage();
  const now = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toLocalDateString(now), [now]);
  const firstName = String(appProfile?.display_name || 'Athlete').trim().split(/\s+/)[0];

  const trainedDateSet = useMemo(() => {
    const set = new Set();
    for (const log of workoutLogs || []) {
      const ds =
        log?.completed_on || (log?.completed_at ? toLocalDateString(log.completed_at) : null);
      if (ds) set.add(ds);
    }
    for (const sLog of strengthLogs || []) {
      const ds =
        sLog?.workout_date || (sLog?.completed_at ? toLocalDateString(sLog.completed_at) : null);
      if (ds) set.add(ds);
    }
    for (const eLog of expressLogs || []) {
      const ds =
        eLog?.completed_on || (eLog?.completed_at ? toLocalDateString(eLog.completed_at) : null);
      if (ds) set.add(ds);
    }
    return set;
  }, [workoutLogs, strengthLogs, expressLogs]);

  const frozenDateSet = useMemo(() => {
    return new Set(Array.isArray(freezeState?.frozenDates) ? freezeState.frozenDates : []);
  }, [freezeState?.frozenDates]);

  const weekDays = useMemo(() => getCurrentWeekDates(now), [now]);
  const trainedThisWeek = weekDays.filter((d) => trainedDateSet.has(d.dateStr)).length;
  const rankSubtitle = xpState?.currentRank
    ? `Hi ${firstName} • Lv.${xpState.currentRank.level} ${xpState.currentRank.title}`
    : `Hi ${firstName}`;

  const hasFreezeBadge = Boolean(
    freezeState &&
      onOpenFreeze &&
      (freezeState.remaining > 0 || freezeState.activeToday)
  );

  return (
    <section className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#EDF0F5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
      {/* Top Row: Weekly Goal + Greeting/Rank | X/7 + Compact Freeze Badge */}
      <div className="flex items-start justify-between gap-3">
        <Link to="/profile" className="min-w-0 group">
          <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
            {t('v8.weeklyGoal')}
          </h2>
          <p className="text-xs font-medium text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5 group-hover:text-[#0D5BFF] transition-colors">
            {rankSubtitle}
          </p>
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          {hasFreezeBadge && (
            <button
              type="button"
              onClick={onOpenFreeze}
              className="h-7 px-2.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] text-[11px] font-bold inline-flex items-center gap-1 transition-colors hover:bg-[#DBEAFE]"
            >
              <Shield size={11} strokeWidth={2.2} />
              <span>{freezeState.activeToday ? t('greeting.freezeProtected') : `${freezeState.remaining}`}</span>
            </button>
          )}
          <span className="text-base font-extrabold text-[#0D5BFF] tabular-nums">
            {trainedThisWeek}/7
          </span>
        </div>
      </div>

      {/* Clean 7-Day Calendar Strip (MON–SUN + Actual Date Numbers) */}
      <div className="grid grid-cols-7 gap-1 pt-0.5">
        {weekDays.map((day) => {
          const isTrained = trainedDateSet.has(day.dateStr);
          const isFrozen = !isTrained && frozenDateSet.has(day.dateStr);
          const isToday = day.dateStr === todayStr;

          return (
            <div
              key={day.dateStr}
              className="flex flex-col items-center gap-1.5"
              title={
                isTrained
                  ? `${day.label} ${day.dayNum}: Trained`
                  : isFrozen
                    ? `${day.label} ${day.dayNum}: Streak Freeze Protected`
                    : `${day.label} ${day.dayNum}`
              }
            >
              <span
                className={`text-[10px] font-bold tracking-wide ${
                  isToday
                    ? 'text-[#0D5BFF]'
                    : 'text-[var(--app-text-muted,#9CA3AF)]'
                }`}
              >
                {day.label}
              </span>

              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs tabular-nums transition-colors ${
                  isTrained
                    ? 'bg-[#0D5BFF] text-white font-bold'
                    : isFrozen
                      ? 'bg-[#EFF6FF] border border-[#93C5FD] text-[#0D5BFF] font-bold'
                      : isToday
                        ? 'border-2 border-[#0D5BFF] bg-[#EFF6FF] text-[#0D5BFF] font-extrabold'
                        : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-muted,#9CA3AF)] font-semibold'
                }`}
              >
                {isTrained ? <Check size={15} strokeWidth={2.8} /> : day.dayNum}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
