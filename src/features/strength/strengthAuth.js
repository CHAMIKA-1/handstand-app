function normalizeEmail(raw) {
  return String(raw || '')
    .trim()
    .replace(/^["'<]+|[>"']+$/g, '')
    .toLowerCase();
}

/**
 * Private Strength & Daily Routine visibility guard.
 * Strictly requires the logged-in user's email to match VITE_ADMIN_EMAIL.
 */
export function isStrengthAdminUser(user) {
  if (!user?.email) return false;
  const adminEmail = normalizeEmail(import.meta.env.VITE_ADMIN_EMAIL);
  if (!adminEmail) return false;
  return normalizeEmail(user.email) === adminEmail;
}
