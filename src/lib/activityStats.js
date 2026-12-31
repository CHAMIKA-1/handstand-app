import { calendarDaysBetween, toLocalDateString } from '../features/progression/progression';

function extractDateStr(primaryDate, fallbackTimestamp) {
  if (primaryDate && typeof primaryDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(primaryDate)) {
    return primaryDate.slice(0, 10);
  }
  if (fallbackTimestamp) {
    try {
      return toLocalDateString(fallbackTimestamp);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Single Source of Truth for combined training activity across:
 * - Top Header Streak Pill (AppShell)
 * - Home Weekly Goal Strip (HomeGreetingHeader)
 * - Profile 3-Metric Summary (Workouts | Kcal | Minutes) & Monthly Dot Calendar (ProfileScreen)
 */
export function computeUnifiedActivityStats({
  workoutLogs = [],
  strengthLogs = [],
  expressLogs = [],
  completedDays = [],
  progression = null,
  frozenDates = [],
  todayDate = new Date(),
} = {}) {
  const todayStr = toLocalDateString(todayDate);
  const activeDateSet = new Set();
  const frozenDateSet = new Set(Array.isArray(frozenDates) ? frozenDates : []);
  const recentSessions = [];

  // 1. Handstand workout logs
  const hsLogs = Array.isArray(workoutLogs) ? workoutLogs : [];
  const hsDayKeys = new Set();
  for (const l of hsLogs) {
    const ds = extractDateStr(l?.completed_on, l?.completed_at);
    if (ds) activeDateSet.add(ds);
    const key = `${l?.day_number || ''}-${ds || l?.id || ''}`;
    if (!hsDayKeys.has(key)) hsDayKeys.add(key);
    if (ds || l?.completed_at) {
      recentSessions.push({
        id: `hs-${l?.id || l?.day_number || recentSessions.length}-${ds || ''}`,
        title: `Handstand Day ${l?.day_number || ''}`.trim(),
        date: ds || todayStr,
        timeLabel: l?.completed_at
          ? new Date(l.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Completed',
        durationMin: 22,
        kind: 'handstand',
        sortTs: new Date(l?.completed_at || ds || 0).getTime(),
      });
    }
  }

  // Fallback if progression recorded last_completed_on without an entry in workoutLogs
  if (progression?.last_completed_on) {
    const ds = extractDateStr(progression.last_completed_on, null);
    if (ds) activeDateSet.add(ds);
  }

  // 2. Strength workout logs
  const strLogs = Array.isArray(strengthLogs) ? strengthLogs : [];
  for (const l of strLogs) {
    const ds = extractDateStr(l?.workout_date, l?.completed_at);
    if (ds) activeDateSet.add(ds);
    if (ds || l?.completed_at) {
      recentSessions.push({
        id: `str-${l?.id || recentSessions.length}-${ds || ''}`,
        title: l?.day_title || `Strength Cycle Day ${l?.cycle_day || 1}`,
        date: ds || todayStr,
        timeLabel: l?.completed_at
          ? new Date(l.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Completed',
        durationMin: Math.max(10, Number(l?.duration_minutes) || 40),
        kind: 'strength',
        sortTs: new Date(l?.completed_at || ds || 0).getTime(),
      });
    }
  }

  // 3. 10-Min Express logs
  const expLogs = Array.isArray(expressLogs) ? expressLogs : [];
  for (const l of expLogs) {
    const ds = extractDateStr(l?.completed_on, l?.completed_at);
    if (ds) activeDateSet.add(ds);
    if (ds || l?.completed_at) {
      recentSessions.push({
        id: `exp-${l?.id || recentSessions.length}-${ds || ''}`,
        title: '10-Min Express Session',
        date: ds || todayStr,
        timeLabel: l?.completed_at
          ? new Date(l.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Completed',
        durationMin: 10,
        kind: 'express',
        sortTs: new Date(l?.completed_at || ds || 0).getTime(),
      });
    }
  }

  // Compute unified consecutive day streak from combined active + frozen dates
  const streakDatesSet = new Set([...activeDateSet, ...frozenDateSet]);
  const sortedDatesDesc = Array.from(streakDatesSet).sort((a, b) => (a < b ? 1 : -1));

  let computedCurrentStreak = 0;
  if (sortedDatesDesc.length > 0) {
    const newest = sortedDatesDesc[0];
    const gapFromToday = calendarDaysBetween(newest, todayStr);
    // Streak stays alive if latest workout/freeze is today or yesterday (0 or 1 day gap)
    if (gapFromToday >= 0 && gapFromToday <= 1) {
      computedCurrentStreak = 1;
      for (let i = 1; i < sortedDatesDesc.length; i += 1) {
        const diff = calendarDaysBetween(sortedDatesDesc[i], sortedDatesDesc[i - 1]);
        if (diff === 1) {
          computedCurrentStreak += 1;
        } else {
          break;
        }
      }
    }
  }

  // Longest streak across all recorded dates
  const sortedAsc = Array.from(streakDatesSet).sort();
  let computedBestStreak = 0;
  let run = 0;
  for (let i = 0; i < sortedAsc.length; i += 1) {
    if (i === 0) {
      run = 1;
    } else {
      const diff = calendarDaysBetween(sortedAsc[i - 1], sortedAsc[i]);
      run = diff === 1 ? run + 1 : 1;
    }
    if (run > computedBestStreak) computedBestStreak = run;
  }

  const progStreak = Number(progression?.current_streak) || 0;
  const currentStreak =
    computedCurrentStreak > 0
      ? Math.max(computedCurrentStreak, activeDateSet.has(todayStr) ? progStreak : computedCurrentStreak)
      : progStreak;

  const personalBestStreak = Math.max(
    computedBestStreak,
    Number(progression?.longest_streak) || 0,
    currentStreak
  );

  recentSessions.sort((a, b) => b.sortTs - a.sortTs);

  const hsCompletedCount = Math.max(
    Array.isArray(completedDays) ? completedDays.length : 0,
    hsLogs.length
  );
  const strCount = strLogs.length;
  const expCount = expLogs.length;
  const totalWorkouts = Math.max(activeDateSet.size, hsCompletedCount + strCount + expCount);
  const totalKcal = hsCompletedCount * 135 + strCount * 240 + expCount * 85;
  const totalMinutes =
    hsCompletedCount * 22 +
    strLogs.reduce((acc, s) => acc + Math.max(10, Number(s?.duration_minutes) || 40), 0) +
    expCount * 10;

  // Daily training minutes map for the current Mon-Sun Weekly Bar Chart
  const minutesByDate = new Map();
  for (const s of recentSessions) {
    if (!s?.date) continue;
    minutesByDate.set(s.date, (minutesByDate.get(s.date) || 0) + (Number(s.durationMin) || 0));
  }
  const dayOfWeek = todayDate.getDay(); // 0=Sun..6=Sat
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(todayDate);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(todayDate.getDate() + mondayOffset);

  const SHORT_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const weeklyMinutes = SHORT_DAYS.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const ds = toLocalDateString(d);
    const mins = minutesByDate.get(ds) || 0;
    return {
      label,
      dateStr: ds,
      minutes: mins,
      isToday: ds === todayStr,
    };
  });
  const weeklyTotalMinutes = weeklyMinutes.reduce((sum, item) => sum + item.minutes, 0);

  return {
    activeDateSet,
    frozenDateSet,
    trainedToday: activeDateSet.has(todayStr),
    currentStreak,
    personalBestStreak,
    totalWorkouts,
    totalKcal,
    totalMinutes,
    weeklyMinutes,
    weeklyTotalMinutes,
    recentSessions: recentSessions.slice(0, 12),
  };
}
