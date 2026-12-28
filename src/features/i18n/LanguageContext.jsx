import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useUserAppProfile } from '../profile/UserAppProfileContext';
import {
  getStoredLanguage,
  setStoredLanguage,
  translate,
  EXERCISE_SINHALA_CUES,
} from '../../lib/i18n';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const { appProfile, updateAppProfile } = useUserAppProfile();
  const [lang, setLangState] = useState(() => getStoredLanguage());

  // Sync language whenever user's profile loads or changes across devices
  useEffect(() => {
    const profileLang = appProfile?.language;
    if (profileLang === 'en' || profileLang === 'si') {
      setLangState(profileLang);
      setStoredLanguage(profileLang);
    }
  }, [appProfile?.language]);

  // Reflect active language on <html lang="...">
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'si' ? 'si' : 'en';
    }
  }, [lang]);

  const setLang = useCallback(
    async (nextLang) => {
      const safe = nextLang === 'si' ? 'si' : 'en';
      setLangState(safe);
      setStoredLanguage(safe);
      try {
        await updateAppProfile({ language: safe });
      } catch {
        // LocalStorage fallback already updated
      }
      return safe;
    },
    [updateAppProfile]
  );

  const toggleLang = useCallback(() => {
    return setLang(lang === 'si' ? 'en' : 'si');
  }, [lang, setLang]);

  const t = useCallback(
    (key, params) => translate(lang, key, params),
    [lang]
  );

  const getExerciseSubtitle = useCallback(
    (exerciseId) => (lang === 'si' ? EXERCISE_SINHALA_CUES[exerciseId] || '' : ''),
    [lang]
  );

  const value = useMemo(
    () => ({
      lang,
      isSinhala: lang === 'si',
      setLang,
      toggleLang,
      t,
      getExerciseSubtitle,
    }),
    [lang, setLang, toggleLang, t, getExerciseSubtitle]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      isSinhala: false,
      setLang: async () => 'en',
      toggleLang: async () => 'en',
      t: (key, params) => translate('en', key, params),
      getExerciseSubtitle: () => '',
    };
  }
  return ctx;
}
