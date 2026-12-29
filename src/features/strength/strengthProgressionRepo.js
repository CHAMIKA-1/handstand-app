/**
 * V5 Strength 6-Level (Days 1–168) Sequential Progression Repository.
 * Syncs cleanly to `public.strength_progression` with strict `user.id`-scoped
 * LocalStorage fallback so offline sessions & account switches never leak or stall.
 */

import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { isLocalModeEnabled } from '../../lib/localStore';
import {
  TOTAL_STRENGTH_DAYS,
  getLevelForStrengthDay,
} from './strengthData';

function progressionKey(userId) {
  return `strength_progression_v5_${String(userId || 'anonymous').trim()}`;
}

function programDraftKey(userId, programDay) {
  return `strength_program_draft_v5_${String(userId || 'anonymous').trim()}_d${Number(programDay) || 1}`;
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

function canUseSupabase(userId) {
  if (!userId || String(userId).startsWith('local_user_')) return false;
  if (!isSupabaseConfigured || isLocalModeEnabled()) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

function sanitizeCompletedDays(list) {
  if (!Array.isArray(list)) return [];
  return Array.from(
    new Set(
      list
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_STRENGTH_DAYS)
    )
  ).sort((a, b) => a - b);
}

export function buildDefaultStrengthProgression(userId = '') {
  return {
    user_id: String(userId || ''),
    unlocked_day: 1,
    completed_days: [],
    current_level: 1,
    starting_level: 1,
    updated_at: null,
  };
}

function normalizeProgressionRow(userId, raw) {
  const base = buildDefaultStrengthProgression(userId);
  if (!raw || typeof raw !== 'object') return base;
  const completed = sanitizeCompletedDays(raw.completed_days);
  const unlockedRaw = Number(raw.unlocked_day) || 1;
  const unlocked = Math.max(1, Math.min(TOTAL_STRENGTH_DAYS, unlockedRaw));
  const currentLevel = getLevelForStrengthDay(unlocked).level;
  const startingLevel = Math.max(1, Math.min(6, Number(raw.starting_level) || 1));

  return {
    user_id: String(userId || raw.user_id || ''),
    unlocked_day: unlocked,
    completed_days: completed,
    current_level: currentLevel,
    starting_level: startingLevel,
    updated_at: raw.updated_at || null,
  };
}

export function getLocalStrengthProgression(userId) {
  if (!userId) return buildDefaultStrengthProgression('');
  try {
    const raw = getStorage().getItem(progressionKey(userId));
    return raw
      ? normalizeProgressionRow(userId, JSON.parse(raw))
      : buildDefaultStrengthProgression(userId);
  } catch {
    return buildDefaultStrengthProgression(userId);
  }
}

export function saveLocalStrengthProgression(userId, data) {
  if (!userId) return buildDefaultStrengthProgression('');
  const normalized = normalizeProgressionRow(userId, data);
  try {
    getStorage().setItem(progressionKey(userId), JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

export async function fetchStrengthProgression(userId) {
  if (!userId) return buildDefaultStrengthProgression('');
  const local = getLocalStrengthProgression(userId);

  if (!canUseSupabase(userId)) {
    return local;
  }

  try {
    const { data, error } = await supabase
      .from('strength_progression')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (data) {
      const remote = normalizeProgressionRow(userId, data);
      const remoteTs = new Date(remote.updated_at || 0).getTime();
      const localTs = new Date(local.updated_at || 0).getTime();
      if (remoteTs >= localTs || !local.updated_at) {
        return saveLocalStrengthProgression(userId, remote);
      }
    }
    return local;
  } catch {
    return local;
  }
}

export async function saveStrengthProgression(userId, nextData) {
  if (!userId) return buildDefaultStrengthProgression('');
  const payload = normalizeProgressionRow(userId, {
    ...nextData,
    user_id: userId,
    updated_at: new Date().toISOString(),
  });

  saveLocalStrengthProgression(userId, payload);

  if (canUseSupabase(userId)) {
    try {
      const { data, error } = await supabase
        .from('strength_progression')
        .upsert(payload, { onConflict: 'user_id' })
        .select()
        .maybeSingle();
      if (!error && data) {
        return saveLocalStrengthProgression(userId, data);
      }
    } catch {
      // Graceful local fallback if remote table isn't migrated yet or offline
    }
  }

  return payload;
}

/**
 * Completes a Strength Program Day (1..168):
 * - If `day < unlocked_day` (or already completed in Endless Mastery): safe Replay Mode!
 * - If `day === unlocked_day`: marks completed, unlocks `min(168, day + 1)`, updates `current_level`.
 */
export async function completeStrengthProgramDay(userId, dayNumber) {
  if (!userId) throw new Error('User must be signed in.');
  const day = Math.max(1, Math.min(TOTAL_STRENGTH_DAYS, Number(dayNumber) || 1));
  const current = await fetchStrengthProgression(userId);
  const completedSet = new Set(current.completed_days || []);
  const isEndlessReplay =
    current.unlocked_day >= TOTAL_STRENGTH_DAYS && completedSet.has(TOTAL_STRENGTH_DAYS);
  const isReplay = day < current.unlocked_day || isEndlessReplay;

  if (isReplay) {
    return {
      progression: current,
      wasReplay: true,
      completedDay: day,
      unlockedNextDay: current.unlocked_day,
      endlessMasteryUnlocked: isEndlessReplay,
    };
  }

  // Strictly enforce sequential unlock (cannot complete a locked future day)
  if (day > current.unlocked_day) {
    throw new Error(`Day ${day} is locked. Complete Day ${current.unlocked_day} first.`);
  }

  completedSet.add(day);
  const nextUnlocked = Math.min(TOTAL_STRENGTH_DAYS, day + 1);
  const nextLevel = getLevelForStrengthDay(nextUnlocked).level;
  const completedProgram = day >= TOTAL_STRENGTH_DAYS;

  const saved = await saveStrengthProgression(userId, {
    ...current,
    unlocked_day: nextUnlocked,
    completed_days: Array.from(completedSet).sort((a, b) => a - b),
    current_level: nextLevel,
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('strength-progression-updated'));
  }

  return {
    progression: saved,
    wasReplay: false,
    completedDay: day,
    unlockedNextDay: nextUnlocked,
    endlessMasteryUnlocked: completedProgram,
  };
}

/**
 * Optional Experienced Lifter Start:
 * Unlocks Level 2 (Day 29) cleanly when starting from zero-state (Day 1, 0 completed).
 * Marks Days 1–28 available in Replay Mode without fabricating fake workout logs or XP.
 */
export async function applyExperiencedStrengthStart(userId, targetDay = 29) {
  if (!userId) throw new Error('User must be signed in.');
  const safeTarget = Math.max(1, Math.min(TOTAL_STRENGTH_DAYS, Number(targetDay) || 29));
  const priorDays = Array.from({ length: Math.max(0, safeTarget - 1) }, (_, idx) => idx + 1);
  const targetLevel = getLevelForStrengthDay(safeTarget).level;

  const saved = await saveStrengthProgression(userId, {
    user_id: userId,
    unlocked_day: safeTarget,
    completed_days: priorDays,
    current_level: targetLevel,
    starting_level: targetLevel,
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('strength-progression-updated'));
  }

  return saved;
}

export function getProgramDayDraft(userId, programDay, todayDateStr) {
  if (!userId) return null;
  try {
    const raw = getStorage().getItem(programDraftKey(userId, programDay));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (todayDateStr && parsed.date !== todayDateStr) return null;
    return parsed.setsByExercise || null;
  } catch {
    return null;
  }
}

export function saveProgramDayDraft(userId, programDay, setsByExercise, todayDateStr) {
  if (!userId) return;
  try {
    getStorage().setItem(
      programDraftKey(userId, programDay),
      JSON.stringify({
        date: todayDateStr,
        setsByExercise,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearProgramDayDraft(userId, programDay) {
  if (!userId) return;
  try {
    getStorage().removeItem(programDraftKey(userId, programDay));
  } catch {
    // Ignore
  }
}

export async function resetStrengthProgressionForUser(userId) {
  if (!userId) return buildDefaultStrengthProgression('');
  const uid = String(userId).trim();
  const storage = getStorage();

  try {
    storage.removeItem(progressionKey(uid));
    if (typeof storage.length === 'number' && typeof storage.key === 'function') {
      const prefix = `strength_program_draft_v5_${uid}_`;
      const keysToRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(prefix)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => storage.removeItem(k));
    }
  } catch {
    // Ignore storage iteration errors
  }

  if (canUseSupabase(uid)) {
    try {
      await supabase.from('strength_progression').delete().eq('user_id', uid);
    } catch {
      // Non-fatal if remote table hasn't been created yet
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('strength-progression-updated'));
  }

  return buildDefaultStrengthProgression(uid);
}
