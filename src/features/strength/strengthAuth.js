import { getConfiguredAdminEmail, isAdminUser } from '../admin/adminAuth';

function normalizeEmail(raw) {
  return String(raw || '')
    .trim()
    .replace(/^["'<]+|[>"']+$/g, '')
    .toLowerCase();
}

/**
 * Private Strength & Daily Routine visibility guard.
 * Uses the exact same normalized email & admin check as adminAuth.js,
 * checking user.email, session.user.email, profile.email, and admin role.
 */
export function isStrengthAdminUser(user, profile = null, session = null) {
  if (!user && !profile && !session?.user) return false;

  const adminEmail = getConfiguredAdminEmail();
  const emails = [user?.email, session?.user?.email, profile?.email]
    .map(normalizeEmail)
    .filter(Boolean);

  if (adminEmail && emails.includes(adminEmail)) {
    return true;
  }

  return isAdminUser(user, profile, session);
}
