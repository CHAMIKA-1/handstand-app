import { supabase } from '../../lib/supabaseClient';
import { toLocalDateString } from './progression';

/**
 * Progression Repository
 * The ONLY place that talks to Supabase for:
 * - user_progression
 * - workout_logs (upserts; rest days write exercise_id = 'rest')
 * - phase_test_results
 * Designed with small, async functions to support offline-sync wrapping.
 */

export async function getUserProgression(userId) {
  if (!userId) throw new Error('userId is required');
  const { data, error } = await supabase
    .from('user_progression')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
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

  const { data, error } = await supabase
    .from('user_progression')
    .upsert(payload, { onConflict: 'user_id' })
    .select()
    .single();

  if (error) throw error;
  return data;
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

  const { data, error } = await supabase
    .from('workout_logs')
    .upsert(payload, { onConflict: 'user_id,day_number,exercise_id' })
    .select()
    .single();

  if (error) throw error;
  return data;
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

  const { data, error } = await supabase
    .from('phase_test_results')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getPhaseTestResults(userId, phase = null) {
  if (!userId) throw new Error('userId is required');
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
}
