import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './features/navigation/AppShell';
import { WorkoutScreen } from './features/workout/WorkoutScreen';
import { DayDetailScreen } from './features/workout/DayDetailScreen';
import { ActiveWorkoutScreen } from './features/workout/ActiveWorkoutScreen';
import { PhaseTestScreen } from './features/progression/PhaseTestScreen';
import { PlacementScreen } from './features/progression/PlacementScreen';
import { RoadmapScreen } from './features/roadmap/RoadmapScreen';
import { HealthScreen } from './features/health/HealthScreen';
import { ProfileScreen } from './features/profile/ProfileScreen';
import { AdminDashboardScreen } from './features/admin/AdminDashboardScreen';
import { StrengthScreen } from './features/strength/StrengthScreen';
import { StrengthRouteGuard } from './features/strength/StrengthRouteGuard';
import { LoginScreen } from './features/auth/LoginScreen';
import { ResetPasswordScreen } from './features/auth/ResetPasswordScreen';
import { OnboardingScreen } from './features/auth/OnboardingScreen';
import { TermsScreen } from './features/legal/TermsScreen';
import { PrivacyScreen } from './features/legal/PrivacyScreen';
import { ProtectedRoute } from './features/auth/ProtectedRoute';

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {/* Core app routes guarded by ProtectedRoute */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <WorkoutScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/day/:dayNumber"
          element={
            <ProtectedRoute>
              <DayDetailScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/day/:dayNumber/active"
          element={
            <ProtectedRoute>
              <ActiveWorkoutScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/phase-test/:phase"
          element={
            <ProtectedRoute>
              <PhaseTestScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/placement"
          element={
            <ProtectedRoute>
              <PlacementScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <ProtectedRoute>
              <RoadmapScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/health"
          element={
            <ProtectedRoute>
              <HealthScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfileScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboardScreen />
            </ProtectedRoute>
          }
        />
        <Route
          path="/strength"
          element={
            <ProtectedRoute>
              <StrengthRouteGuard>
                <StrengthScreen />
              </StrengthRouteGuard>
            </ProtectedRoute>
          }
        />

        {/* Auth routes */}
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/reset-password" element={<ResetPasswordScreen />} />

        {/* Onboarding screen requires authenticated user */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute requireOnboarding={false}>
              <OnboardingScreen />
            </ProtectedRoute>
          }
        />

        {/* Legal routes */}
        <Route path="/terms" element={<TermsScreen />} />
        <Route path="/privacy" element={<PrivacyScreen />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
