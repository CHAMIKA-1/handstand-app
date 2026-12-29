import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { isLocalModeEnabled } from '../../lib/localStore';
import { getSoundEnabled, setSoundEnabled } from '../workout/audioCues';
import { getHapticsEnabled, setHapticsEnabled } from '../../lib/haptics';
import { getVoiceCoachEnabled, setVoiceCoachEnabled } from '../../lib/voiceCoach';
import { getStoredLanguage, setStoredLanguage } from '../../lib/i18n';
import {
  DEFAULT_STRENGTH_GEAR,
  TRAINING_SPLIT_MODES,
  normalizeStrengthGear,
} from '../strength/strengthData';

function profileKey(userId) {
  return `user_app_profile_v1_${String(userId || 'anonymous')}`;
}

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function readLocal(userId) {
  const storage = getStorage();
  if (!storage || !userId) return null;
  try {
    const raw = storage.getItem(profileKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocal(userId, data) {
  const storage = getStorage();
  if (!storage || !userId) return;
  try {
    storage.setItem(profileKey(userId), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function canUseSupabase(userId) {
  if (!userId || String(userId).startsWith('local_user_')) return false;
  if (!isSupabaseConfigured || isLocalModeEnabled()) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

export function buildDefaultAppProfile(user, legacyProfile = null) {
  const fallbackName =
    legacyProfile?.full_name ||
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Athlete';

  return {
    user_id: user?.id || '',
    display_name: fallbackName,
    fitness_goal: 'Freestanding Handstand & Lean Strength',
    avatar_url: user?.user_metadata?.avatar_url || null,
    avatar_preset: 'handstander',
    accent_theme: 'emerald',
    sound_enabled: getSoundEnabled(),
    haptics_enabled: getHapticsEnabled(),
    voice_coach_enabled: getVoiceCoachEnabled(),
    language: getStoredLanguage(),
    leaderboard_opted_in: false,
    streak_freezes_remaining: 1,
    last_freeze_week: null,
    frozen_dates: [],
    strength_gear: { ...DEFAULT_STRENGTH_GEAR },
    training_split_mode: TRAINING_SPLIT_MODES.SPLIT_AM_PM,
    onboarding_seen: false,
    updated_at: null,
  };
}

export async function fetchUserAppProfile(user, legacyProfile = null) {
  const userId = user?.id;
  const fallback = buildDefaultAppProfile(user, legacyProfile);
  if (!userId) return fallback;

  const local = readLocal(userId);
  const mergedLocal = local ? { ...fallback, ...local, user_id: userId } : fallback;

  if (!canUseSupabase(userId)) {
    return mergedLocal;
  }

  try {
    const { data, error } = await supabase
      .from('user_app_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    if (data) {
      const remoteTs = new Date(data.updated_at || 0).getTime();
      const localTs = new Date(mergedLocal.updated_at || 0).getTime();
      const winningBase =
        remoteTs >= localTs || !mergedLocal.updated_at
          ? { ...fallback, ...data, user_id: userId }
          : mergedLocal;
      // Preserve locally saved V5 gear/split if remote table doesn't have those columns yet
      const winning = {
        ...winningBase,
        strength_gear: normalizeStrengthGear(
          data.strength_gear || mergedLocal.strength_gear || DEFAULT_STRENGTH_GEAR
        ),
        training_split_mode:
          data.training_split_mode ||
          mergedLocal.training_split_mode ||
          TRAINING_SPLIT_MODES.SPLIT_AM_PM,
      };
      writeLocal(userId, winning);
      return winning;
    }
    return {
      ...mergedLocal,
      strength_gear: normalizeStrengthGear(mergedLocal.strength_gear),
      training_split_mode:
        mergedLocal.training_split_mode || TRAINING_SPLIT_MODES.SPLIT_AM_PM,
    };
  } catch {
    return {
      ...mergedLocal,
      strength_gear: normalizeStrengthGear(mergedLocal.strength_gear),
      training_split_mode:
        mergedLocal.training_split_mode || TRAINING_SPLIT_MODES.SPLIT_AM_PM,
    };
  }
}

export async function saveUserAppProfile(userId, patch, currentProfile = {}) {
  if (!userId) return { ...currentProfile, ...patch };
  const next = {
    ...currentProfile,
    ...patch,
    user_id: userId,
    strength_gear: normalizeStrengthGear(
      patch.strength_gear !== undefined
        ? patch.strength_gear
        : currentProfile.strength_gear
    ),
    training_split_mode:
      patch.training_split_mode === TRAINING_SPLIT_MODES.COMBINED ||
      patch.training_split_mode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
        ? patch.training_split_mode
        : currentProfile.training_split_mode || TRAINING_SPLIT_MODES.SPLIT_AM_PM,
    updated_at: new Date().toISOString(),
  };

  if (typeof next.sound_enabled === 'boolean') {
    setSoundEnabled(next.sound_enabled);
  }
  if (typeof next.haptics_enabled === 'boolean') {
    setHapticsEnabled(next.haptics_enabled);
  }
  if (typeof next.voice_coach_enabled === 'boolean') {
    setVoiceCoachEnabled(next.voice_coach_enabled);
  }
  if (next.language === 'en' || next.language === 'si') {
    setStoredLanguage(next.language);
  }

  writeLocal(userId, next);

  if (!canUseSupabase(userId)) {
    return next;
  }

  try {
    let { data, error } = await supabase
      .from('user_app_profiles')
      .upsert(next, { onConflict: 'user_id' })
      .select()
      .maybeSingle();

    // Graceful fallback if optional V3 columns (language / streak_freezes_remaining / etc.)
    // have not been migrated on the remote table yet — persist base columns cleanly.
    if (error) {
      const basePayload = {
        user_id: userId,
        display_name: next.display_name,
        fitness_goal: next.fitness_goal,
        avatar_url: next.avatar_url,
        avatar_preset: next.avatar_preset,
        accent_theme: next.accent_theme,
        sound_enabled: next.sound_enabled,
        haptics_enabled: next.haptics_enabled,
        voice_coach_enabled: next.voice_coach_enabled,
        onboarding_seen: next.onboarding_seen,
        updated_at: next.updated_at,
      };
      const retry = await supabase
        .from('user_app_profiles')
        .upsert(basePayload, { onConflict: 'user_id' })
        .select()
        .maybeSingle();
      if (retry.error) throw retry.error;
      data = retry.data;
    }

    // Also mirror display_name & avatar_url into Supabase Auth user_metadata
    if (patch.display_name !== undefined || patch.avatar_url !== undefined) {
      supabase.auth
        .updateUser({
          data: {
            display_name: next.display_name,
            avatar_url: next.avatar_url,
          },
        })
        .catch(() => {});
    }

    const finalObj = data
      ? {
          ...next,
          ...data,
          strength_gear: normalizeStrengthGear(
            data.strength_gear || next.strength_gear
          ),
          training_split_mode:
            data.training_split_mode || next.training_split_mode,
        }
      : next;
    writeLocal(userId, finalObj);
    return finalObj;
  } catch {
    return next;
  }
}

/**
 * Client-side HTML5 Canvas image center-crop, resize to 256x256, and compress (~25-45 KB JPEG).
 */
export function compressAvatarFile(file, targetSize = 256) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable in this browser.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.fillStyle = '#080C14';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Failed to compress profile photo.'));
              return;
            }
            resolve({ blob, dataUrl, sizeKb: Math.round(blob.size / 1024) });
          },
          'image/jpeg',
          0.82
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses (or accepts pre-cropped `{ blob, dataUrl, sizeKb }`) and uploads user photo
 * to Supabase Storage bucket `avatars/{userId}/avatar.jpg` with seamless offline fallback.
 */
export async function uploadUserAvatarPhoto(userId, fileOrCropped, currentProfile = {}) {
  const { blob, dataUrl, sizeKb } =
    fileOrCropped && fileOrCropped.blob && fileOrCropped.dataUrl
      ? fileOrCropped
      : await compressAvatarFile(fileOrCropped, 256);

  if (!canUseSupabase(userId)) {
    const saved = await saveUserAppProfile(
      userId,
      { avatar_url: dataUrl },
      currentProfile
    );
    return { profile: saved, uploadedRemote: false, sizeKb };
  }

  try {
    const path = `${userId}/avatar.jpg`;
    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: true,
        cacheControl: '3600',
      });

    if (uploadErr) throw uploadErr;

    const { data: pubData } = supabase.storage.from('avatars').getPublicUrl(path);
    const cacheBustedUrl = `${pubData.publicUrl}?t=${Date.now()}`;

    const saved = await saveUserAppProfile(
      userId,
      { avatar_url: cacheBustedUrl },
      currentProfile
    );
    return { profile: saved, uploadedRemote: true, sizeKb };
  } catch {
    // Graceful fallback so photo still appears immediately offline or if bucket isn't ready
    const saved = await saveUserAppProfile(
      userId,
      { avatar_url: dataUrl },
      currentProfile
    );
    return { profile: saved, uploadedRemote: false, sizeKb };
  }
}

export async function removeUserAvatarPhoto(userId, currentProfile = {}) {
  if (canUseSupabase(userId)) {
    try {
      await supabase.storage.from('avatars').remove([`${userId}/avatar.jpg`]);
    } catch {
      // Non-fatal
    }
  }
  return saveUserAppProfile(userId, { avatar_url: null }, currentProfile);
}
