import { supabase } from '../../lib/supabaseClient';
import * as clientModule from '../../lib/supabaseClient';
import { isNetworkError } from '../../lib/localAuth';
import { toLocalDateString } from '../progression/progression';
import {
  isLocalModeEnabled,
  setLocalModeEnabled,
  recordLocalWorkoutCheckin,
  getLocalWorkoutCheckins,
  recordLocalFreestandingHold,
  getLocalFreestandingHolds,
} from '../../lib/localStore';

function shouldUseRemote() {
  const isConfigured = Boolean(clientModule.isSupabaseConfigured ?? true);
  return isConfigured && !isLocalModeEnabled();
}

export async function saveWorkoutCheckin(
  userId,
  { dayNumber, sessionDate, difficulty, wristComfort, note = '' }
) {
  if (!userId) throw new Error('userId is required');
  const nowIso = new Date().toISOString();
  const dateStr = sessionDate || toLocalDateString(nowIso);

  const savedLocal = recordLocalWorkoutCheckin(userId, {
    dayNumber,
    sessionDate: dateStr,
    difficulty,
    wristComfort,
    note,
    createdAt: nowIso,
  });

  if (!shouldUseRemote()) {
    return savedLocal;
  }

  try {
    const { data, error } = await supabase
      .from('post_workout_checkins')
      .insert({
        user_id: userId,
        day_number: savedLocal.day_number,
        session_date: savedLocal.session_date,
        difficulty: savedLocal.difficulty,
        wrist_comfort: savedLocal.wrist_comfort,
        note: savedLocal.note,
        created_at: savedLocal.created_at,
      })
      .select()
      .single();

    if (error) throw error;
    return data || savedLocal;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return savedLocal;
    }
    return savedLocal;
  }
}

export async function getWorkoutCheckins(userId, limit = 30) {
  if (!userId) return [];

  if (!shouldUseRemote()) {
    return getLocalWorkoutCheckins(userId, limit);
  }

  try {
    const { data, error } = await supabase
      .from('post_workout_checkins')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return getLocalWorkoutCheckins(userId, limit);
    }
    return getLocalWorkoutCheckins(userId, limit);
  }
}

export async function saveFreestandingHold(userId, { durationMs, durationSec, loggedDate }) {
  if (!userId) throw new Error('userId is required');
  const nowIso = new Date().toISOString();
  const dateStr = loggedDate || toLocalDateString(nowIso);

  const savedLocal = recordLocalFreestandingHold(userId, {
    durationMs,
    durationSec,
    loggedDate: dateStr,
    createdAt: nowIso,
  });

  if (!shouldUseRemote()) {
    return savedLocal;
  }

  try {
    const { data, error } = await supabase
      .from('freestanding_holds')
      .insert({
        user_id: userId,
        duration_ms: savedLocal.duration_ms,
        duration_sec: savedLocal.duration_sec,
        logged_date: savedLocal.logged_date,
        created_at: savedLocal.created_at,
      })
      .select()
      .single();

    if (error) throw error;
    return data || savedLocal;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return savedLocal;
    }
    return savedLocal;
  }
}

export async function getFreestandingHolds(userId) {
  if (!userId) return [];

  if (!shouldUseRemote()) {
    return getLocalFreestandingHolds(userId);
  }

  try {
    const { data, error } = await supabase
      .from('freestanding_holds')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return getLocalFreestandingHolds(userId);
    }
    return getLocalFreestandingHolds(userId);
  }
}
