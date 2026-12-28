/**
 * Weekly Streak Freeze & 10-Min Busy Day Express Workout Engine
 * - Strict per-user LocalStorage scoping (`userId`) + Supabase sync via user_app_profiles & user_progression.
 * - Streak Freeze automatically refreshes to 1 every Monday (ISO-8601 week).
 */

import { getStreakAfterCompletion, toLocalDateString } from '../progression/progression';
import { getUserProgression, saveUserProgression } from '../progression/progressionRepo';

function expressLogsKey(userId) {
  return `handstand_express_logs_v1_${String(userId || 'anonymous')}`;
}

function freezeStateKey(userId) {
  return `handstand_streak_freeze_v1_${String(userId || 'anonymous')}`;
}

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Computes ISO-8601 week key starting on Monday, e.g. "2026-W52".
 */
export function getIsoWeekKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0));
  const dayNum = utc.getUTCDay() || 7; // Mon = 1 ... Sun = 7
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

// --- Express Workout Logs (per user) ---

export function getExpressWorkoutLogs(userId) {
  const storage = getStorage();
  if (!storage || !userId) return [];
  try {
    const raw = storage.getItem(expressLogsKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearExpressAndFreezeLocal(userId) {
  const storage = getStorage();
  if (!storage || !userId) return;
  try {
    storage.removeItem(expressLogsKey(userId));
    storage.removeItem(freezeStateKey(userId));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Records a completed 10-Min Busy Day Express workout:
 * - Saves log entry (+50 XP)
 * - Preserves/increments the user's daily streak & marks last_completed_on = today
 * - NEVER advances or skips current_unlocked_day!
 */
export async function recordExpressWorkout(userId, currentProgression = null) {
  if (!userId) throw new Error('User not authenticated');
  const now = new Date();
  const nowIso = now.toISOString();
  const todayStr = toLocalDateString(now);

  const existing = getExpressWorkoutLogs(userId);
  const entry = {
    id: `express_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId,
    completed_on: todayStr,
    completed_at: nowIso,
    duration_sec: 600,
    xp_awarded: 50,
  };

  const nextLogs = [entry, ...existing].slice(0, 180);
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(expressLogsKey(userId), JSON.stringify(nextLogs));
    } catch {
      // Ignore quota errors
    }
  }

  // Preserve or increment daily streak WITHOUT altering unlockedDay or phase
  const baseProg = currentProgression || (await getUserProgression(userId).catch(() => null)) || {
    current_unlocked_day: 1,
    current_phase: 1,
    current_streak: 0,
    last_completed_on: null,
  };

  const nextStreak = getStreakAfterCompletion(baseProg, todayStr);
  const updatedProg = await saveUserProgression(userId, {
    current_unlocked_day: Number(baseProg.current_unlocked_day) || 1,
    current_phase: Number(baseProg.current_phase) || 1,
    current_streak: nextStreak,
    last_completed_on: todayStr,
  }).catch(() => ({
    ...baseProg,
    current_streak: nextStreak,
    last_completed_on: todayStr,
  }));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('handstand-progression-updated'));
  }

  return {
    entry,
    logs: nextLogs,
    progression: updatedProg,
    xpAwarded: 50,
  };
}

// --- Weekly Streak Freeze (1 Free Freeze / Monday ISO Week) ---

function readLocalFreezeState(userId) {
  const storage = getStorage();
  if (!storage || !userId) return null;
  try {
    const raw = storage.getItem(freezeStateKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalFreezeState(userId, state) {
  const storage = getStorage();
  if (!storage || !userId) return;
  try {
    storage.setItem(freezeStateKey(userId), JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Computes current Weekly Streak Freeze status, automatically resetting to 1 every Monday ISO week.
 */
export function getStreakFreezeState(appProfile, userId, now = new Date()) {
  const currentWeek = getIsoWeekKey(now);
  const todayStr = toLocalDateString(now);
  const local = readLocalFreezeState(userId);

  const profileDates = Array.isArray(appProfile?.frozen_dates) ? appProfile.frozen_dates : [];
  const localDates = Array.isArray(local?.frozen_dates) ? local.frozen_dates : [];
  const frozenDates = Array.from(new Set([...profileDates, ...localDates])).sort();

  const lastFreezeWeek =
    (local?.last_freeze_week === currentWeek ? local.last_freeze_week : null) ||
    appProfile?.last_freeze_week ||
    local?.last_freeze_week ||
    null;

  // Automatically refresh to 1 free freeze every Monday (new ISO week)
  let remaining = 1;
  if (lastFreezeWeek === currentWeek) {
    const localVal =
      typeof local?.streak_freezes_remaining === 'number'
        ? local.streak_freezes_remaining
        : null;
    const profileVal =
      typeof appProfile?.streak_freezes_remaining === 'number'
        ? appProfile.streak_freezes_remaining
        : null;

    if (localVal !== null && profileVal !== null) {
      remaining = Math.min(localVal, profileVal);
    } else if (localVal !== null) {
      remaining = localVal;
    } else if (profileVal !== null) {
      remaining = profileVal;
    } else {
      remaining = 0;
    }
  }

  const isFrozenToday = frozenDates.includes(todayStr);
  if (isFrozenToday) {
    remaining = 0;
  }

  return {
    currentWeek,
    todayStr,
    remaining: Math.max(0, remaining),
    lastFreezeWeek: lastFreezeWeek === currentWeek ? currentWeek : null,
    frozenDates,
    isFrozenToday,
  };
}

/**
 * Activates the user's Weekly Streak Freeze for today:
 * - Consumes 1 weekly freeze (refreshes next Monday)
 * - Records today in frozen_dates
 * - Protects current streak by updating last_completed_on = today (without changing unlockedDay)
 */
export async function activateStreakFreezeForToday({
  userId,
  appProfile,
  updateAppProfile,
  progression,
}) {
  if (!userId) throw new Error('User not authenticated');
  const now = new Date();
  const state = getStreakFreezeState(appProfile, userId, now);

  if (state.isFrozenToday) {
    return { alreadyFrozen: true, state };
  }
  if (state.remaining <= 0) {
    throw new Error('No Streak Freeze remaining this week. Refreshes Monday.');
  }

  const nextFrozenDates = Array.from(new Set([...state.frozenDates, state.todayStr])).slice(-60);
  const nextState = {
    streak_freezes_remaining: 0,
    last_freeze_week: state.currentWeek,
    frozen_dates: nextFrozenDates,
  };

  writeLocalFreezeState(userId, nextState);

  if (typeof updateAppProfile === 'function') {
    await updateAppProfile(nextState);
  }

  // Protect existing Handstand streak so tomorrow's session continues seamlessly
  const baseProg = progression || (await getUserProgression(userId).catch(() => null));
  if (baseProg) {
    const protectedStreak = Math.max(Number(baseProg.current_streak) || 0, 0);
    await saveUserProgression(userId, {
      current_unlocked_day: Number(baseProg.current_unlocked_day) || 1,
      current_phase: Number(baseProg.current_phase) || 1,
      current_streak: protectedStreak,
      last_completed_on: state.todayStr,
    }).catch(() => {});
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('handstand-progression-updated'));
  }

  return {
    alreadyFrozen: false,
    state: {
      ...state,
      remaining: 0,
      lastFreezeWeek: state.currentWeek,
      frozenDates: nextFrozenDates,
      isFrozenToday: true,
    },
  };
}
