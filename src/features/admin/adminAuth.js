function normalizeEmail(raw) {
  return String(raw || '')
    .trim()
    .replace(/^["'<]+|[>"']+$/g, '')
    .toLowerCase();
}

export function getConfiguredAdminEmail() {
  return normalizeEmail(import.meta.env.VITE_ADMIN_EMAIL);
}

/**
 * Strictly restricts /admin Dashboard access to the configured VITE_ADMIN_EMAIL only.
 */
export function isAdminUser(user, profile = null, session = null) {
  if (!user && !profile && !session?.user) return false;
  const adminEmail = getConfiguredAdminEmail();
  if (!adminEmail) return false;

  const candidates = [user?.email, session?.user?.email, profile?.email]
    .map(normalizeEmail)
    .filter(Boolean);

  return candidates.includes(adminEmail);
}
