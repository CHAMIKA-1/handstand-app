import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { applyAccentTheme } from '../../lib/themeConfig';
import { setSoundEnabled } from '../workout/audioCues';
import { setHapticsEnabled } from '../../lib/haptics';
import { setVoiceCoachEnabled } from '../../lib/voiceCoach';
import {
  buildDefaultAppProfile,
  fetchUserAppProfile,
  removeUserAvatarPhoto,
  saveUserAppProfile,
  uploadUserAvatarPhoto,
} from './userAppProfileRepo';

const UserAppProfileContext = createContext(null);

export function UserAppProfileProvider({ children }) {
  const { user, profile: legacyProfile } = useAuth();
  const [appProfile, setAppProfile] = useState(() =>
    buildDefaultAppProfile(user, legacyProfile)
  );
  const [loading, setLoading] = useState(true);
  const [tourOpen, setTourOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  const loadAppProfile = useCallback(async () => {
    if (!user?.id) {
      const def = buildDefaultAppProfile(null, null);
      setAppProfile(def);
      applyAccentTheme('emerald');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const loaded = await fetchUserAppProfile(user, legacyProfile);
      setAppProfile(loaded);
      applyAccentTheme(loaded.accent_theme || 'emerald');
      if (typeof loaded.sound_enabled === 'boolean') {
        setSoundEnabled(loaded.sound_enabled);
      }
      if (typeof loaded.haptics_enabled === 'boolean') {
        setHapticsEnabled(loaded.haptics_enabled);
      }
      if (typeof loaded.voice_coach_enabled === 'boolean') {
        setVoiceCoachEnabled(loaded.voice_coach_enabled);
      }
    } finally {
      setLoading(false);
    }
  }, [user, legacyProfile]);

  useEffect(() => {
    loadAppProfile();
  }, [loadAppProfile]);

  const updateAppProfile = useCallback(
    async (patch) => {
      if (patch.accent_theme) {
        applyAccentTheme(patch.accent_theme);
      }
      const optimistic = { ...appProfile, ...patch };
      setAppProfile(optimistic);
      if (!user?.id) return optimistic;
      const saved = await saveUserAppProfile(user.id, patch, appProfile);
      setAppProfile(saved);
      return saved;
    },
    [user?.id, appProfile]
  );

  const uploadAvatar = useCallback(
    async (fileOrBlob) => {
      if (!user?.id) throw new Error('You must be signed in to upload a photo.');
      const res = await uploadUserAvatarPhoto(user.id, fileOrBlob, appProfile);
      setAppProfile(res.profile);
      return res;
    },
    [user?.id, appProfile]
  );

  const removeAvatar = useCallback(async () => {
    if (!user?.id) return appProfile;
    const saved = await removeUserAvatarPhoto(user.id, appProfile);
    setAppProfile(saved);
    return saved;
  }, [user?.id, appProfile]);

  const markOnboardingSeen = useCallback(async () => {
    setTourOpen(false);
    await updateAppProfile({ onboarding_seen: true });
  }, [updateAppProfile]);

  const openQuickTour = useCallback(() => {
    setTourOpen(true);
  }, []);

  const openSetupWizard = useCallback(() => {
    setWizardOpen(true);
  }, []);

  const closeSetupWizard = useCallback(() => {
    setWizardOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      appProfile,
      loading,
      tourOpen,
      setTourOpen,
      openQuickTour,
      wizardOpen,
      openSetupWizard,
      closeSetupWizard,
      markOnboardingSeen,
      updateAppProfile,
      uploadAvatar,
      removeAvatar,
      refreshAppProfile: loadAppProfile,
    }),
    [
      appProfile,
      loading,
      tourOpen,
      openQuickTour,
      wizardOpen,
      openSetupWizard,
      closeSetupWizard,
      markOnboardingSeen,
      updateAppProfile,
      uploadAvatar,
      removeAvatar,
      loadAppProfile,
    ]
  );

  return (
    <UserAppProfileContext.Provider value={value}>
      {children}
    </UserAppProfileContext.Provider>
  );
}

export function useUserAppProfile() {
  const ctx = useContext(UserAppProfileContext);
  if (!ctx) {
    return {
      appProfile: buildDefaultAppProfile(null, null),
      loading: false,
      tourOpen: false,
      setTourOpen: () => {},
      openQuickTour: () => {},
      wizardOpen: false,
      openSetupWizard: () => {},
      closeSetupWizard: () => {},
      markOnboardingSeen: async () => {},
      updateAppProfile: async () => ({}),
      uploadAvatar: async () => ({}),
      removeAvatar: async () => ({}),
      refreshAppProfile: async () => {},
    };
  }
  return ctx;
}
