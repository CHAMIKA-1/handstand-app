import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Target, Trophy } from 'lucide-react';
import { UserAvatar } from '../../components/profile/AthleteAvatars';
import { AthleteRankPill } from '../../components/profile/AthleteRankCard';
import { StreakFreezePill } from '../../components/gamification/StreakFreezeModal';
import { toLocalDateString } from '../progression/progression';
import { useLanguage } from '../i18n/LanguageContext';

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getTimeGreetingKey(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'greeting.morning';
  if (hour < 17) return 'greeting.afternoon';
  return 'greeting.evening';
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
  expressLogs = [],
  xpState = null,
  freezeState = null,
  onOpenLeaderboard,
  onOpenFreeze,
}) {
  const { t } = useLanguage();
  const now = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toLocalDateString(now), [now]);
  const greeting = t(getTimeGreetingKey(now));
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

  return (
    <div className="pro-card rounded-2xl p-3.5 space-y-3 border-white/12">
      {/* Top Greeting Row */}
      <div className="flex items-start justify-between gap-2.5">
        <Link to="/profile" className="flex items-center gap-2.5 min-w-0 group">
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
            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
              <h2 className="text-base font-black text-zinc-50 truncate leading-tight">
                {firstName}
              </h2>
              {xpState?.currentRank && (
                <AthleteRankPill rank={xpState.currentRank} compact />
              )}
            </div>
            {appProfile?.fitness_goal && (
              <p className="text-[10px] text-cyan-300/90 flex items-center gap-1 truncate mt-0.5">
                <Target size={10} strokeWidth={2} className="shrink-0" />
                <span className="truncate">{appProfile.fitness_goal}</span>
              </p>
            )}
          </div>
        </Link>

        {/* Right Controls: Leaderboard Trophy + Active Streak Pill */}
        <div className="shrink-0 flex items-center gap-1.5">
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              aria-label={t('greeting.leaderboard')}
              title={t('greeting.leaderboard')}
              className="w-8 h-8 rounded-xl bg-amber-500/14 border border-amber-400/40 text-amber-300 hover:bg-amber-500/24 hover:border-amber-300 flex items-center justify-center transition-all active:scale-95 shadow-[0_0_12px_rgba(245,158,11,0.18)]"
            >
              <Trophy size={14} strokeWidth={2.2} />
            </button>
          )}

          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-orange-500/12 border border-orange-500/30 text-orange-300 tabular-nums">
            <Flame size={14} strokeWidth={2} className="text-orange-400 fill-orange-400/80" />
            <span className="text-xs font-mono font-extrabold">{streak}d</span>
          </div>
        </div>
      </div>

      {/* Weekly Streak Freeze Quick Pill Row */}
      {freezeState && onOpenFreeze && (
        <div className="flex items-center justify-between gap-2">
          <StreakFreezePill freezeState={freezeState} onClick={onOpenFreeze} compact />
          {xpState && (
            <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
              {xpState.totalXp.toLocaleString()} XP
            </span>
          )}
        </div>
      )}

      {/* Mon–Sun Weekly Activity Strip */}
      <div className="pt-2.5 border-t border-white/[0.08] space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
          <span className="uppercase tracking-wider">{t('greeting.thisWeek')}</span>
          <span className="tabular-nums text-zinc-300 font-semibold">
            {t('greeting.daysActive', { count: trainedThisWeek })}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const isTrained = trainedDateSet.has(day.dateStr);
            const isFrozen = !isTrained && frozenDateSet.has(day.dateStr);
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
                      : isFrozen
                        ? 'bg-sky-400 shadow-[0_0_8px_#38BDF8]'
                        : isToday
                          ? 'border border-cyan-400/70 bg-cyan-400/20'
                          : 'bg-zinc-800'
                  }`}
                  title={
                    isTrained
                      ? `${day.label}: Trained`
                      : isFrozen
                        ? `${day.label}: Streak Freeze Protected`
                        : `${day.label}: Rest / Not yet logged`
                  }
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
