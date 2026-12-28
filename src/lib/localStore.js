/**
 * LocalStorage Data Store
 * Provides persistent storage for profiles, progression, workout logs, and phase tests
 * when Supabase is unconfigured or unreachable.
 */

const LOCAL_MODE_FLAG = 'handstand_local_mode_active';
const PROFILES_KEY = 'handstand_local_profiles';
const PROGRESSION_KEY = 'handstand_local_progression';
const WORKOUT_LOGS_KEY = 'handstand_local_workout_logs';
const PHASE_TESTS_KEY = 'handstand_local_phase_test_results';
const BODY_METRICS_KEY = 'handstand_local_body_metrics';
const WORKOUT_CHECKINS_KEY = 'handstand_local_workout_checkins';
const FREESTANDING_HOLDS_KEY = 'handstand_local_freestanding_holds';
const WORKOUT_SESSIONS_KEY = 'handstand_local_workout_sessions';
const LOCAL_USERS_KEY = 'handstand_local_auth_users';

const memoryStore = new Map();

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return {
    getItem: (key) => memoryStore.get(key) || null,
    setItem: (key, val) => memoryStore.set(key, String(val)),
    removeItem: (key) => memoryStore.delete(key),
  };
}

function readJSON(key, fallback = {}) {
  try {
    const raw = getStorage().getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, data) {
  try {
    getStorage().setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn(`Failed writing ${key} to local storage:`, err);
  }
}

export function isLocalModeEnabled() {
  return getStorage().getItem(LOCAL_MODE_FLAG) === 'true';
}

export function setLocalModeEnabled(enabled) {
  if (enabled) {
    getStorage().setItem(LOCAL_MODE_FLAG, 'true');
  } else {
    getStorage().removeItem(LOCAL_MODE_FLAG);
  }
}

// --- Profiles ---
export function getLocalProfile(userId) {
  if (!userId) return null;
  const profiles = readJSON(PROFILES_KEY, {});
  return profiles[userId] || null;
}

export function saveLocalProfile(userId, updates = {}) {
  if (!userId) return null;
  const profiles = readJSON(PROFILES_KEY, {});
  const existing = profiles[userId] || { id: userId };
  const updated = {
    ...existing,
    ...updates,
    id: userId,
    updated_at: new Date().toISOString(),
  };
  profiles[userId] = updated;
  writeJSON(PROFILES_KEY, profiles);
  return updated;
}

// --- User Progression (per-user scoped key + synced snapshot map for Admin) ---
function userProgressionKey(userId) {
  return `handstand_progression_v2_${String(userId || 'anonymous')}`;
}

function userCompletedDaysKey(userId) {
  return `handstand_completed_days_v2_${String(userId || 'anonymous')}`;
}

export function getLocalProgression(userId) {
  if (!userId) return null;
  const scoped = readJSON(userProgressionKey(userId), null);
  if (scoped && typeof scoped === 'object') {
    return scoped;
  }
  const store = readJSON(PROGRESSION_KEY, {});
  return (
    store[userId] || {
      user_id: userId,
      current_unlocked_day: 1,
      current_phase: 1,
      current_streak: 0,
      last_completed_on: null,
    }
  );
}

export function saveLocalProgression(userId, data = {}) {
  if (!userId) return null;
  const payload = {
    user_id: userId,
    current_unlocked_day: Number(data.current_unlocked_day) || 1,
    current_phase: Number(data.current_phase) || 1,
    current_streak: Number(data.current_streak) || 0,
    last_completed_on: data.last_completed_on || null,
  };
  writeJSON(userProgressionKey(userId), payload);
  const store = readJSON(PROGRESSION_KEY, {});
  store[userId] = payload;
  writeJSON(PROGRESSION_KEY, store);
  return payload;
}

export function getLocalCompletedDays(userId) {
  if (!userId) return [];
  const list = readJSON(userCompletedDaysKey(userId), []);
  return Array.isArray(list) ? list.map(Number).filter((n) => n >= 1 && n <= 182) : [];
}

export function saveLocalCompletedDays(userId, days = []) {
  if (!userId) return [];
  const unique = Array.from(
    new Set((days || []).map(Number).filter((n) => n >= 1 && n <= 182))
  ).sort((a, b) => a - b);
  writeJSON(userCompletedDaysKey(userId), unique);
  return unique;
}

/**
 * Safely resets ONLY the 6-Month Handstand progression data for this userId back to Day 1.
 * NEVER touches Strength Cycle, Daily Routine, Bulk Progress, or Admin settings.
 */
export function resetLocalHandstandProgression(userId) {
  if (!userId) return null;
  const resetPayload = saveLocalProgression(userId, {
    current_unlocked_day: 1,
    current_phase: 1,
    current_streak: 0,
    last_completed_on: null,
  });
  saveLocalCompletedDays(userId, []);

  // Remove only this user's Handstand logs, sessions, and phase tests
  const logs = readJSON(WORKOUT_LOGS_KEY, []);
  writeJSON(WORKOUT_LOGS_KEY, logs.filter((l) => l.user_id !== userId));

  const sessions = readJSON(WORKOUT_SESSIONS_KEY, []);
  writeJSON(WORKOUT_SESSIONS_KEY, sessions.filter((s) => s.user_id !== userId));

  const tests = readJSON(PHASE_TESTS_KEY, []);
  writeJSON(PHASE_TESTS_KEY, tests.filter((t) => t.user_id !== userId));

  // Clear per-user Handstand set drafts if present
  try {
    const storage = getStorage();
    const prefix = `handstand_day_draft_v1_${userId}_`;
    if (typeof storage.length === 'number' && typeof storage.key === 'function') {
      const toRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(prefix)) toRemove.push(k);
      }
      toRemove.forEach((k) => storage.removeItem(k));
    }
  } catch {
    // Ignore storage iteration errors
  }

  return resetPayload;
}

