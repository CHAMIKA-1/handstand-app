import { describe, it, expect, beforeEach } from 'vitest';
import {
  isNetworkError,
  localSignUp,
  localSignIn,
  localSignOut,
  localGetSession,
} from '../../lib/localAuth';
import {
  getLocalProfile,
  saveLocalProfile,
  getLocalProgression,
  saveLocalProgression,
  recordLocalWorkoutLog,
  getLocalWorkoutLogs,
  recordLocalPhaseTestResult,
  getLocalPhaseTestResults,
  recordLocalBodyMetric,
  setLocalModeEnabled,
  isLocalModeEnabled,
} from '../../lib/localStore';

describe('LocalStorage Auth & Data Layer', () => {
  beforeEach(() => {
    localSignOut();
    setLocalModeEnabled(false);
  });

  it('isNetworkError detects network failure and fetch exceptions', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkError({ message: 'NetworkError when attempting to fetch resource' })).toBe(true);
    expect(isNetworkError({ message: 'fetch failed' })).toBe(true);
    expect(isNetworkError({ status: 502 })).toBe(true);
    expect(isNetworkError(new Error('Invalid password'))).toBe(false);
  });

  it('localSignUp creates account, session, and profile', () => {
    const email = 'athlete_test@example.com';
    const password = 'secretPassword123';
    const fullName = 'Test Athlete';

    const result = localSignUp({ email, password, fullName });
    expect(result.user).toBeDefined();
    expect(result.user.email).toBe(email);
    expect(result.session).toBeDefined();
    expect(result.session.access_token).toBeDefined();

    const currentSession = localGetSession();
    expect(currentSession.user?.email).toBe(email);
  });

  it('localSignIn validates password and restores session', () => {
    const email = 'signin_test@example.com';
    const password = 'myPassword999';

    localSignUp({ email, password, fullName: 'Sign In User' });
    localSignOut();
    expect(localGetSession().user).toBeNull();

    // Successful sign in
    const signedIn = localSignIn({ email, password });
    expect(signedIn.user.email).toBe(email);
    expect(localGetSession().user?.email).toBe(email);

    // Invalid password throws error
    expect(() => localSignIn({ email, password: 'wrongPassword' })).toThrow('Invalid email or password.');
  });

  it('localStore persists profile updates and body metrics', () => {
    const userId = 'user_local_123';
    const profile = saveLocalProfile(userId, {
      full_name: 'Alex Profile',
      height_cm: 180,
      weight_kg: 75,
      disclaimer_accepted_at: '2026-11-28T00:00:00.000Z',
      screening_completed_at: '2026-11-28T00:00:00.000Z',
    });

    expect(profile.full_name).toBe('Alex Profile');
    expect(getLocalProfile(userId)?.height_cm).toBe(180);

    const metric = recordLocalBodyMetric(userId, { weight_kg: 75, measured_on: '2026-11-28' });
    expect(metric.weight_kg).toBe(75);
  });

  it('localStore persists and retrieves progression and workout logs', () => {
    const userId = 'user_prog_456';
    const initial = getLocalProgression(userId);
    expect(initial.current_unlocked_day).toBe(1);
    expect(initial.current_phase).toBe(1);

    saveLocalProgression(userId, {
      current_unlocked_day: 10,
      current_phase: 2,
      current_streak: 5,
      last_completed_on: '2026-11-27',
    });

    const updated = getLocalProgression(userId);
    expect(updated.current_unlocked_day).toBe(10);
    expect(updated.current_phase).toBe(2);

    recordLocalWorkoutLog(userId, { dayNumber: 1, exerciseId: 'pushup' });
    const logs = getLocalWorkoutLogs(userId, 1);
    expect(logs).toHaveLength(1);
    expect(logs[0].exercise_id).toBe('pushup');

    recordLocalPhaseTestResult(userId, { phase: 1, testId: 'wall_plank', value: 60, passed: true });
    const phaseTests = getLocalPhaseTestResults(userId, 1);
    expect(phaseTests).toHaveLength(1);
    expect(phaseTests[0].passed).toBe(true);
  });

  it('local mode flag can be toggled', () => {
    expect(isLocalModeEnabled()).toBe(false);
    setLocalModeEnabled(true);
    expect(isLocalModeEnabled()).toBe(true);
    setLocalModeEnabled(false);
    expect(isLocalModeEnabled()).toBe(false);
  });
});
