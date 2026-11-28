function normalizeEmail(raw) {
  return String(raw || '')
    .trim()
    .replace(/^["'<]+|[>"']+$/g, '')
    .toLowerCase();
}

export function getConfiguredAdminEmail() {
  return normalizeEmail(import.meta.env.VITE_ADMIN_EMAIL);
}

export function isAdminUser(user, profile) {
  if (!user && !profile) return false;
  const adminEmail = getConfiguredAdminEmail();
  const userEmail = normalizeEmail(user?.email || profile?.email);

  const emailMatches = Boolean(adminEmail && userEmail && adminEmail === userEmail);
  const roleMatches = profile?.role === 'admin';
  return emailMatches || roleMatches;
}
