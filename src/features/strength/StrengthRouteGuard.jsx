import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { AppSplash } from '../navigation/AppSplash';
import { isStrengthAdminUser } from './strengthAuth';

/**
 * Private route guard ensuring non-admin users never mount or view the Strength module.
 * Waits for auth hydration on direct /strength refresh before redirecting.
 */
export function StrengthRouteGuard({ children }) {
  const { user, profile, session, loading } = useAuth();

  if (loading) {
    return <AppSplash message="Verifying private module access..." />;
  }

  if (!isStrengthAdminUser(user, profile, session)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
