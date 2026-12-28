/**
 * 4 Neon Accent Themes driven by global CSS variables.
 * Saved per-user in user_app_profiles.accent_theme & applied instantly to :root.
 */

export const ACCENT_THEMES = [
  {
    id: 'emerald',
    label: 'Emerald Green',
    primary: '#39FF14',
    secondary: '#06B6D4',
    solid: '#22C55E',
    glow: 'rgba(57, 255, 20, 0.30)',
    soft: 'rgba(57, 255, 20, 0.14)',
    border: 'rgba(57, 255, 20, 0.45)',
    swatchGradient: 'from-[#22C55E] to-[#39FF14]',
  },
  {
    id: 'cyan',
    label: 'Electric Cyan',
    primary: '#06B6D4',
    secondary: '#38BDF8',
    solid: '#06B6D4',
    glow: 'rgba(6, 182, 212, 0.34)',
    soft: 'rgba(6, 182, 212, 0.15)',
    border: 'rgba(6, 182, 212, 0.50)',
    swatchGradient: 'from-[#06B6D4] to-[#38BDF8]',
  },
  {
    id: 'orange',
    label: 'Sunset Orange',
    primary: '#F97316',
    secondary: '#F59E0B',
    solid: '#F97316',
    glow: 'rgba(249, 115, 22, 0.34)',
    soft: 'rgba(249, 115, 22, 0.15)',
    border: 'rgba(249, 115, 22, 0.50)',
    swatchGradient: 'from-[#F97316] to-[#F59E0B]',
  },
  {
    id: 'violet',
    label: 'Neon Violet',
    primary: '#A855F7',
    secondary: '#EC4899',
    solid: '#8B5CF6',
    glow: 'rgba(168, 85, 247, 0.34)',
    soft: 'rgba(168, 85, 247, 0.16)',
    border: 'rgba(168, 85, 247, 0.50)',
    swatchGradient: 'from-[#8B5CF6] to-[#EC4899]',
  },
];

export function getAccentThemeConfig(themeId = 'emerald') {
  return ACCENT_THEMES.find((t) => t.id === themeId) || ACCENT_THEMES[0];
}

export function applyAccentTheme(themeId = 'emerald') {
  const cfg = getAccentThemeConfig(themeId);
  if (typeof document === 'undefined') return cfg;
  const root = document.documentElement;
  root.style.setProperty('--accent-primary', cfg.primary);
  root.style.setProperty('--accent-secondary', cfg.secondary);
  root.style.setProperty('--accent-solid', cfg.solid);
  root.style.setProperty('--accent-glow', cfg.glow);
  root.style.setProperty('--accent-soft', cfg.soft);
  root.style.setProperty('--accent-border', cfg.border);
  root.setAttribute('data-accent-theme', cfg.id);
  return cfg;
}
