import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { AppSplash } from '../navigation/AppSplash';
import { canAccessStrength } from './strengthAuth';

/**
 * Route guard for /strength.
 * Allows ANY authenticated user; redirects unauthenticated visitors to /login.
 */
export function StrengthRouteGuard({ children }) {
  const { user, session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AppSplash message="Loading Strength & Routine..." />;
  }

  if (!canAccessStrength(user, session)) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
