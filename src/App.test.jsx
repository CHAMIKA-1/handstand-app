import { describe, it, expect } from 'vitest';
import { App } from './App';
import { usePWAInstall } from './hooks/usePWAInstall';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import {
  MIN_AGE,
  DISCLAIMER_VERSION,
  HEALTH_SCREENING_QUESTIONS,
  SAFETY_DISCLAIMER_POINTS,
} from './features/auth/authConstants';
import { LoginScreen } from './features/auth/LoginScreen';
import { ResetPasswordScreen } from './features/auth/ResetPasswordScreen';
import { OnboardingScreen } from './features/auth/OnboardingScreen';
import { AuthProvider } from './features/auth/AuthProvider';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { ProfileScreen } from './features/profile/ProfileScreen';
import { WorkoutScreen } from './features/workout/WorkoutScreen';
import { DayDetailScreen } from './features/workout/DayDetailScreen';
import { PhaseTestScreen } from './features/progression/PhaseTestScreen';
import { PlacementScreen } from './features/progression/PlacementScreen';
import workoutPlan from './data/workoutPlan.json';
import phases from './data/phases.json';
import exercises from './data/exercises.json';

describe('App Shell & Curriculum Smoke Tests', () => {
  it('App component is defined and is a valid React functional component', () => {
    expect(App).toBeDefined();
    expect(typeof App).toBe('function');
  });

  it('Workout tab and progression screens are defined functional components', () => {
    expect(WorkoutScreen).toBeDefined();
    expect(typeof WorkoutScreen).toBe('function');
    expect(DayDetailScreen).toBeDefined();
    expect(typeof DayDetailScreen).toBe('function');
    expect(PhaseTestScreen).toBeDefined();
    expect(typeof PhaseTestScreen).toBe('function');
    expect(PlacementScreen).toBeDefined();
    expect(typeof PlacementScreen).toBe('function');
  });

  it('usePWAInstall hook is defined and is a function', () => {
    expect(usePWAInstall).toBeDefined();
    expect(typeof usePWAInstall).toBe('function');
  });

  it('training curriculum data files are intact and populated', () => {
    expect(workoutPlan).toHaveLength(182);
    expect(phases).toHaveLength(6);
    expect(exercises.length).toBeGreaterThanOrEqual(20);
  });
});

describe('Database & Auth Modules', () => {
  it('Supabase client is configured and exports client instance', () => {
    expect(supabase).toBeDefined();
    expect(supabase.auth).toBeDefined();
    expect(typeof isSupabaseConfigured).toBe('boolean');
  });

  it('Auth constants conform to SRS requirements', () => {
    expect(MIN_AGE).toBe(16);
    expect(DISCLAIMER_VERSION).toBe('1.0');
    expect(HEALTH_SCREENING_QUESTIONS).toHaveLength(5);
    expect(SAFETY_DISCLAIMER_POINTS.length).toBeGreaterThanOrEqual(4);
  });

  it('Auth screen components are defined and export functions', () => {
    expect(LoginScreen).toBeDefined();
    expect(typeof LoginScreen).toBe('function');
    expect(ResetPasswordScreen).toBeDefined();
    expect(typeof ResetPasswordScreen).toBe('function');
    expect(OnboardingScreen).toBeDefined();
    expect(typeof OnboardingScreen).toBe('function');
    expect(AuthProvider).toBeDefined();
    expect(typeof AuthProvider).toBe('function');
    expect(ProtectedRoute).toBeDefined();
    expect(typeof ProtectedRoute).toBe('function');
    expect(ProfileScreen).toBeDefined();
    expect(typeof ProfileScreen).toBe('function');
  });
});
