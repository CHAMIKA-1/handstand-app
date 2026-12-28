/**
 * Access helper for the Strength & Daily Routine module.
 * Unlocked for ALL authenticated users while keeping each user's data isolated by user.id.
 */
export function canAccessStrength(user, session = null) {
  return Boolean(user?.id || user?.email || session?.user?.id || session?.user?.email);
}

// Backward-compatible export alias
export function isStrengthAdminUser(user, _profile = null, session = null) {
  return canAccessStrength(user, session);
}
