import { useEffect, useState, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { AuthContext } from './authContextDef';
import {
  isNetworkError,
  localSignUp,
  localSignIn,
  localSignOut,
  localGetSession,
  localResetPassword,
  localUpdatePassword,
} from '../../lib/localAuth';
import { isLocalModeEnabled, setLocalModeEnabled, saveLocalProfile } from '../../lib/localStore';
import { fetchUserProfile, updateUserProfile, insertUserBodyMetric } from '../profile/profileRepo';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLocalMode, setIsLocalMode] = useState(() => !isSupabaseConfigured || isLocalModeEnabled());

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }
    const data = await fetchUserProfile(userId);
    setProfile(data);
    return data;
  }, []);

  const refreshProfile = useCallback(async () => {
    return user?.id ? await fetchProfile(user.id) : null;
  }, [user?.id, fetchProfile]);

  const updateProfile = useCallback(async (updates) => {
    if (!user?.id) throw new Error('No user to update');
    const enriched = user.email ? { email: user.email, ...updates } : updates;
    const updated = await updateUserProfile(user.id, enriched);
    setProfile(updated);
    return updated;
  }, [user?.id, user?.email]);

  const recordBodyMetric = useCallback(async (metric) => {
    if (!user?.id) throw new Error('No user to record metric for');
    return await insertUserBodyMetric(user.id, metric);
  }, [user?.id]);

  useEffect(() => {
    let isMounted = true;
    const restoreLocal = () => {
      const { session: ls, user: lu } = localGetSession();
      if (!isMounted) return;
      setSession(ls);
      setUser(lu);
      if (lu) fetchProfile(lu.id).finally(() => isMounted && setLoading(false));
      else setLoading(false);
    };

    if (!isSupabaseConfigured) {
      setLocalModeEnabled(true);
      setIsLocalMode(true);
      restoreLocal();
      return;
    }

    setLocalModeEnabled(false);
    setIsLocalMode(false);

    supabase.auth
      .getSession()
      .then(({ data: { session: initSession }, error }) => {
        if (!isMounted) return;
        if (error && isNetworkError(error)) {
          setLocalModeEnabled(true);
          setIsLocalMode(true);
          restoreLocal();
          return;
        }
        if (initSession?.user) {
          setSession(initSession);
          setUser(initSession.user);
          fetchProfile(initSession.user.id).finally(() => isMounted && setLoading(false));
        } else {
          setSession(null);
          setUser(null);
          setProfile(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isNetworkError(err)) {
          setLocalModeEnabled(true);
          setIsLocalMode(true);
        }
        restoreLocal();
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!isMounted) return;
      setSession(newSession);
      const curr = newSession?.user ?? null;
      setUser(curr);
      if (curr) await fetchProfile(curr.id);
      else setProfile(null);
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [fetchProfile]);

  const signUp = useCallback(async ({ email, password, fullName, termsAccepted }) => {
    if (isSupabaseConfigured && !isLocalModeEnabled()) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, terms_accepted: Boolean(termsAccepted) } },
        });
        if (error) throw error;
        if (data?.session && data?.user) {
          setSession(data.session);
          setUser(data.user);
          await fetchProfile(data.user.id);
        }
        return data;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        setLocalModeEnabled(true);
        setIsLocalMode(true);
      }
    }
    const { user: localUser, session: localSession } = localSignUp({ email, password, fullName });
    setUser(localUser);
    setSession(localSession);
    const initialProfile = saveLocalProfile(localUser.id, { full_name: fullName, email });
    setProfile(initialProfile);
    return { user: localUser, session: localSession };
  }, [fetchProfile]);

  const signIn = useCallback(async ({ email, password }) => {
    if (isSupabaseConfigured && !isLocalModeEnabled()) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data?.session && data?.user) {
          setSession(data.session);
          setUser(data.user);
          await fetchProfile(data.user.id);
        }
        return data;
      } catch (err) {
        if (!isNetworkError(err)) throw err;
        setLocalModeEnabled(true);
        setIsLocalMode(true);
      }
    }
    const { user: localUser, session: localSession } = localSignIn({ email, password });
    setUser(localUser);
    setSession(localSession);
    await fetchProfile(localUser.id);
    return { user: localUser, session: localSession };
  }, [fetchProfile]);

  const signOut = useCallback(async () => {
    localSignOut();
    setProfile(null);
    setUser(null);
    setSession(null);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => {});
    }
  }, []);

  const resetPassword = useCallback(async (email) => {
    if (isSupabaseConfigured && !isLocalModeEnabled()) {
      try {
        const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
        return await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
      } catch (err) {
        if (!isNetworkError(err)) throw err;
      }
    }
    return localResetPassword(email);
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    if (isSupabaseConfigured && !isLocalModeEnabled()) {
      try {
        return await supabase.auth.updateUser({ password: newPassword });
      } catch (err) {
        if (!isNetworkError(err)) throw err;
      }
    }
    return localUpdatePassword(newPassword);
  }, []);

  const value = useMemo(
    () => ({
      user,
      session,
      profile,
      loading,
      isLocalMode,
      isSupabaseConfigured,
      signUp,
      signIn,
      signOut,
      resetPassword,
      updatePassword,
      refreshProfile,
      updateProfile,
      recordBodyMetric,
    }),
    [user, session, profile, loading, isLocalMode, signUp, signIn, signOut, resetPassword, updatePassword, refreshProfile, updateProfile, recordBodyMetric]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
