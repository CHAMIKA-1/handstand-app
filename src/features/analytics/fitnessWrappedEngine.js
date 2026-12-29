/**
 * Monthly & All-Time "Fitness Wrapped" Analytics Engine
 * Computes consistency, Strength tonnage (kg), Handstand minutes/PR, and XP summary
 * strictly from real user logs (zero fake/demo data).
 */

import workoutPlan from '../../data/workoutPlan.json';
import { toLocalDateString, calendarDaysBetween } from '../progression/progression';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import { computeUserAchievements } from '../achievements/achievementsEngine';

const DAY_MINUTES_MAP = new Map(
  workoutPlan.map((d) => [Number(d.day), Number(d.estimatedMinutes) || 20])
);

export function getCurrentYearMonth(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatYearMonthLabel(yearMonth) {
  if (!yearMonth || !yearMonth.includes('-')) return 'This Month';
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

function getDateStr(item, keys = ['completed_on', 'workout_date', 'log_date', 'logged_date', 'completed_at', 'created_at']) {
  for (const k of keys) {
    const val = item?.[k];
    if (!val) continue;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(val))) return String(val);
    try {
      return toLocalDateString(val);
    } catch {
      // continue
    }
  }
  return null;
}

function computeLongestRun(sortedUniqueDates) {
  if (!sortedUniqueDates.length) return 0;
  let maxRun = 1;
  let current = 1;
  for (let i = 1; i < sortedUniqueDates.length; i += 1) {
    const gap = calendarDaysBetween(sortedUniqueDates[i - 1], sortedUniqueDates[i]);
    if (gap === 1) {
      current += 1;
      if (current > maxRun) maxRun = current;
    } else if (gap > 1) {
      current = 1;
    }
  }
  return maxRun;
}

function resolveMuscleFocusLabel(cycleDay, dayTitle = '') {
  const title = String(dayTitle || '').toLowerCase();
  if (cycleDay === 1 || title.includes('push')) return 'Push (Chest & Shoulders)';
  if (cycleDay === 2 || title.includes('pull')) return 'Pull (Back & Biceps)';
  if (cycleDay === 3 || title.includes('leg')) return 'Legs & Core';
  return 'Mobility & Recovery';
}

/**
 * Shared helper for live Strength session volume / tonnage calculation.
 */
export function computeLiveStrengthSessionVolume(exercises = [], setsByExercise = {}) {
  let totalVolumeKg = 0;
  let totalReps = 0;
  let bodyweightReps = 0;
  let completedSets = 0;
  let totalSets = 0;

  for (const ex of exercises || []) {
    const sets = setsByExercise?.[ex.id] || [];
    const mult = Number(ex.weightMultiplier) || 1;
    totalSets += sets.length;
    for (const s of sets) {
      if (!s?.completed) continue;
      completedSets += 1;
      const repsVal = Math.max(0, Number(s.reps) || 0);
      const weightVal = Math.max(0, Number(s.weightKg) || 0);
      if (ex.isTimed) continue;
      totalReps += repsVal;
      if (weightVal > 0) {
        totalVolumeKg += repsVal * weightVal * mult;
      } else {
        bodyweightReps += repsVal;
      }
    }
  }

  return {
    totalVolumeKg: Math.round(totalVolumeKg),
    totalReps,
    bodyweightReps,
    completedSets,
    totalSets,
  };
}

