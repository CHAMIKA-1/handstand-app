import { supabase } from '../../lib/supabaseClient';
import * as clientModule from '../../lib/supabaseClient';
import { toLocalDateString } from './progression';
import { isNetworkError } from '../../lib/localAuth';
import {
  isLocalModeEnabled,
  setLocalModeEnabled,
  getLocalProgression,
  saveLocalProgression,
  getLocalCompletedDays,
  saveLocalCompletedDays,
  resetLocalHandstandProgression,
  resetLocalAllUserData,
  recordLocalWorkoutLog,
  getLocalWorkoutLogs,
  recordLocalPhaseTestResult,
  getLocalPhaseTestResults,
  recordLocalWorkoutSession,
  getLocalWorkoutSessions,
} from '../../lib/localStore';
import { resetAllStrengthDataForUser } from '../strength/strengthRepo';

/**
 * Progression Repository
 * Talks to Supabase if configured and reachable;
 * automatically falls back to LocalStorage when missing, placeholder, or unreachable.
 */

function shouldUseRemote() {
  const isConfigured = Boolean(clientModule.isSupabaseConfigured ?? true);
  return isConfigured && !isLocalModeEnabled();
}

export async function getUserProgression(userId) {
  if (!userId) throw new Error('userId is required');

  if (!shouldUseRemote()) {
    return getLocalProgression(userId);
  }

  try {
    const { data, error } = await supabase
      .from('user_progression')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (data) {
      saveLocalProgression(userId, data);
      return data;
    }
    return getLocalProgression(userId);
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return getLocalProgression(userId);
    }
    throw err;
  }
}

export async function saveUserProgression(userId, progressionData) {
  if (!userId) throw new Error('userId is required');
  const payload = {
    user_id: userId,
    current_unlocked_day: Number(progressionData.current_unlocked_day) || 1,
    current_phase: Number(progressionData.current_phase) || 1,
    current_streak: Number(progressionData.current_streak) || 0,
    last_completed_on: progressionData.last_completed_on || null,
  };

  saveLocalProgression(userId, payload);

  if (!shouldUseRemote()) {
    return payload;
  }

  try {
    const { data, error } = await supabase
      .from('user_progression')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) throw error;
    return data || payload;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return payload;
    }
    throw err;
  }
}

export async function recordWorkoutLog(userId, { dayNumber, exerciseId, completedAt, completedOn }) {
  if (!userId) throw new Error('userId is required');
  const timestamp = completedAt || new Date().toISOString();
  const dateStr = completedOn || toLocalDateString(timestamp);

  const payload = {
    user_id: userId,
    day_number: Number(dayNumber),
    exercise_id: String(exerciseId),
    completed_at: timestamp,
    completed_on: dateStr,
  };

  recordLocalWorkoutLog(userId, payload);

  if (!shouldUseRemote()) {
    return payload;
  }

  try {
    const { data, error } = await supabase
      .from('workout_logs')
      .upsert(payload, { onConflict: 'user_id,day_number,exercise_id' })
      .select()
      .single();

    if (error) throw error;
    return data || payload;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return payload;
    }
    throw err;
  }
}

export async function recordRestDay(userId, dayNumber, completedAt, completedOn) {
  return recordWorkoutLog(userId, {
    dayNumber,
    exerciseId: 'rest',
    completedAt,
    completedOn,
  });
}

export async function getWorkoutLogs(userId, dayNumber = null) {
  if (!userId) throw new Error('userId is required');

  if (!shouldUseRemote()) {
    return getLocalWorkoutLogs(userId, dayNumber);
  }

  try {
    let query = supabase
      .from('workout_logs')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });

    if (dayNumber !== null && dayNumber !== undefined) {
      query = query.eq('day_number', Number(dayNumber));
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return getLocalWorkoutLogs(userId, dayNumber);
    }
    throw err;
  }
}

export async function recordPhaseTestResult(userId, { phase, testId, value, passed, takenAt }) {
  if (!userId) throw new Error('userId is required');
  const payload = {
    user_id: userId,
    phase: Number(phase),
    test_id: String(testId),
    value: Number(value),
    passed: Boolean(passed),
    taken_at: takenAt || new Date().toISOString(),
  };

  recordLocalPhaseTestResult(userId, payload);

  if (!shouldUseRemote()) {
    return payload;
  }

  try {
    const { data, error } = await supabase
      .from('phase_test_results')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return data || payload;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return payload;
    }
    throw err;
  }
}

export async function getPhaseTestResults(userId, phase = null) {
  if (!userId) throw new Error('userId is required');

  if (!shouldUseRemote()) {
    return getLocalPhaseTestResults(userId, phase);
  }

  try {
    let query = supabase
      .from('phase_test_results')
      .select('*')
      .eq('user_id', userId)
      .order('taken_at', { ascending: false });

    if (phase !== null && phase !== undefined) {
      query = query.eq('phase', Number(phase));
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return getLocalPhaseTestResults(userId, phase);
    }
    throw err;
  }
}