/**
 * Full Fresh Start local wipe for a single userId:
 * Clears BOTH Handstand (progression, logs, sessions, tests, check-ins, holds, body metrics)
 * AND Strength / Daily Routine / Bulk Progress local keys while keeping auth session & profile intact.
 */
export function resetLocalAllUserData(userId) {
  if (!userId) return null;
  const resetProg = resetLocalHandstandProgression(userId);

  const checkins = readJSON(WORKOUT_CHECKINS_KEY, []);
  writeJSON(WORKOUT_CHECKINS_KEY, checkins.filter((c) => c.user_id !== userId));

  const holds = readJSON(FREESTANDING_HOLDS_KEY, []);
  writeJSON(FREESTANDING_HOLDS_KEY, holds.filter((h) => h.user_id !== userId));

  const metrics = readJSON(BODY_METRICS_KEY, []);
  writeJSON(BODY_METRICS_KEY, metrics.filter((m) => m.user_id !== userId));

  // Clear all per-user Strength, Routine, and Bulk Progress LocalStorage keys
  try {
    const storage = getStorage();
    const uid = String(userId);
    if (typeof storage.length === 'number' && typeof storage.key === 'function') {
      const toRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (
          k &&
          ((k.startsWith('strength_') && k.includes(uid)) ||
            k === `handstand_express_logs_v1_${uid}` ||
            k === `handstand_streak_freeze_v1_${uid}` ||
            k === `handstand_leaderboard_self_v1_${uid}`)
        ) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => storage.removeItem(k));
    }

    // Clean any legacy v1 map entries for this userId
    [
      'strength_cycle_state_v1',
      'strength_workout_logs_v1',
      'strength_daily_routine_logs_v1',
      'strength_body_weight_logs_v1',
      'strength_workout_draft_v1',
      'strength_pending_sync_v1',
    ].forEach((legacyKey) => {
      const obj = readJSON(legacyKey, null);
      if (obj && typeof obj === 'object') {
        let changed = false;
        Object.keys(obj).forEach((entryKey) => {
          if (entryKey === uid || entryKey.startsWith(`${uid}::`)) {
            delete obj[entryKey];
            changed = true;
          }
        });
        if (changed) writeJSON(legacyKey, obj);
      }
    });
  } catch {
    // Ignore storage iteration errors
  }

  return resetProg;
}

// --- Workout Logs ---
export function recordLocalWorkoutLog(userId, { dayNumber, exerciseId, completedAt, completedOn }) {
  if (!userId) return null;
  const logs = readJSON(WORKOUT_LOGS_KEY, []);
  const entry = {
    user_id: userId,
    day_number: Number(dayNumber),
    exercise_id: String(exerciseId),
    completed_at: completedAt || new Date().toISOString(),
    completed_on: completedOn || new Date().toISOString().split('T')[0],
  };

  const existingIdx = logs.findIndex(
    (l) => l.user_id === userId && l.day_number === entry.day_number && l.exercise_id === entry.exercise_id
  );

  if (existingIdx >= 0) {
    logs[existingIdx] = entry;
  } else {
    logs.push(entry);
  }
  writeJSON(WORKOUT_LOGS_KEY, logs);
  return entry;
}

export function getLocalWorkoutLogs(userId, dayNumber = null) {
  if (!userId) return [];
  const logs = readJSON(WORKOUT_LOGS_KEY, []);
  return logs
    .filter((l) => l.user_id === userId && (dayNumber === null || l.day_number === Number(dayNumber)))
    .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));
}

// --- Phase Test Results ---
export function recordLocalPhaseTestResult(userId, { phase, testId, value, passed, takenAt }) {
  if (!userId) return null;
  const tests = readJSON(PHASE_TESTS_KEY, []);
  const entry = {
    id: 'test_' + Date.now(),
    user_id: userId,
    phase: Number(phase),
    test_id: String(testId),
    value: Number(value),
    passed: Boolean(passed),
    taken_at: takenAt || new Date().toISOString(),
  };
  tests.push(entry);
  writeJSON(PHASE_TESTS_KEY, tests);
  return entry;
}

