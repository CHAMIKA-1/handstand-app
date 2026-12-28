/**
 * Opt-In Community Leaderboard Repository
 * Privacy-first: NEVER stores, selects, or displays user email addresses.
 * Syncs display_name, avatar_url, avatar_preset, current_streak, best_hold_seconds,
 * total_workouts, xp_points, rank_title, and opted_in to `public.leaderboard_entries`.
 */

import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  isLocalModeEnabled,
  getLocalProgression,
  getLocalCompletedDays,
  getLocalFreestandingHolds,
} from '../../lib/localStore';
import { computeAthleteXpAndRank } from '../gamification/xpRankEngine';
import { getExpressWorkoutLogs } from '../gamification/streakFreeze';
import {
  fetchDailyRoutineHistory,
  fetchStrengthWorkoutLogs,
  getLocalWorkoutLogs as getLocalStrengthLogs,
} from '../strength/strengthRepo';
import { getFreestandingHolds } from '../health/trackingRepo';

function selfEntryKey(userId) {
  return `handstand_leaderboard_self_v1_${String(userId || 'anonymous')}`;
}

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function canUseSupabase(userId) {
  if (!userId || String(userId).startsWith('local_user_')) return false;
  if (!isSupabaseConfigured || isLocalModeEnabled()) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

/**
 * Ensures an email address is NEVER accidentally published as display_name.
 */
export function sanitizePublicName(rawName) {
  const clean = String(rawName || '').trim();
  if (!clean) return 'Athlete';
  if (clean.includes('@')) {
    return clean.split('@')[0].slice(0, 32) || 'Athlete';
  }
  return clean.slice(0, 36);
}

export function getLocalLeaderboardSelf(userId) {
  const storage = getStorage();
  if (!storage || !userId) return null;
  try {
    const raw = storage.getItem(selfEntryKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalLeaderboardSelf(userId, entry) {
  const storage = getStorage();
  if (!storage || !userId) return;
  try {
    storage.setItem(selfEntryKey(userId), JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalLeaderboardSelf(userId) {
  const storage = getStorage();
  if (!storage || !userId) return;
  try {
    storage.removeItem(selfEntryKey(userId));
  } catch {
    // Ignore
  }
}

/**
 * Upserts the user's own leaderboard row cleanly (never includes email).
 */
export async function syncUserLeaderboardEntry(userId, entryInput = {}) {
  if (!userId) return null;

  const payload = {
    user_id: userId,
    display_name: sanitizePublicName(entryInput.display_name),
    avatar_url: entryInput.avatar_url || null,
    avatar_preset: entryInput.avatar_preset || 'handstander',
    current_streak: Math.max(0, Math.floor(Number(entryInput.current_streak) || 0)),
    best_hold_seconds: Number(Math.max(0, Number(entryInput.best_hold_seconds) || 0).toFixed(1)),
    total_workouts: Math.max(0, Math.floor(Number(entryInput.total_workouts) || 0)),
    xp_points: Math.max(0, Math.floor(Number(entryInput.xp_points) || 0)),
    rank_title: String(entryInput.rank_title || 'Gravity Rookie'),
    opted_in: Boolean(entryInput.opted_in),
    updated_at: new Date().toISOString(),
  };

  saveLocalLeaderboardSelf(userId, payload);

  if (!canUseSupabase(userId)) {
    return { entry: payload, syncedRemote: false };
  }

  try {
    const { data, error } = await supabase
      .from('leaderboard_entries')
      .upsert(payload, { onConflict: 'user_id' })
      .select(
        'user_id, display_name, avatar_url, avatar_preset, current_streak, best_hold_seconds, total_workouts, xp_points, rank_title, opted_in, updated_at'
      )
      .maybeSingle();

    if (error) throw error;
    const saved = data || payload;
    saveLocalLeaderboardSelf(userId, saved);
    return { entry: saved, syncedRemote: true };
  } catch {
    return { entry: payload, syncedRemote: false };
  }
}

/**
 * Toggles the user's opt-in state.
 * Turning OFF immediately sets opted_in = false in Supabase so the user is hidden from others.
 */
export async function setLeaderboardOptIn({
  userId,
  optedIn,
  statsPayload,
  updateAppProfile,
}) {
  const nextOptIn = Boolean(optedIn);
  if (typeof updateAppProfile === 'function') {
    await updateAppProfile({ leaderboard_opted_in: nextOptIn });
  }
  return syncUserLeaderboardEntry(userId, {
    ...statsPayload,
    opted_in: nextOptIn,
  });
}

/**
 * Fetches opted-in community entries sorted by `xp_points`, `current_streak`, or `best_hold_seconds`.
 */
export async function fetchCommunityLeaderboard({
  sortBy = 'xp_points',
  currentUserId = null,
  limit = 50,
} = {}) {
  const validSort =
    sortBy === 'current_streak' || sortBy === 'best_hold_seconds'
      ? sortBy
      : 'xp_points';

  const localSelf = currentUserId ? getLocalLeaderboardSelf(currentUserId) : null;

  if (!isSupabaseConfigured || isLocalModeEnabled() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return {
      entries: localSelf?.opted_in ? [localSelf] : [],
      source: 'local',
    };
  }

  try {
    const { data, error } = await supabase
      .from('leaderboard_entries')
      .select(
        'user_id, display_name, avatar_url, avatar_preset, current_streak, best_hold_seconds, total_workouts, xp_points, rank_title, opted_in, updated_at'
      )
      .eq('opted_in', true)
      .order(validSort, { ascending: false })
      .order('xp_points', { ascending: false })
      .limit(limit);

    if (error) throw error;

    const rows = Array.isArray(data) ? data : [];
    return {
      entries: rows.map((row) => ({
        ...row,
        display_name: sanitizePublicName(row.display_name),
      })),
      source: 'remote',
    };
  } catch {
    return {
      entries: localSelf?.opted_in ? [localSelf] : [],
      source: 'local',
    };
  }
}

/**
 * Silently recomputes and syncs the user's real stats to `leaderboard_entries`
 * whenever they finish a workout (only if they have opted in).
 */
export async function syncLeaderboardIfOptedIn(userId, appProfile, overrides = {}) {
  if (!userId) return null;
  const localSelf = getLocalLeaderboardSelf(userId);
  const isOptedIn =
    typeof appProfile?.leaderboard_opted_in === 'boolean'
      ? appProfile.leaderboard_opted_in
      : Boolean(localSelf?.opted_in);

  if (!isOptedIn) return null;

  try {
    const prog = overrides.progression || getLocalProgression(userId);
    const completedDaysCount =
      typeof overrides.completedDaysCount === 'number'
        ? overrides.completedDaysCount
        : Math.max(
            getLocalCompletedDays(userId).length,
            Math.max(0, (Number(prog?.current_unlocked_day) || 1) - 1)
          );

    const [holds, strengthLogs, routineRes] = await Promise.all([
      overrides.holds ? Promise.resolve(overrides.holds) : getFreestandingHolds(userId).catch(() => getLocalFreestandingHolds(userId)),
      overrides.strengthLogs ? Promise.resolve(overrides.strengthLogs) : fetchStrengthWorkoutLogs(userId, 120).catch(() => getLocalStrengthLogs(userId)),
      overrides.routineHistory
        ? Promise.resolve({ history: overrides.routineHistory })
        : fetchDailyRoutineHistory(userId, 90).catch(() => ({ history: [] })),
    ]);

    const expressLogs = overrides.expressLogs || getExpressWorkoutLogs(userId);

    const xpState = computeAthleteXpAndRank({
      completedDaysCount,
      strengthLogs,
      routineHistory: routineRes?.history || [],
      holds,
      expressLogs,
    });

    return syncUserLeaderboardEntry(userId, {
      display_name: appProfile?.display_name,
      avatar_url: appProfile?.avatar_url,
      avatar_preset: appProfile?.avatar_preset,
      current_streak: Number(prog?.current_streak) || 0,
      best_hold_seconds: xpState.counts.bestHoldSeconds,
      total_workouts: xpState.counts.totalWorkouts,
      xp_points: xpState.totalXp,
      rank_title: xpState.currentRank.title,
      opted_in: true,
    });
  } catch {
    return null;
  }
}
