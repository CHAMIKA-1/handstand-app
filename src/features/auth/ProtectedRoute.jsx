import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { AppSplash } from '../navigation/AppSplash';

export function ProtectedRoute({ children, requireOnboarding = true }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AppSplash message="Checking session..." />;
  }

  // Not signed in
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Logged-in user who still needs onboarding
  if (user && requireOnboarding) {
    const hasOnboarded = Boolean(
      profile?.disclaimer_accepted_at && profile?.screening_completed_at
    );
    if (!hasOnboarded) {
      return <Navigate to="/onboarding" replace />;
    }
  }

  // If user is already onboarded and attempts to revisit /onboarding
  if (user && !requireOnboarding && location.pathname === '/onboarding') {
    const hasOnboarded = Boolean(
      profile?.disclaimer_accepted_at && profile?.screening_completed_at
    );
    if (hasOnboarded) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
}
