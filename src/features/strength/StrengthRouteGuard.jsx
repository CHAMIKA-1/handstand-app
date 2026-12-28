import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { isStrengthAdminUser } from './strengthAuth';

/**
 * Private route guard ensuring non-admin users never mount or view the Strength module.
 */
export function StrengthRouteGuard({ children }) {
  const { user } = useAuth();
  if (!isStrengthAdminUser(user)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
