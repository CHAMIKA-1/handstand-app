import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { isNetworkError } from '../../lib/localAuth';
import {
  isLocalModeEnabled,
  setLocalModeEnabled,
  getLocalProfile,
  saveLocalProfile,
  recordLocalBodyMetric,
} from '../../lib/localStore';

/**
 * Profile Repository
 * Manages profile queries and updates, with automatic LocalStorage fallback.
 */

export async function fetchUserProfile(userId) {
  if (!userId) return null;
  if (!isSupabaseConfigured || isLocalModeEnabled()) {
    return getLocalProfile(userId);
  }
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    const result = data || getLocalProfile(userId);
    if (result) saveLocalProfile(userId, result);
    return result;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
    }
    return getLocalProfile(userId);
  }
}

export async function updateUserProfile(userId, updates) {
  if (!userId) throw new Error('userId is required');
  const localUpdated = saveLocalProfile(userId, updates);

  if (!isSupabaseConfigured || isLocalModeEnabled()) {
    return localUpdated;
  }

  try {
    const payload = { id: userId, ...updates, updated_at: new Date().toISOString() };
    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .maybeSingle();

    if (error) throw error;
    const merged = data || localUpdated;
    saveLocalProfile(userId, merged);
    return merged;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return localUpdated;
    }
    throw err;
  }
}

export async function insertUserBodyMetric(userId, metric) {
  if (!userId) throw new Error('userId is required');
  const localEntry = recordLocalBodyMetric(userId, metric);

  if (!isSupabaseConfigured || isLocalModeEnabled()) {
    return localEntry;
  }

  try {
    const { error } = await supabase.from('body_metrics').insert({
      user_id: userId,
      ...metric,
    });
    if (error) throw error;
    return localEntry;
  } catch (err) {
    if (isNetworkError(err)) {
      setLocalModeEnabled(true);
      return localEntry;
    }
    throw err;
  }
}