export function getLocalPhaseTestResults(userId, phase = null) {
  if (!userId) return [];
  const tests = readJSON(PHASE_TESTS_KEY, []);
  return tests
    .filter((t) => t.user_id === userId && (phase === null || t.phase === Number(phase)))
    .sort((a, b) => new Date(b.taken_at) - new Date(a.taken_at));
}

// --- Body Metrics ---
export function recordLocalBodyMetric(userId, { weight_kg, measured_on }) {
  if (!userId) return null;
  const metrics = readJSON(BODY_METRICS_KEY, []);
  const entry = {
    id: 'bm_' + Date.now(),
    user_id: userId,
    weight_kg: Number(weight_kg),
    measured_on: measured_on || new Date().toISOString().split('T')[0],
  };
  metrics.push(entry);
  writeJSON(BODY_METRICS_KEY, metrics);
  return entry;
}

// --- Post-Workout Check-ins & Wrist Log ---
export function recordLocalWorkoutCheckin(
  userId,
  { dayNumber, sessionDate, difficulty, wristComfort, note = '', createdAt }
) {
  if (!userId) return null;
  const list = readJSON(WORKOUT_CHECKINS_KEY, []);
  const nowIso = createdAt || new Date().toISOString();
  const entry = {
    id: 'checkin_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    user_id: userId,
    day_number: Number(dayNumber) || 1,
    session_date: sessionDate || nowIso.split('T')[0],
    difficulty: String(difficulty || 'Just Right'),
    wrist_comfort: String(wristComfort || 'No Pain'),
    note: String(note || '').trim().slice(0, 240),
    created_at: nowIso,
    updated_at: nowIso,
  };
  list.push(entry);
  writeJSON(WORKOUT_CHECKINS_KEY, list);
  return entry;
}

export function getLocalWorkoutCheckins(userId, limit = 30) {
  if (!userId) return [];
  const list = readJSON(WORKOUT_CHECKINS_KEY, []);
  return list
    .filter((item) => item.user_id === userId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, Math.max(1, limit));
}

// --- Freestanding Handstand Holds ---
export function recordLocalFreestandingHold(
  userId,
  { durationMs, durationSec, loggedDate, createdAt }
) {
  if (!userId) return null;
  const list = readJSON(FREESTANDING_HOLDS_KEY, []);
  const nowIso = createdAt || new Date().toISOString();
  const safeMs = Math.max(0, Math.round(Number(durationMs) || (Number(durationSec) || 0) * 1000));
  const safeSec =
    durationSec !== undefined && durationSec !== null
      ? Number(Number(durationSec).toFixed(1))
      : Number((safeMs / 1000).toFixed(1));

  const entry = {
    id: 'hold_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    user_id: userId,
    duration_ms: safeMs,
    duration_sec: safeSec,
    logged_date: loggedDate || nowIso.split('T')[0],
    created_at: nowIso,
  };
  list.push(entry);
  writeJSON(FREESTANDING_HOLDS_KEY, list);
  return entry;
}

export function getLocalFreestandingHolds(userId) {
  if (!userId) return [];
  const list = readJSON(FREESTANDING_HOLDS_KEY, []);
  return list
    .filter((item) => item.user_id === userId)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

// --- Workout Sessions ---
export function recordLocalWorkoutSession(
  userId,
  { dayNumber, phase = 1, exerciseIds = [], blocksCompleted = 0, streakAfter = 1, completedAt, completedOn }
) {
  if (!userId) return null;
  const sessions = readJSON(WORKOUT_SESSIONS_KEY, []);
  const nowIso = completedAt || new Date().toISOString();
  const entry = {
    id: 'ws_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    user_id: userId,
    day_number: Number(dayNumber) || 1,
    phase: Number(phase) || 1,
    exercise_ids: Array.isArray(exerciseIds) ? exerciseIds : [],
    blocks_completed: Number(blocksCompleted) || 0,
    streak_after: Number(streakAfter) || 1,
    completed_at: nowIso,
    completed_on: completedOn || nowIso.split('T')[0],
  };

  const existingIdx = sessions.findIndex(
    (s) => s.user_id === userId && s.day_number === entry.day_number
  );
  if (existingIdx >= 0) sessions[existingIdx] = entry;
  else sessions.push(entry);

  writeJSON(WORKOUT_SESSIONS_KEY, sessions);
  return entry;
}

export function getLocalWorkoutSessions(userId) {
  if (!userId) return [];
  const sessions = readJSON(WORKOUT_SESSIONS_KEY, []);
  return sessions
    .filter((s) => s.user_id === userId)
    .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));
}

export function getLocalAdminSnapshot() {
  return {
    users: readJSON(LOCAL_USERS_KEY, []),
    profiles: Object.values(readJSON(PROFILES_KEY, {})),
    progressions: Object.values(readJSON(PROGRESSION_KEY, {})),
    sessions: readJSON(WORKOUT_SESSIONS_KEY, []),
    logs: readJSON(WORKOUT_LOGS_KEY, []),
    checkins: readJSON(WORKOUT_CHECKINS_KEY, []),
    holds: readJSON(FREESTANDING_HOLDS_KEY, []),
    metrics: readJSON(BODY_METRICS_KEY, []),
  };
}