export async function recordWorkoutSession(
  userId,
  { dayNumber, phase = 1, exerciseIds = [], blocksCompleted = 0, streakAfter = 1, completedAt, completedOn }
) {
  if (!userId) throw new Error('userId is required');
  const timestamp = completedAt || new Date().toISOString();
  const dateStr = completedOn || toLocalDateString(timestamp);

  const localEntry = recordLocalWorkoutSession(userId, {
    dayNumber,
    phase,
    exerciseIds,
    blocksCompleted,
    streakAfter,
    completedAt: timestamp,
    completedOn: dateStr,
  });

  if (!shouldUseRemote()) {
    return localEntry;
  }

  try {
    const { data, error } = await supabase
      .from('workout_sessions')
      .upsert(
        {
          user_id: userId,
          day_number: Number(dayNumber),
          phase: Number(phase) || 1,
          exercise_ids: Array.isArray(exerciseIds) ? exerciseIds : [],
          blocks_completed: Number(blocksCompleted) || 0,
          streak_after: Number(streakAfter) || 1,
          completed_at: timestamp,
          completed_on: dateStr,
        },
        { onConflict: 'user_id,day_number' }
      )
      .select()
      .maybeSingle();

    if (error) throw error;
    return data || localEntry;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
    }
    return localEntry;
  }
}

export async function getWorkoutSessions(userId) {
  if (!userId) return [];
  if (!shouldUseRemote()) {
    return getLocalWorkoutSessions(userId);
  }
  try {
    const { data, error } = await supabase
      .from('workout_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });
    if (error) throw error;
    return data || [];
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
    }
    return getLocalWorkoutSessions(userId);
  }
}

export function getStoredCompletedDays(userId) {
  return getLocalCompletedDays(userId);
}

export function saveStoredCompletedDays(userId, days) {
  return saveLocalCompletedDays(userId, days);
}

/**
 * Safely resets ONLY the 6-Month Handstand program back to Phase 1, Week 1, Day 1
 * for the authenticated user in both Supabase and LocalStorage.
 * NEVER touches Strength Cycle, Daily Routine, Bulk Progress, or Admin tables.
 */
export async function resetHandstandProgression(userId) {
  if (!userId) throw new Error('userId is required');
  const resetPayload = resetLocalHandstandProgression(userId);

  if (!shouldUseRemote()) {
    return resetPayload;
  }

  try {
    const { error: progErr } = await supabase
      .from('user_progression')
      .upsert(
        {
          user_id: userId,
          current_unlocked_day: 1,
          current_phase: 1,
          current_streak: 0,
          last_completed_on: null,
        },
        { onConflict: 'user_id' }
      );
    if (progErr) throw progErr;

    // Clear ONLY Handstand logs/sessions/phase tests for this user (never Strength/Routine/Weight tables)
    await Promise.all([
      supabase.from('workout_logs').delete().eq('user_id', userId),
      supabase.from('workout_sessions').delete().eq('user_id', userId),
      supabase.from('phase_test_results').delete().eq('user_id', userId),
    ]);

    return resetPayload;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return resetPayload;
    }
    return resetPayload;
  }
}

/**
 * Full Fresh Start reset for the current user:
 * Wipes BOTH all Handstand progress (progression, logs, sessions, holds, check-ins, phase tests, body metrics)
 * AND all Strength Cycle, Daily Routine, and Bulk Progress / weight logs in Supabase + LocalStorage.
 * Keeps the user signed in and their profile account intact.
 */
export async function resetAllUserProgress(userId) {
  if (!userId) throw new Error('userId is required');
  const resetPayload = resetLocalAllUserData(userId);
  await resetAllStrengthDataForUser(userId);

  if (!shouldUseRemote()) {
    return resetPayload;
  }

  try {
    await Promise.all([
      supabase
        .from('user_progression')
        .upsert(
          {
            user_id: userId,
            current_unlocked_day: 1,
            current_phase: 1,
            current_streak: 0,
            last_completed_on: null,
          },
          { onConflict: 'user_id' }
        ),
      supabase.from('workout_logs').delete().eq('user_id', userId),
      supabase.from('workout_sessions').delete().eq('user_id', userId),
      supabase.from('phase_test_results').delete().eq('user_id', userId),
      supabase.from('post_workout_checkins').delete().eq('user_id', userId),
      supabase.from('freestanding_holds').delete().eq('user_id', userId),
      supabase.from('body_metrics').delete().eq('user_id', userId),
      supabase
        .from('leaderboard_entries')
        .update({
          current_streak: 0,
          best_hold_seconds: 0,
          total_workouts: 0,
          xp_points: 0,
          rank_title: 'Gravity Rookie',
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .then(() => {})
        .catch(() => {}),
    ]);
    return resetPayload;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
    }
    return resetPayload;
  }
}
