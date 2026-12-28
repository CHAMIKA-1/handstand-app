import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './features/navigation/AppShell';
import { WorkoutScreen } from './features/workout/WorkoutScreen';
import { PhaseTestScreen } from './features/progression/PhaseTestScreen';
import { PlacementScreen } from './features/progression/PlacementScreen';
import { StrengthRouteGuard } from './features/strength/StrengthRouteGuard';
import { LoginScreen } from './features/auth/LoginScreen';
import { ResetPasswordScreen } from './features/auth/ResetPasswordScreen';
import { OnboardingScreen } from './features/auth/OnboardingScreen';
import { TermsScreen } from './features/legal/TermsScreen';
import { PrivacyScreen } from './features/legal/PrivacyScreen';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { PageLoadingSkeleton } from './components/common/SkeletonCard';

// Route-level lazy chunks for fast initial boot on mobile
const RoadmapScreen = lazy(() => import('./features/roadmap/RoadmapScreen'));
const HealthScreen = lazy(() => import('./features/health/HealthScreen'));
const StrengthScreen = lazy(() => import('./features/strength/StrengthScreen'));
const ProfileScreen = lazy(() => import('./features/profile/ProfileScreen'));
const AdminDashboardScreen = lazy(() => import('./features/admin/AdminDashboardScreen'));
const DayDetailScreen = lazy(() => import('./features/workout/DayDetailScreen'));
const ActiveWorkoutScreen = lazy(() => import('./features/workout/ActiveWorkoutScreen'));

function LazyScreen({ children }) {
  return <Suspense fallback={<PageLoadingSkeleton />}>{children}</Suspense>;
}

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {/* Primary landing route stays eagerly loaded for instant first paint */}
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
              <LazyScreen>
                <DayDetailScreen />
              </LazyScreen>
            </ProtectedRoute>
          }
        />
        <Route
          path="/day/:dayNumber/active"
          element={
            <ProtectedRoute>
              <LazyScreen>
                <ActiveWorkoutScreen />
              </LazyScreen>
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
              <LazyScreen>
                <RoadmapScreen />
              </LazyScreen>
            </ProtectedRoute>
          }
        />
        <Route
          path="/health"
          element={
            <ProtectedRoute>
              <LazyScreen>
                <HealthScreen />
              </LazyScreen>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <LazyScreen>
                <ProfileScreen />
              </LazyScreen>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <LazyScreen>
                <AdminDashboardScreen />
              </LazyScreen>
            </ProtectedRoute>
          }
        />
        <Route
          path="/strength"
          element={
            <ProtectedRoute>
              <StrengthRouteGuard>
                <LazyScreen>
                  <StrengthScreen />
                </LazyScreen>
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
