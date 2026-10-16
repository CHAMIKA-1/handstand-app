import phases from '../../data/phases.json';
import workoutPlan from '../../data/workoutPlan.json';

export const PROGRESSION_CONFIG = {
  TOTAL_DAYS: 182,
  REQUIRE_NEXT_LOCAL_DAY: true,
  RETEST_COOLDOWN_HOURS: 48,
  STREAK_MAX_GAP_DAYS: 2,
};

export function toLocalDateString(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Invalid date provided to toLocalDateString');
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calendarDaysBetween(dateStrA, dateStrB) {
  if (!dateStrA || !dateStrB) return 0;
  const [y1, m1, d1] = dateStrA.split('-').map(Number);
  const [y2, m2, d2] = dateStrB.split('-').map(Number);
  const utcA = Date.UTC(y1, m1 - 1, d1, 12, 0, 0);
  const utcB = Date.UTC(y2, m2 - 1, d2, 12, 0, 0);
  return Math.round((utcB - utcA) / (24 * 60 * 60 * 1000));
}

export function getDayInfo(dayNumber) {
  const day = Number(dayNumber);
  return workoutPlan.find(d => d.day === day) || null;
}

export function getDayType(dayNumber) {
  const info = getDayInfo(dayNumber);
  return info ? info.type : 'training';
}

export function getPhaseForDay(dayNumber) {
  const day = Number(dayNumber);
  const foundPhase = phases.find(p => day >= p.startDay && day <= p.endDay);
  if (foundPhase) return foundPhase.phase;
  const info = getDayInfo(day);
  return info ? info.phase : 1;
}

export function isRestDay(dayNumber) {
  return getDayType(dayNumber) === 'rest';
}

export function isTestDay(dayNumber) {
  return getDayType(dayNumber) === 'test';
}

export function isPhasePassed(phaseNumber, phaseTestResults = []) {
  const pNum = Number(phaseNumber);
  const phaseDef = phases.find(p => p.phase === pNum);
  if (!phaseDef || !phaseDef.tests?.length) return true;

  const results = Array.isArray(phaseTestResults) ? phaseTestResults : [];
  return phaseDef.tests.every(requiredTest =>
    results.some(r =>
      Number(r.phase) === pNum &&
      (r.test_id === requiredTest.id || r.test_id === requiredTest.exerciseId) &&
      Boolean(r.passed)
    )
  );
}

export function isPhaseUnlocked(phaseNumber, phaseTestResults = [], progression = null) {
  const pNum = Number(phaseNumber);
  if (pNum <= 1) return true;

  let results = phaseTestResults;
  if (phaseTestResults && !Array.isArray(phaseTestResults) && typeof phaseTestResults === 'object') {
    progression = phaseTestResults;
    results = progression.phaseTestResults || progression.phase_test_results || [];
  }

  if (progression && Number(progression.current_phase) >= pNum) {
    return true;
  }

  for (let p = 1; p < pNum; p++) {
    if (!isPhasePassed(p, results)) return false;
  }
  return true;
}

export function canRetestPhase(phaseNumber, phaseTestResults = [], now = new Date()) {
  const pNum = Number(phaseNumber);
  const nowMs = (now instanceof Date ? now : new Date(now)).getTime();

  let results = phaseTestResults;
  if (phaseTestResults && !Array.isArray(phaseTestResults) && typeof phaseTestResults === 'object') {
    results = phaseTestResults.phaseTestResults || phaseTestResults.phase_test_results || [];
  }

  const failedAttempts = (Array.isArray(results) ? results : [])
    .filter(r => Number(r.phase) === pNum && r.passed === false && r.taken_at)
    .map(r => new Date(r.taken_at).getTime())
    .filter(t => !Number.isNaN(t));

  if (failedAttempts.length === 0) return true;

  const latestFailureMs = Math.max(...failedAttempts);
  const cooldownMs = PROGRESSION_CONFIG.RETEST_COOLDOWN_HOURS * 60 * 60 * 1000;
  return (nowMs - latestFailureMs) >= cooldownMs;
}

export function getStreakAfterCompletion(progression, completionDate = new Date()) {
  const currentStreak = Number(progression?.current_streak) || 0;
  const lastCompletedOn = progression?.last_completed_on;
  const targetDateStr = toLocalDateString(completionDate);

  if (!lastCompletedOn) return 1;

  const gap = calendarDaysBetween(lastCompletedOn, targetDateStr);
  if (gap === 0) return Math.max(1, currentStreak);
  if (gap > 0 && gap <= PROGRESSION_CONFIG.STREAK_MAX_GAP_DAYS) return currentStreak + 1;
  return 1;
}

export function canStartDay(day, progression, now = new Date(), options = {}) {
  const dayNum = Number(day);
  if (dayNum < 1 || dayNum > PROGRESSION_CONFIG.TOTAL_DAYS) return false;

  const currentUnlockedDay = Number(progression?.current_unlocked_day) || 1;
  const lastCompletedOn = progression?.last_completed_on || null;
  const todayStr = toLocalDateString(now);
  const phaseTestResults = options.phaseTestResults || progression?.phaseTestResults || progression?.phase_test_results || [];
  const requireNextLocalDay = options.requireNextLocalDay ?? PROGRESSION_CONFIG.REQUIRE_NEXT_LOCAL_DAY;

  const dayPhase = getPhaseForDay(dayNum);
  if (dayPhase > 1 && !isPhaseUnlocked(dayPhase, phaseTestResults, progression)) return false;
  if (dayNum > currentUnlockedDay) return false;
  if (dayNum < currentUnlockedDay) return true;
  if (requireNextLocalDay && lastCompletedOn && lastCompletedOn === todayStr) return false;

  return true;
}

export function getDayStatus(day, progression, now = new Date(), options = {}) {
  const dayNum = Number(day);
  if (dayNum < 1 || dayNum > PROGRESSION_CONFIG.TOTAL_DAYS) return 'locked';

  const phaseTestResults = Array.isArray(options)
    ? options
    : (options.phaseTestResults || progression?.phaseTestResults || progression?.phase_test_results || []);
  const requireNextLocalDay = options.requireNextLocalDay ?? PROGRESSION_CONFIG.REQUIRE_NEXT_LOCAL_DAY;

  const currentUnlockedDay = Number(progression?.current_unlocked_day) || 1;
  const lastCompletedOn = progression?.last_completed_on || null;
  const todayStr = toLocalDateString(now);

  const dayPhase = getPhaseForDay(dayNum);
  if (dayPhase > 1 && !isPhaseUnlocked(dayPhase, phaseTestResults, progression)) return 'locked';
  if (dayNum < currentUnlockedDay) return 'completed';
  if (dayNum === currentUnlockedDay) {
    if (requireNextLocalDay && lastCompletedOn && lastCompletedOn === todayStr) return 'locked';
    return 'unlocked';
  }

  return 'locked';
}

export function completeDay(day, progression, now = new Date(), options = {}) {
  const dayNum = Number(day);
  const currentUnlocked = Number(progression?.current_unlocked_day) || 1;
  const currentPhase = Number(progression?.current_phase) || 1;
  const todayStr = toLocalDateString(now);
  const phaseTestResults = options.phaseTestResults || progression?.phaseTestResults || progression?.phase_test_results || [];

  const newStreak = getStreakAfterCompletion(progression, todayStr);
  let newUnlockedDay = currentUnlocked;

  if (dayNum === currentUnlocked) {
    const candidateNextDay = dayNum + 1;
    if (candidateNextDay <= PROGRESSION_CONFIG.TOTAL_DAYS) {
      const candidatePhase = getPhaseForDay(candidateNextDay);
      if (candidatePhase > currentPhase) {
        if (isPhaseUnlocked(candidatePhase, phaseTestResults, progression)) {
          newUnlockedDay = candidateNextDay;
        } else {
          newUnlockedDay = dayNum; // Phase gate locked
        }
      } else {
        newUnlockedDay = candidateNextDay;
      }
    }
  } else if (dayNum < currentUnlocked) {
    newUnlockedDay = currentUnlocked; // Replay never lowers current_unlocked_day
  }

  const newPhase = Math.max(currentPhase, getPhaseForDay(newUnlockedDay));

  return {
    ...progression,
    current_unlocked_day: newUnlockedDay,
    current_phase: newPhase,
    current_streak: newStreak,
    last_completed_on: todayStr,
  };
}
