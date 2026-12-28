/**
 * Athlete XP & Rank Level Engine
 * Computes XP strictly from real user activity (zero fake/seed values):
 *   - Handstand completed day: +100 XP
 *   - Strength session completed: +100 XP
 *   - Daily Routine 100% completed day: +40 XP
 *   - Freestanding Hold PR: +5 XP per second of best hold
 *   - 10-Min Express workout completed: +50 XP
 */

export const ATHLETE_RANKS = [
  {
    level: 1,
    id: 'gravity_rookie',
    title: 'Gravity Rookie',
    minXp: 0,
    maxXp: 299,
    iconName: 'Zap',
    gradient: 'from-sky-400 to-cyan-400',
    primaryHex: '#38BDF8',
    badgeClass: 'bg-sky-500/15 border-sky-400/45 text-sky-300',
    glowRgba: 'rgba(56, 189, 248, 0.32)',
  },
  {
    level: 2,
    id: 'core_seeker',
    title: 'Core Seeker',
    minXp: 300,
    maxXp: 799,
    iconName: 'Shield',
    gradient: 'from-emerald-400 to-[#39FF14]',
    primaryHex: '#39FF14',
    badgeClass: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300',
    glowRgba: 'rgba(57, 255, 20, 0.32)',
  },
  {
    level: 3,
    id: 'wall_walker',
    title: 'Wall Walker',
    minXp: 800,
    maxXp: 1599,
    iconName: 'Mountain',
    gradient: 'from-cyan-400 to-blue-500',
    primaryHex: '#06B6D4',
    badgeClass: 'bg-cyan-500/15 border-cyan-400/45 text-cyan-300',
    glowRgba: 'rgba(6, 182, 212, 0.35)',
  },
  {
    level: 4,
    id: 'iron_athlete',
    title: 'Iron Athlete',
    minXp: 1600,
    maxXp: 2999,
    iconName: 'Dumbbell',
    gradient: 'from-orange-500 to-amber-400',
    primaryHex: '#F59E0B',
    badgeClass: 'bg-amber-500/15 border-amber-400/45 text-amber-300',
    glowRgba: 'rgba(245, 158, 11, 0.35)',
  },
  {
    level: 5,
    id: 'sky_balancer',
    title: 'Sky Balancer',
    minXp: 3000,
    maxXp: 4999,
    iconName: 'Sparkles',
    gradient: 'from-violet-500 to-fuchsia-500',
    primaryHex: '#A855F7',
    badgeClass: 'bg-violet-500/15 border-violet-400/45 text-violet-300',
    glowRgba: 'rgba(168, 85, 247, 0.38)',
  },
  {
    level: 6,
    id: 'gravity_master',
    title: 'Gravity Master',
    minXp: 5000,
    maxXp: Infinity,
    iconName: 'Crown',
    gradient: 'from-amber-300 via-yellow-400 to-orange-500',
    primaryHex: '#FACC15',
    badgeClass: 'bg-yellow-500/18 border-yellow-400/55 text-yellow-200',
    glowRgba: 'rgba(250, 204, 21, 0.42)',
  },
];

export const XP_RULES = {
  HANDSTAND_DAY: 100,
  STRENGTH_SESSION: 100,
  ROUTINE_PERFECT_DAY: 40,
  HOLD_PR_PER_SEC: 5,
  EXPRESS_WORKOUT: 50,
};

export function getRankForXp(totalXp = 0) {
  const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let currentIdx = 0;
  for (let i = 0; i < ATHLETE_RANKS.length; i += 1) {
    if (safeXp >= ATHLETE_RANKS[i].minXp) {
      currentIdx = i;
    }
  }
  const currentRank = ATHLETE_RANKS[currentIdx];
  const nextRank = ATHLETE_RANKS[currentIdx + 1] || null;

  if (!nextRank) {
    return {
      totalXp: safeXp,
      currentRank,
      nextRank: null,
      progressPct: 100,
      xpToNext: 0,
      xpIntoTier: safeXp - currentRank.minXp,
      tierSpan: 0,
    };
  }

  const tierSpan = Math.max(1, nextRank.minXp - currentRank.minXp);
  const xpIntoTier = Math.max(0, safeXp - currentRank.minXp);
  const progressPct = Math.min(100, Math.round((xpIntoTier / tierSpan) * 100));
  const xpToNext = Math.max(0, nextRank.minXp - safeXp);

  return {
    totalXp: safeXp,
    currentRank,
    nextRank,
    progressPct,
    xpToNext,
    xpIntoTier,
    tierSpan,
  };
}

export function computeAthleteXpAndRank({
  completedDaysCount = 0,
  strengthLogs = [],
  routineHistory = [],
  holds = [],
  expressLogs = [],
} = {}) {
  const hsDays = Math.max(0, Number(completedDaysCount) || 0);
  const strengthCount = Array.isArray(strengthLogs) ? strengthLogs.length : 0;

  const perfectRoutineDates = new Set();
  for (const row of Array.isArray(routineHistory) ? routineHistory : []) {
    if (Number(row?.completion_percent) >= 100 && row?.log_date) {
      perfectRoutineDates.add(row.log_date);
    }
  }
  const perfectRoutineCount = perfectRoutineDates.size;

  const bestHoldSeconds = (Array.isArray(holds) ? holds : []).reduce(
    (max, h) => Math.max(max, Number(h?.duration_sec) || 0),
    0
  );
  const expressCount = Array.isArray(expressLogs) ? expressLogs.length : 0;

  const breakdown = {
    handstandXp: hsDays * XP_RULES.HANDSTAND_DAY,
    strengthXp: strengthCount * XP_RULES.STRENGTH_SESSION,
    routineXp: perfectRoutineCount * XP_RULES.ROUTINE_PERFECT_DAY,
    holdPrXp: Math.floor(bestHoldSeconds) * XP_RULES.HOLD_PR_PER_SEC,
    expressXp: expressCount * XP_RULES.EXPRESS_WORKOUT,
  };

  const totalXp =
    breakdown.handstandXp +
    breakdown.strengthXp +
    breakdown.routineXp +
    breakdown.holdPrXp +
    breakdown.expressXp;

  const rankState = getRankForXp(totalXp);

  return {
    ...rankState,
    breakdown,
    counts: {
      handstandDays: hsDays,
      strengthSessions: strengthCount,
      perfectRoutineDays: perfectRoutineCount,
      bestHoldSeconds,
      expressWorkouts: expressCount,
      totalWorkouts: hsDays + strengthCount + expressCount,
    },
  };
}
