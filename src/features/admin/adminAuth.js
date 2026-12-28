function normalizeEmail(raw) {
  return String(raw || '')
    .trim()
    .replace(/^["'<]+|[>"']+$/g, '')
    .toLowerCase();
}

export function getConfiguredAdminEmail() {
  return normalizeEmail(import.meta.env.VITE_ADMIN_EMAIL);
}

export function isAdminUser(user, profile = null, session = null) {
  if (!user && !profile && !session?.user) return false;
  const adminEmail = getConfiguredAdminEmail();
  const candidates = [user?.email, session?.user?.email, profile?.email]
    .map(normalizeEmail)
    .filter(Boolean);

  const emailMatches = Boolean(adminEmail && candidates.includes(adminEmail));
  const roleMatches = profile?.role === 'admin';
  return emailMatches || roleMatches;
}