export function computeFitnessWrapped({
  scope = 'month', // 'month' | 'all'
  yearMonth = getCurrentYearMonth(),
  progression = {},
  completedDays = [],
  workoutLogs = [],
  strengthLogs = [],
  routineHistory = [],
  holds = [],
  expressLogs = [],
} = {}) {
  const inScope = (dateStr) => {
    if (scope === 'all') return true;
    return Boolean(dateStr && dateStr.startsWith(yearMonth));
  };

  // Group Handstand logs by day_number + date so multiple exercises on one day count as 1 session
  const hsDayMap = new Map();
  for (const log of Array.isArray(workoutLogs) ? workoutLogs : []) {
    const ds = getDateStr(log, ['completed_on', 'completed_at']);
    if (!inScope(ds)) continue;
    const key = `${ds}::${log.day_number || 0}`;
    if (!hsDayMap.has(key)) {
      hsDayMap.set(key, {
        dateStr: ds,
        dayNumber: Number(log.day_number) || 1,
      });
    }
  }

  const scopedStrength = (Array.isArray(strengthLogs) ? strengthLogs : []).filter((s) =>
    inScope(getDateStr(s, ['workout_date', 'completed_at']))
  );
  const scopedExpress = (Array.isArray(expressLogs) ? expressLogs : []).filter((e) =>
    inScope(getDateStr(e, ['completed_on', 'completed_at']))
  );
  const scopedHolds = (Array.isArray(holds) ? holds : []).filter((h) =>
    inScope(getDateStr(h, ['logged_date', 'created_at']))
  );
  const scopedRoutine = (Array.isArray(routineHistory) ? routineHistory : []).filter((r) =>
    inScope(getDateStr(r, ['log_date']))
  );

  // Slide 1: Consistency
  const activeDates = new Set();
  hsDayMap.forEach((v) => {
    if (v.dateStr) activeDates.add(v.dateStr);
  });
  scopedStrength.forEach((s) => {
    const ds = getDateStr(s, ['workout_date', 'completed_at']);
    if (ds) activeDates.add(ds);
  });
  scopedExpress.forEach((e) => {
    const ds = getDateStr(e, ['completed_on', 'completed_at']);
    if (ds) activeDates.add(ds);
  });

  const sortedDates = Array.from(activeDates).sort();
  const handstandSessions = hsDayMap.size;
  const strengthSessions = scopedStrength.length;
  const expressSessions = scopedExpress.length;
  const totalWorkouts = handstandSessions + strengthSessions + expressSessions;
  const longestRun = computeLongestRun(sortedDates);
  const longestStreak =
    scope === 'all'
      ? Math.max(longestRun, Number(progression?.current_streak) || 0)
      : Math.max(longestRun, sortedDates.length > 0 ? Math.min(Number(progression?.current_streak) || 0, 31) : 0);

  const perfectRoutineDays = scopedRoutine.filter(
    (r) => Number(r?.completion_percent) >= 100
  ).length;

  // Slide 2: Iron Volume (Tonnage)
  let totalStrengthSets = 0;
  let totalStrengthReps = 0;
  let totalTonnageKg = 0;
  let bodyweightReps = 0;
  const focusCount = {};

  for (const session of scopedStrength) {
    const focus = resolveMuscleFocusLabel(session.cycle_day, session.day_title);
    focusCount[focus] = (focusCount[focus] || 0) + 1;

    const exercises = Array.isArray(session.exercises_json) ? session.exercises_json : [];
    for (const ex of exercises) {
      const sets = Array.isArray(ex.sets) ? ex.sets : [];
      const mult = Number(ex.weightMultiplier) || 1;
      for (const s of sets) {
        if (!s?.completed) continue;
        totalStrengthSets += 1;
        const repsVal = Math.max(0, Number(s.reps) || 0);
        const weightVal = Math.max(0, Number(s.weightKg) || 0);
        if (ex.isTimed) continue;
        totalStrengthReps += repsVal;
        if (weightVal > 0) {
          totalTonnageKg += repsVal * weightVal * mult;
        } else {
          bodyweightReps += repsVal;
        }
      }
    }
  }

  let topMuscleFocus = 'Ready to Start';
  let topFocusHits = 0;
  Object.entries(focusCount).forEach(([focus, count]) => {
    if (count > topFocusHits) {
      topFocusHits = count;
      topMuscleFocus = focus;
    }
  });

  // Slide 3: Gravity Defied (Handstand)
  const bestHoldSec = scopedHolds.reduce(
    (max, h) => Math.max(max, Number(h?.duration_sec) || 0),
    0
  );
  const allTimeBestHoldSec = (Array.isArray(holds) ? holds : []).reduce(
    (max, h) => Math.max(max, Number(h?.duration_sec) || 0),
    0
  );

  let totalHandstandMinutes = 0;
  hsDayMap.forEach((v) => {
    totalHandstandMinutes += DAY_MINUTES_MAP.get(v.dayNumber) || 20;
  });
  totalHandstandMinutes += expressSessions * 10;

  // Slide 4: Athlete Summary (Always live overall XP, Rank, Badges)
  const unlockedDay = Number(progression?.current_unlocked_day) || 1;
  const currentPhase = Number(progression?.current_phase) || 1;

  const xpState = computeAthleteXpAndRank({
    completedDaysCount: Array.isArray(completedDays) ? completedDays.length : 0,
    strengthLogs,
    routineHistory,
    holds,
    expressLogs,
  });

  const achievements = computeUserAchievements({
    unlockedDay,
    currentPhase,
    completedDaysCount: Array.isArray(completedDays) ? completedDays.length : 0,
    handstandStreak: Number(progression?.current_streak) || 0,
    holds,
    strengthWorkoutLogs: strengthLogs,
    routineHistory,
  });

  return {
    scope,
    periodLabel: scope === 'all' ? 'All-Time Recap' : formatYearMonthLabel(yearMonth),
    isDayOneStarter:
      totalWorkouts === 0 &&
      bestHoldSec === 0 &&
      perfectRoutineDays === 0,
    consistency: {
      totalWorkouts,
      activeDays: activeDates.size,
      longestStreak,
      handstandSessions,
      strengthSessions,
      expressSessions,
      perfectRoutineDays,
    },
    ironVolume: {
      totalStrengthSets,
      totalStrengthReps,
      totalTonnageKg: Math.round(totalTonnageKg),
      bodyweightReps,
      topMuscleFocus,
    },
    gravity: {
      bestHoldSec: Number((bestHoldSec || allTimeBestHoldSec).toFixed(1)),
      scopedBestHoldSec: Number(bestHoldSec.toFixed(1)),
      totalHandstandMinutes,
      currentPhase,
      unlockedDay,
      completedDaysCount: Array.isArray(completedDays) ? completedDays.length : 0,
    },
    summary: {
      totalXp: xpState.totalXp,
      rankTitle: xpState.currentRank.title,
      rankLevel: xpState.currentRank.level,
      rankColor: xpState.currentRank.primaryHex,
      unlockedBadges: achievements.unlockedCount,
      totalBadges: achievements.totalCount,
    },
  };
}
