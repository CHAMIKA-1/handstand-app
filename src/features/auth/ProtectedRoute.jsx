import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { Loader2 } from 'lucide-react';

export function ProtectedRoute({ children, requireOnboarding = true }) {
  const { user, profile, loading, isGuest } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-zinc-400 gap-3">
        <Loader2 size={28} className="text-neon animate-spin" />
        <p className="text-xs font-mono text-zinc-500">Checking session...</p>
      </div>
    );
  }

  // Not signed in and not in guest mode
  if (!user && !isGuest) {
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
