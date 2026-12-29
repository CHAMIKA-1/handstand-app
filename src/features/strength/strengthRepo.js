import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { isLocalModeEnabled } from '../../lib/localStore';
import { toLocalDateString, calendarDaysBetween } from '../progression/progression';
import {
  getNextCycleDay,
  getCustomizedRoutineForDate,
  getRoutineScheduleForDate,
} from './strengthData';
import {
  resetStrengthProgressionForUser,
} from './strengthProgressionRepo';

/**
 * Legacy v1 global keys (read-only migration fallback per userId).
 * All active writes use strictly userId-scoped v2 keys so switching accounts
 * on the same device never mixes two users' data.
 */
const LEGACY_KEYS = {
  cycleState: 'strength_cycle_state_v1',
  workoutLogs: 'strength_workout_logs_v1',
  routineLogs: 'strength_daily_routine_logs_v1',
  weightLogs: 'strength_body_weight_logs_v1',
};

function userKey(namespace, userId) {
  const safeId = String(userId || 'anonymous').trim();
  return `strength_${namespace}_v2_${safeId}`;
}

function draftKey(userId, cycleDay) {
  const safeId = String(userId || 'anonymous').trim();
  return `strength_workout_draft_v2_${safeId}_day_${cycleDay}`;
}

const memFallback = new Map();

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return {
    getItem: (k) => memFallback.get(k) ?? null,
    setItem: (k, v) => memFallback.set(k, String(v)),
    removeItem: (k) => memFallback.delete(k),
  };
}

