import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './features/navigation/AppShell';
import { AppSplashScreen } from './components/branding/AppSplashScreen';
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

// Route-level lazy chunks for ultra-fast initial boot & smooth 60fps mobile navigation
const StrengthScreen = lazy(() => import('./features/strength/StrengthScreen'));
const DailyScreen = lazy(() => import('./features/daily/DailyScreen'));
const ToolsScreen = lazy(() => import('./features/tools/ToolsScreen'));
const ProfileScreen = lazy(() => import('./features/profile/ProfileScreen'));
const AdminDashboardScreen = lazy(() => import('./features/admin/AdminDashboardScreen'));
const DayDetailScreen = lazy(() => import('./features/workout/DayDetailScreen'));
const ActiveWorkoutScreen = lazy(() => import('./features/workout/ActiveWorkoutScreen'));

function LazyScreen({ children }) {
  return <Suspense fallback={<PageLoadingSkeleton />}>{children}</Suspense>;
}

export function App() {
  return (
    <>
      <AppSplashScreen />
      <Routes>
      <Route element={<AppShell />}>
        {/* Tab 1: Handstand (eagerly loaded for instant first paint; /workout, /handstand & /roadmap cleanly aliased) */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <WorkoutScreen initialSubTab="today" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workout"
          element={
            <ProtectedRoute>
              <WorkoutScreen initialSubTab="today" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/handstand"
          element={
            <ProtectedRoute>
              <WorkoutScreen initialSubTab="today" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <ProtectedRoute>
              <WorkoutScreen initialSubTab="roadmap" />
            </ProtectedRoute>
          }
        />

        {/* Handstand Session Screens */}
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

        {/* Tab 2: Strength (6-Level Days 1–168 + Levels + My Gear) */}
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

        {/* Tab 3: Daily (Routine + Body & Bulk + Recovery; /health aliased cleanly) */}
        <Route
          path="/daily"
          element={
            <ProtectedRoute>
              <LazyScreen>
                <DailyScreen initialSubTab="routine" />
              </LazyScreen>
            </ProtectedRoute>
          }
        />
        <Route
          path="/health"
          element={
            <ProtectedRoute>
              <LazyScreen>
                <DailyScreen initialSubTab="recovery" />
              </LazyScreen>
            </ProtectedRoute>
          }
        />

        {/* Tab 4: Tools (Dedicated Pro Hub — 6 Tools Grid) */}
        <Route
          path="/tools"
          element={
            <ProtectedRoute>
              <LazyScreen>
                <ToolsScreen />
              </LazyScreen>
            </ProtectedRoute>
          }
        />

        {/* Tab 5: Profile */}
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

        {/* Admin Dashboard (strictly restricted inside AdminDashboardScreen via isAdminUser) */}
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
    </>
  );
}

export default App;
