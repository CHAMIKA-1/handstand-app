/**
 * Dynamically computes all 8 Achievement Badges from real user telemetry.
 * Zero hardcoded unlocks — starts 0/8 for brand-new or reset accounts.
 */

export function computeUserAchievements({
  unlockedDay = 1,
  currentPhase = 1,
  completedDaysCount = 0,
  handstandStreak = 0,
  holds = [],
  strengthWorkoutLogs = [],
  routineHistory = [],
}) {
  const totalHandstandWorkouts = Math.max(0, Number(completedDaysCount) || 0);
  const totalStrengthWorkouts = Array.isArray(strengthWorkoutLogs) ? strengthWorkoutLogs.length : 0;
  const totalWorkouts = totalHandstandWorkouts + totalStrengthWorkouts;

  const bestHoldSec = Array.isArray(holds) && holds.length > 0
    ? Math.max(...holds.map((h) => Number(h.duration_sec) || 0))
    : 0;

  const completedCycleDays = new Set(
    (strengthWorkoutLogs || [])
      .map((l) => Number(l.cycle_day))
      .filter((d) => d >= 1 && d <= 4)
  );

  const hasPerfectRoutineDay = (routineHistory || []).some(
    (r) => Number(r.completion_percent) >= 100
  );
  const maxRoutinePct = (routineHistory || []).reduce(
    (max, r) => Math.max(max, Number(r.completion_percent) || 0),
    0
  );

  const badges = [
    {
      id: 'first-step',
      title: 'First Step',
      requirement: 'Complete 1 workout',
      iconName: 'zap',
      accent: 'emerald',
      current: Math.min(1, totalWorkouts),
      target: 1,
      progressLabel: `${Math.min(1, totalWorkouts)}/1`,
      unlocked: totalWorkouts >= 1,
    },
    {
      id: 'week-warrior',
      title: 'Week Warrior',
      requirement: 'Reach a 7-day streak',
      iconName: 'flame',
      accent: 'orange',
      current: Math.min(7, Number(handstandStreak) || 0),
      target: 7,
      progressLabel: `${Math.min(7, Number(handstandStreak) || 0)}/7d`,
      unlocked: (Number(handstandStreak) || 0) >= 7,
    },
    {
      id: 'iron-cycle',
      title: 'Iron Cycle',
      requirement: 'Finish all 4 Strength cycle days',
      iconName: 'dumbbell',
      accent: 'amber',
      current: completedCycleDays.size,
      target: 4,
      progressLabel: `${completedCycleDays.size}/4 days`,
      unlocked: completedCycleDays.size >= 4,
    },
    {
      id: 'phase-1-finisher',
      title: 'Phase 1 Finisher',
      requirement: 'Unlock Day 28',
      iconName: 'target',
      accent: 'cyan',
      current: Math.min(28, Number(unlockedDay) || 1),
      target: 28,
      progressLabel: `Day ${Math.min(28, Number(unlockedDay) || 1)}/28`,
      unlocked: (Number(unlockedDay) || 1) >= 28,
    },
    {
      id: 'balance-seeker',
      title: 'Balance Seeker',
      requirement: 'Log a 10s+ Freestanding Hold',
      iconName: 'timer',
      accent: 'sky',
      current: Math.min(10, Math.floor(bestHoldSec)),
      target: 10,
      progressLabel: `${bestHoldSec.toFixed(1)}s / 10s`,
      unlocked: bestHoldSec >= 10,
    },
    {
      id: 'habit-master',
      title: 'Habit Master',
      requirement: 'Hit 100% Daily Routine in a day',
      iconName: 'check',
      accent: 'teal',
      current: Math.min(100, maxRoutinePct),
      target: 100,
      progressLabel: `${Math.min(100, maxRoutinePct)}%`,
      unlocked: hasPerfectRoutineDay,
    },
    {
      id: 'consistency-king',
      title: 'Consistency King',
      requirement: 'Log 30 total workouts',
      iconName: 'trophy',
      accent: 'violet',
      current: Math.min(30, totalWorkouts),
      target: 30,
      progressLabel: `${Math.min(30, totalWorkouts)}/30`,
      unlocked: totalWorkouts >= 30,
    },
    {
      id: 'handstand-pro',
      title: 'Handstand Pro',
      requirement: '60s+ Hold or Reach Phase 6',
      iconName: 'crown',
      accent: 'magenta',
      current: Number(currentPhase) >= 6 ? 60 : Math.min(60, Math.floor(bestHoldSec)),
      target: 60,
      progressLabel: Number(currentPhase) >= 6 ? 'Phase 6' : `${bestHoldSec.toFixed(1)}s / 60s`,
      unlocked: bestHoldSec >= 60 || Number(currentPhase) >= 6,
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  return { badges, unlockedCount, totalCount: badges.length };
}