function readJson(key, fallback) {
  try {
    const raw = getStorage().getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    getStorage().setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function removeKey(key) {
  try {
    getStorage().removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function makeUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function canUseSupabase(userId) {
  if (!userId || String(userId).startsWith('local_user_')) return false;
  if (!isSupabaseConfigured || isLocalModeEnabled()) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

function queuePendingSync(userId, item) {
  if (!userId) return;
  const key = userKey('pending_sync', userId);
  const list = readJson(key, []);
  const next = Array.isArray(list) ? [...list, { ...item, queuedAt: new Date().toISOString() }] : [];
  writeJson(key, next.slice(-50));
}

/**
 * Attempt to flush any queued offline writes for this specific user to Supabase.
 */
export async function syncPendingStrengthData(userId) {
  if (!canUseSupabase(userId)) return { synced: 0 };
  const key = userKey('pending_sync', userId);
  const queue = readJson(key, []);
  if (!Array.isArray(queue) || queue.length === 0) return { synced: 0 };

  const remaining = [];
  let synced = 0;

  for (const job of queue) {
    try {
      if (job.type === 'cycle_state') {
        const { error } = await supabase
          .from('strength_cycle_state')
          .upsert({ ...job.payload, user_id: userId }, { onConflict: 'user_id' });
        if (error) throw error;
        synced += 1;
      } else if (job.type === 'workout_log') {
        const { error } = await supabase
          .from('strength_workout_logs')
          .upsert({ ...job.payload, user_id: userId }, { onConflict: 'id' });
        if (error) throw error;
        synced += 1;
      } else if (job.type === 'routine_log') {
        const { error } = await supabase
          .from('daily_routine_logs')
          .upsert({ ...job.payload, user_id: userId }, { onConflict: 'user_id,log_date' });
        if (error) throw error;
        synced += 1;
      } else if (job.type === 'weight_log_upsert') {
        const { error } = await supabase
          .from('body_weight_logs')
          .upsert({ ...job.payload, user_id: userId }, { onConflict: 'id' });
        if (error) throw error;
        synced += 1;
      } else if (job.type === 'weight_log_delete') {
        const { error } = await supabase
          .from('body_weight_logs')
          .delete()
          .eq('id', job.payload.id)
          .eq('user_id', userId);
        if (error) throw error;
        synced += 1;
      } else if (job.type === 'routine_prefs') {
        const { error } = await supabase.auth.updateUser({
          data: { strength_routine_prefs: job.payload },
        });
        if (error) throw error;
        synced += 1;
      }
    } catch {
      remaining.push(job);
    }
  }

  writeJson(key, remaining);
  return { synced, remaining: remaining.length };
}

/* ============================================================================
 * 1. STRENGTH CYCLE STATE (Per-User Scoped)
 * ========================================================================== */

function defaultCycleState(userId) {
  return {
    user_id: userId,
    current_day: 1,
    total_completed_sessions: 0,
    last_completed_at: null,
    updated_at: new Date().toISOString(),
  };
}

export function getLocalCycleState(userId) {
  if (!userId) return defaultCycleState('');
  const scoped = readJson(userKey('cycle_state', userId), null);
  if (scoped) return scoped;

  // Seamless one-time fallback from legacy v1 map for this specific userId only
  const legacyMap = readJson(LEGACY_KEYS.cycleState, {});
  if (legacyMap && legacyMap[userId]) {
    writeJson(userKey('cycle_state', userId), legacyMap[userId]);
    return legacyMap[userId];
  }
  return defaultCycleState(userId);
}

function saveLocalCycleState(userId, state) {
  if (!userId) return;
  writeJson(userKey('cycle_state', userId), { ...state, user_id: userId });
}

export async function fetchStrengthCycleState(userId) {
  if (!userId) return defaultCycleState('');
  const local = getLocalCycleState(userId);

  if (!canUseSupabase(userId)) return local;

  try {
    const { data, error } = await supabase
      .from('strength_cycle_state')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (data) {
      const remoteTime = new Date(data.updated_at || 0).getTime();
      const localTime = new Date(local.updated_at || 0).getTime();
      if (remoteTime >= localTime || local.total_completed_sessions === 0) {
        saveLocalCycleState(userId, data);
        return data;
      }
    }
    return local;
  } catch {
    return local;
  }
}

export async function updateStrengthCycleState(userId, patch) {
  if (!userId) return defaultCycleState('');
  const prev = getLocalCycleState(userId);
  const next = {
    ...prev,
    ...patch,
    user_id: userId,
    updated_at: new Date().toISOString(),
  };
  saveLocalCycleState(userId, next);

  if (!canUseSupabase(userId)) {
    queuePendingSync(userId, { type: 'cycle_state', payload: next });
    return next;
  }

  try {
    const { data, error } = await supabase
      .from('strength_cycle_state')
      .upsert(next, { onConflict: 'user_id' })
      .select()
      .single();
    if (error) throw error;
    if (data) {
      saveLocalCycleState(userId, data);
      return data;
    }
    return next;
  } catch {
    queuePendingSync(userId, { type: 'cycle_state', payload: next });
    return next;
  }
}

/* ============================================================================
 * 2. STRENGTH WORKOUT LOGS & IN-PROGRESS DRAFTS (Per-User Scoped)
 * ========================================================================== */

export function getLocalWorkoutLogs(userId) {
  if (!userId) return [];
  const scoped = readJson(userKey('workout_logs', userId), null);
  if (Array.isArray(scoped)) return scoped;

  const legacyMap = readJson(LEGACY_KEYS.workoutLogs, {});
  if (legacyMap && Array.isArray(legacyMap[userId])) {
    writeJson(userKey('workout_logs', userId), legacyMap[userId]);
    return legacyMap[userId];
  }
  return [];
}

function saveLocalWorkoutLogs(userId, logs) {
  if (!userId) return;
  writeJson(userKey('workout_logs', userId), logs);
}

export async function fetchStrengthWorkoutLogs(userId, limit = 60) {
  if (!userId) return [];
  const local = getLocalWorkoutLogs(userId);

  if (!canUseSupabase(userId)) return local.slice(0, limit);

  try {
    const { data, error } = await supabase
      .from('strength_workout_logs')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    if (Array.isArray(data)) {
      const byId = new Map();
      for (const item of local) byId.set(item.id, item);
      for (const item of data) byId.set(item.id, item);
      const merged = Array.from(byId.values()).sort(
        (a, b) => new Date(b.completed_at || 0) - new Date(a.completed_at || 0)
      );
      saveLocalWorkoutLogs(userId, merged);
      return merged.slice(0, limit);
    }
    return local;
  } catch {
    return local;
  }
}

export async function completeStrengthWorkout(
  userId,
  { cycleDay, dayTitle, exercisesJson, durationMinutes = 45, advanceCycle = true }
) {
  if (!userId) throw new Error('User must be signed in to save a workout.');
  const nowIso = new Date().toISOString();
  const workoutDate = toLocalDateString(nowIso);
  const logEntry = {
    id: makeUuid(),
    user_id: userId,
    workout_date: workoutDate,
    cycle_day: cycleDay,
    day_title: dayTitle,
    exercises_json: exercisesJson,
    duration_minutes: Math.max(1, Math.round(durationMinutes)),
    completed_at: nowIso,
  };

  const existingLogs = getLocalWorkoutLogs(userId);
  const nextLogs = [logEntry, ...existingLogs];
  saveLocalWorkoutLogs(userId, nextLogs);

  if (canUseSupabase(userId)) {
    try {
      const { error } = await supabase.from('strength_workout_logs').insert(logEntry);
      if (error) throw error;
    } catch {
      queuePendingSync(userId, { type: 'workout_log', payload: logEntry });
    }
  } else {
    queuePendingSync(userId, { type: 'workout_log', payload: logEntry });
  }

  const prevState = getLocalCycleState(userId);
  const nextDay = advanceCycle ? getNextCycleDay(cycleDay) : prevState.current_day;
  const nextCycleState = await updateStrengthCycleState(userId, {
    current_day: nextDay,
    total_completed_sessions: (prevState.total_completed_sessions || 0) + 1,
    last_completed_at: nowIso,
  });

  // Auto-check today's 5:00 PM – 6:30 PM Main Strength Workout item in Daily Routine
  const prefs = getLocalRoutinePreferences(userId);
  const routineLog = await toggleRoutineItem(userId, 'main-strength-workout', true, prefs);

  // Persist per-user "Last Time" exercise performance memory (reps & weight)
  saveLastExerciseMemory(userId, exercisesJson, workoutDate);

  clearWorkoutDraft(userId, cycleDay);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('handstand-progression-updated'));
  }

  return {
    log: logEntry,
    cycleState: nextCycleState,
    routineLog,
  };
}

/**
 * Per-user "Last Time" exercise performance memory (`user.id`-scoped LocalStorage).
 */
export function getLocalLastExerciseMemory(userId) {
  if (!userId) return {};
  const data = readJson(userKey('last_perf_v6', userId), {});
  return data && typeof data === 'object' ? data : {};
}

export function saveLastExerciseMemory(userId, exercisesJson = [], workoutDate = '') {
  if (!userId || !Array.isArray(exercisesJson)) return {};
  const current = getLocalLastExerciseMemory(userId);
  const next = { ...current };

  for (const ex of exercisesJson) {
    if (!ex?.id) continue;
    const doneSets = (Array.isArray(ex.sets) ? ex.sets : []).filter((s) => s.completed);
    if (doneSets.length === 0) continue;
    const bestReps = Math.round(
      doneSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0) / doneSets.length
    );
    const maxWeight = Math.max(...doneSets.map((s) => Number(s.weightKg) || 0));
    next[ex.id] = {
      sets: doneSets.length,
      reps: bestReps,
      weightKg: maxWeight,
      isTimed: Boolean(ex.isTimed),
      date: workoutDate || toLocalDateString(),
    };
  }

  writeJson(userKey('last_perf_v6', userId), next);
  return next;
}

export function formatLastPerfBadge(entry) {
  if (!entry) return '';
  if (entry.isTimed) {
    return `Last: ${entry.reps}s × ${entry.sets}`;
  }
  if (Number(entry.weightKg) > 0) {
    const w = Number(entry.weightKg);
    const wStr = Number.isInteger(w) ? String(w) : w.toFixed(1).replace(/\.0$/, '');
    return `Last: ${wStr} kg × ${entry.reps}`;
  }
  return `Last: ${entry.reps} BW × ${entry.sets}`;
}

export function getWorkoutDraft(userId, cycleDay) {
  if (!userId) return null;
  const draft = readJson(draftKey(userId, cycleDay), null);
  if (!draft) return null;
  if (draft.date !== toLocalDateString()) return null;
  return draft.setsByExercise || null;
}

export function saveWorkoutDraft(userId, cycleDay, setsByExercise) {
  if (!userId) return;
  writeJson(draftKey(userId, cycleDay), {
    date: toLocalDateString(),
    setsByExercise,
    updatedAt: new Date().toISOString(),
  });
}

export function clearWorkoutDraft(userId, cycleDay) {
  if (!userId) return;
  removeKey(draftKey(userId, cycleDay));
}

/* ============================================================================
 * 3. PER-USER ROUTINE CUSTOMIZATION PREFERENCES (Hide Defaults + Custom Habits)
 * ========================================================================== */

export function defaultRoutinePreferences() {
  return {
    hiddenIds: [],
    customItems: [],
    updatedAt: null,
  };
}

export function getLocalRoutinePreferences(userId) {
  if (!userId) return defaultRoutinePreferences();
  const saved = readJson(userKey('routine_prefs', userId), null);
  if (!saved || typeof saved !== 'object') return defaultRoutinePreferences();
  return {
    hiddenIds: Array.isArray(saved.hiddenIds) ? saved.hiddenIds : [],
    customItems: Array.isArray(saved.customItems) ? saved.customItems : [],
    updatedAt: saved.updatedAt || null,
  };
}

export async function fetchRoutinePreferences(userId, authUser = null) {
  if (!userId) return defaultRoutinePreferences();
  const local = getLocalRoutinePreferences(userId);

  const remoteMeta = authUser?.user_metadata?.strength_routine_prefs;
  if (remoteMeta && typeof remoteMeta === 'object') {
    const remoteTs = new Date(remoteMeta.updatedAt || 0).getTime();
    const localTs = new Date(local.updatedAt || 0).getTime();
    if (remoteTs >= localTs || !local.updatedAt) {
      const normalized = {
        hiddenIds: Array.isArray(remoteMeta.hiddenIds) ? remoteMeta.hiddenIds : [],
        customItems: Array.isArray(remoteMeta.customItems) ? remoteMeta.customItems : [],
        updatedAt: remoteMeta.updatedAt || new Date().toISOString(),
      };
      writeJson(userKey('routine_prefs', userId), normalized);
      return normalized;
    }
  }

  return local;
}

export async function saveRoutinePreferences(userId, nextPrefs) {
  if (!userId) return defaultRoutinePreferences();
  const normalized = {
    hiddenIds: Array.isArray(nextPrefs?.hiddenIds) ? nextPrefs.hiddenIds : [],
    customItems: Array.isArray(nextPrefs?.customItems) ? nextPrefs.customItems : [],
    updatedAt: new Date().toISOString(),
  };

  writeJson(userKey('routine_prefs', userId), normalized);

  if (canUseSupabase(userId)) {
    try {
      const { error } = await supabase.auth.updateUser({
        data: { strength_routine_prefs: normalized },
      });
      if (error) throw error;
    } catch {
      queuePendingSync(userId, { type: 'routine_prefs', payload: normalized });
    }
  } else {
    queuePendingSync(userId, { type: 'routine_prefs', payload: normalized });
  }

  return normalized;
}

/* ============================================================================
 * 4. DAILY ROUTINE & DIET LOGS (Per-User Scoped)
 * ========================================================================== */

function getLocalRoutineLogsMap(userId) {
  if (!userId) return {};
  const scoped = readJson(userKey('daily_routine_logs', userId), null);
  if (scoped && typeof scoped === 'object') return scoped;

  const legacyMap = readJson(LEGACY_KEYS.routineLogs, {});
  if (legacyMap && legacyMap[userId] && typeof legacyMap[userId] === 'object') {
    writeJson(userKey('daily_routine_logs', userId), legacyMap[userId]);
    return legacyMap[userId];
  }
  return {};
}

function saveLocalRoutineLogsMap(userId, dateMap) {
  if (!userId) return;
  writeJson(userKey('daily_routine_logs', userId), dateMap);
}

export function createEmptyRoutineLog(userId, dateObj = new Date()) {
  const logDate = toLocalDateString(dateObj);
  const { isWeekend } = getRoutineScheduleForDate(dateObj);
  return {
    id: makeUuid(),
    user_id: userId,
    log_date: logDate,
    is_weekend: isWeekend,
    completed_items: {},
    completion_percent: 0,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchDailyRoutineHistory(userId, limit = 45) {
  if (!userId) return { todayLog: createEmptyRoutineLog(''), history: [] };
  const todayDate = toLocalDateString();
  const localMap = getLocalRoutineLogsMap(userId);

  if (canUseSupabase(userId)) {
    try {
      const { data, error } = await supabase
        .from('daily_routine_logs')
        .select('*')
        .eq('user_id', userId)
        .order('log_date', { ascending: false })
        .limit(limit);

      if (error) throw error;
      if (Array.isArray(data)) {
        const merged = { ...localMap };
        for (const row of data) {
          const existing = merged[row.log_date];
          const remoteTs = new Date(row.updated_at || 0).getTime();
          const localTs = new Date(existing?.updated_at || 0).getTime();
          if (!existing || remoteTs >= localTs) {
            merged[row.log_date] = row;
          }
        }
        saveLocalRoutineLogsMap(userId, merged);
      }
    } catch {
      // Fallback gracefully to per-user local storage
    }
  }

  const finalMap = getLocalRoutineLogsMap(userId);
  const todayLog = finalMap[todayDate] || createEmptyRoutineLog(userId, new Date());
  const history = Object.values(finalMap).sort((a, b) =>
    String(b.log_date).localeCompare(String(a.log_date))
  );
  return { todayLog, history };
}

export async function saveTodayRoutineLog(
  userId,
  completedItems,
  dateObj = new Date(),
  prefs = null
) {
  if (!userId) return createEmptyRoutineLog('', dateObj);
  const logDate = toLocalDateString(dateObj);
  const activePrefs = prefs || getLocalRoutinePreferences(userId);
  const { isWeekend, items } = getCustomizedRoutineForDate(dateObj, activePrefs);
  const totalCount = Math.max(1, items.length);
  const doneCount = items.filter((item) => Boolean(completedItems[item.id])).length;
  const completionPercent = Math.round((doneCount / totalCount) * 100);

  const localMap = getLocalRoutineLogsMap(userId);
  const existing = localMap[logDate];
  const record = {
    id: existing?.id || makeUuid(),
    user_id: userId,
    log_date: logDate,
    is_weekend: isWeekend,
    completed_items: completedItems,
    completion_percent: completionPercent,
    updated_at: new Date().toISOString(),
  };

  localMap[logDate] = record;
  saveLocalRoutineLogsMap(userId, localMap);

  if (!canUseSupabase(userId)) {
    queuePendingSync(userId, { type: 'routine_log', payload: record });
    return record;
  }

  try {
    const { data, error } = await supabase
      .from('daily_routine_logs')
      .upsert(record, { onConflict: 'user_id,log_date' })
      .select()
      .single();
    if (error) throw error;
    if (data) {
      localMap[logDate] = data;
      saveLocalRoutineLogsMap(userId, localMap);
      return data;
    }
    return record;
  } catch {
    queuePendingSync(userId, { type: 'routine_log', payload: record });
    return record;
  }
}

export async function toggleRoutineItem(
  userId,
  itemId,
  forceValue = undefined,
  prefs = null
) {
  if (!userId) return createEmptyRoutineLog('');
  const todayDate = toLocalDateString();
  const localMap = getLocalRoutineLogsMap(userId);
  const existing = localMap[todayDate] || createEmptyRoutineLog(userId, new Date());
  const currentMap = { ...(existing.completed_items || {}) };
  const nextVal = forceValue !== undefined ? Boolean(forceValue) : !currentMap[itemId];
  currentMap[itemId] = nextVal;
  return saveTodayRoutineLog(userId, currentMap, new Date(), prefs);
}

export function computeRoutineStreak(history = []) {
  if (!Array.isArray(history) || history.length === 0) return 0;
  const qualifyingDates = history
    .filter((row) => (row.completion_percent || 0) >= 60)
    .map((row) => row.log_date)
    .sort((a, b) => b.localeCompare(a));

  if (qualifyingDates.length === 0) return 0;

  const today = toLocalDateString();
  const firstGap = calendarDaysBetween(qualifyingDates[0], today);
  if (firstGap > 1) return 0;

  let streak = 1;
  for (let i = 1; i < qualifyingDates.length; i += 1) {
    const diff = calendarDaysBetween(qualifyingDates[i], qualifyingDates[i - 1]);
    if (diff === 1) {
      streak += 1;
    } else if (diff > 1) {
      break;
    }
  }
  return streak;
}

/* ============================================================================
 * 5. BODY WEIGHT (BULK) LOGS (Per-User Scoped)
 * ========================================================================== */

export function getLocalBodyWeightLogs(userId) {
  if (!userId) return [];
  const scoped = readJson(userKey('body_weight_logs', userId), null);
  if (Array.isArray(scoped)) return scoped;

  const legacyMap = readJson(LEGACY_KEYS.weightLogs, {});
  if (legacyMap && Array.isArray(legacyMap[userId])) {
    writeJson(userKey('body_weight_logs', userId), legacyMap[userId]);
    return legacyMap[userId];
  }
  return [];
}

function saveLocalBodyWeightLogs(userId, rows) {
  if (!userId) return;
  writeJson(userKey('body_weight_logs', userId), rows);
}

function sortWeightLogsAsc(rows) {
  return [...rows].sort((a, b) => {
    const dateCmp = String(a.log_date || '').localeCompare(String(b.log_date || ''));
    if (dateCmp !== 0) return dateCmp;
    return new Date(a.created_at || 0) - new Date(b.created_at || 0);
  });
}

export async function fetchBodyWeightLogs(userId) {
  if (!userId) return [];
  const local = getLocalBodyWeightLogs(userId);

  if (!canUseSupabase(userId)) return sortWeightLogsAsc(local);

  try {
    const { data, error } = await supabase
      .from('body_weight_logs')
      .select('*')
      .eq('user_id', userId)
      .order('log_date', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) throw error;
    if (Array.isArray(data)) {
      saveLocalBodyWeightLogs(userId, data);
      return sortWeightLogsAsc(data);
    }
    return sortWeightLogsAsc(local);
  } catch {
    return sortWeightLogsAsc(local);
  }
}

export async function addBodyWeightLog(userId, { weightKg, logDate, note = '' }) {
  if (!userId) throw new Error('User must be signed in to log body weight.');
  const numericWeight = Number(Number(weightKg).toFixed(2));
  if (!Number.isFinite(numericWeight) || numericWeight <= 0 || numericWeight >= 500) {
    throw new Error('Please enter a valid body weight in kg.');
  }

  const record = {
    id: makeUuid(),
    user_id: userId,
    log_date: logDate || toLocalDateString(),
    weight_kg: numericWeight,
    note: String(note || '').trim(),
    created_at: new Date().toISOString(),
  };

  const nextLocal = sortWeightLogsAsc([...getLocalBodyWeightLogs(userId), record]);
  saveLocalBodyWeightLogs(userId, nextLocal);

  if (!canUseSupabase(userId)) {
    queuePendingSync(userId, { type: 'weight_log_upsert', payload: record });
    return { record, logs: nextLocal };
  }

  try {
    const { data, error } = await supabase
      .from('body_weight_logs')
      .insert(record)
      .select()
      .single();
    if (error) throw error;
    if (data) {
      const updated = sortWeightLogsAsc(
        nextLocal.map((item) => (item.id === record.id ? data : item))
      );
      saveLocalBodyWeightLogs(userId, updated);
      return { record: data, logs: updated };
    }
    return { record, logs: nextLocal };
  } catch {
    queuePendingSync(userId, { type: 'weight_log_upsert', payload: record });
    return { record, logs: nextLocal };
  }
}

export async function deleteBodyWeightLog(userId, logId) {
  if (!userId) return [];
  const nextLocal = getLocalBodyWeightLogs(userId).filter((r) => r.id !== logId);
  saveLocalBodyWeightLogs(userId, nextLocal);

  if (!canUseSupabase(userId)) {
    queuePendingSync(userId, { type: 'weight_log_delete', payload: { id: logId } });
    return nextLocal;
  }

  try {
    const { error } = await supabase
      .from('body_weight_logs')
      .delete()
      .eq('id', logId)
      .eq('user_id', userId);
    if (error) throw error;
    return nextLocal;
  } catch {
    queuePendingSync(userId, { type: 'weight_log_delete', payload: { id: logId } });
    return nextLocal;
  }
}

/* ============================================================================
 * 6. STRENGTH PERSONAL BESTS EXTRACTOR
 * ========================================================================== */

export function computeStrengthPersonalBests(workoutLogs = []) {
  const bests = {
    pullUps: { label: 'Max Pull-ups / Chin-ups', value: 0, unit: 'reps', date: null },
    pushUps: { label: 'Max Decline Push-ups', value: 0, unit: 'reps', date: null },
    floorPress: { label: 'DB Floor Press Best', value: 0, weight: 0, unit: 'reps', date: null },
    gobletSquat: { label: 'Heavy Goblet Squat', value: 0, weight: 0, unit: 'reps', date: null },
    singleArmRow: { label: 'Heavy Single-Arm Row', value: 0, weight: 0, unit: 'reps', date: null },
    pinchHold: { label: 'Double Plate Pinch', value: 0, unit: 'sec', date: null },
  };

  for (const session of workoutLogs || []) {
    const exercises = Array.isArray(session.exercises_json) ? session.exercises_json : [];
    for (const ex of exercises) {
      const sets = Array.isArray(ex.sets) ? ex.sets : [];
      for (const s of sets) {
        if (!s.completed) continue;
        const reps = Number(s.reps) || 0;
        const weight = Number(s.weightKg) || 0;
        if ((ex.id === 'pullups_chinups' || ex.id === 'pull-ups' || ex.id === 'chin-ups') && reps > bests.pullUps.value) {
          bests.pullUps = { ...bests.pullUps, value: reps, date: session.workout_date };
        } else if ((ex.id === 'decline_pushups' || ex.id === 'push-ups') && reps > bests.pushUps.value) {
          bests.pushUps = { ...bests.pushUps, value: reps, date: session.workout_date };
        } else if (ex.id === 'db_floor_press' || ex.id === 'db-floor-press') {
          const score = reps * Math.max(1, weight);
          const prevScore = bests.floorPress.value * Math.max(1, bests.floorPress.weight);
          if (score > prevScore) {
            bests.floorPress = {
              ...bests.floorPress,
              value: reps,
              weight,
              date: session.workout_date,
            };
          }
        } else if (ex.id === 'heavy_goblet_squat' || ex.id === 'db-goblet-squats') {
          const score = reps * Math.max(1, weight);
          const prevScore = bests.gobletSquat.value * Math.max(1, bests.gobletSquat.weight);
          if (score > prevScore) {
            bests.gobletSquat = {
              ...bests.gobletSquat,
              value: reps,
              weight,
              date: session.workout_date,
            };
          }
        } else if (ex.id === 'heavy_single_arm_row' || ex.id === 'one-arm-db-row') {
          const score = reps * Math.max(1, weight);
          const prevScore = bests.singleArmRow.value * Math.max(1, bests.singleArmRow.weight);
          if (score > prevScore) {
            bests.singleArmRow = {
              ...bests.singleArmRow,
              value: reps,
              weight,
              date: session.workout_date,
            };
          }
        } else if ((ex.id === 'double_plate_pinch_hold' || ex.id === 'plank') && reps > bests.pinchHold.value) {
          bests.pinchHold = { ...bests.pinchHold, value: reps, date: session.workout_date };
        }
      }
    }
  }

  return bests;
}

/* ============================================================================
 * 7. RESET STRENGTH ONLY & FULL FRESH-START RESET
 * ========================================================================== */

/**
 * Safely resets ONLY the 6-Level Strength program back to Level 1, Day 1.
 * Keeps Handstand, Daily Routine, Custom Habits, and Bulk Weight logs 100% untouched.
 */
export async function resetStrengthOnlyForUser(userId) {
  if (!userId) return;
  const uid = String(userId);

  await resetStrengthProgressionForUser(uid);

  [
    userKey('cycle_state', uid),
    userKey('workout_logs', uid),
    userKey('last_perf_v6', uid),
    draftKey(uid, 1),
    draftKey(uid, 2),
    draftKey(uid, 3),
    draftKey(uid, 4),
  ].forEach(removeKey);

  [LEGACY_KEYS.cycleState, LEGACY_KEYS.workoutLogs].forEach((legacyKey) => {
    const obj = readJson(legacyKey, null);
    if (obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, uid)) {
      delete obj[uid];
      writeJson(legacyKey, obj);
    }
  });

  if (canUseSupabase(uid)) {
    try {
      await Promise.all([
        supabase.from('strength_progression').delete().eq('user_id', uid),
        supabase.from('strength_cycle_state').delete().eq('user_id', uid),
        supabase.from('strength_workout_logs').delete().eq('user_id', uid),
      ]);
    } catch {
      // Non-fatal if optional tables are not yet migrated
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('strength-data-reset'));
    window.dispatchEvent(new CustomEvent('handstand-progression-updated'));
  }
}

export async function resetAllStrengthDataForUser(userId) {
  if (!userId) return;
  const uid = String(userId);

  await resetStrengthProgressionForUser(uid);

  // Clear all v2 per-user keys
  [
    userKey('cycle_state', uid),
    userKey('workout_logs', uid),
    userKey('last_perf_v6', uid),
    userKey('daily_routine_logs', uid),
    userKey('body_weight_logs', uid),
    userKey('pending_sync', uid),
    userKey('routine_prefs', uid),
    draftKey(uid, 1),
    draftKey(uid, 2),
    draftKey(uid, 3),
    draftKey(uid, 4),
  ].forEach(removeKey);

  // Clear any legacy v1 buckets for this user
  Object.values(LEGACY_KEYS).forEach((legacyKey) => {
    const obj = readJson(legacyKey, null);
    if (obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, uid)) {
      delete obj[uid];
      writeJson(legacyKey, obj);
    }
  });

  if (!canUseSupabase(uid)) return;

  try {
    await Promise.all([
      supabase.from('strength_progression').delete().eq('user_id', uid),
      supabase.from('strength_cycle_state').delete().eq('user_id', uid),
      supabase.from('strength_workout_logs').delete().eq('user_id', uid),
      supabase.from('daily_routine_logs').delete().eq('user_id', uid),
      supabase.from('body_weight_logs').delete().eq('user_id', uid),
      supabase.auth.updateUser({ data: { strength_routine_prefs: null } }).catch(() => {}),
    ]);
  } catch {
    // Local wipe already completed; ignore if optional tables aren't created yet
  }
}
