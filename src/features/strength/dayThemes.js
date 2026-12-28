/**
 * Dynamic Day-by-Day Color Themes for the 4-Day Strength Cycle
 * (Apple Fitness / Whoop inspired vibrant dark-mode palettes)
 */

export const STRENGTH_DAY_THEMES = {
  1: {
    day: 1,
    name: 'Sunset Orange & Amber',
    primaryHex: '#F97316',
    secondaryHex: '#F59E0B',
    glowRgba: 'rgba(249, 115, 22, 0.36)',
    softGlowRgba: 'rgba(245, 158, 11, 0.18)',
    borderAccent: 'border-orange-500/45',
    pillActive:
      'bg-gradient-to-br from-[#F97316]/25 to-[#F59E0B]/20 border-[#F97316] text-amber-100 shadow-[0_0_18px_rgba(249,115,22,0.32)]',
    badgeClass: 'bg-orange-500/18 border-orange-400/50 text-amber-200',
    indexBadge: 'bg-gradient-to-br from-[#F97316] to-[#F59E0B] text-zinc-950',
    repsPill: 'bg-amber-500/15 border-amber-400/45 text-amber-200',
    accentText: 'text-[#F59E0B]',
    gradientBtn:
      'bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#FB923C] text-zinc-950 shadow-[0_0_26px_rgba(249,115,22,0.42)]',
    checkActive:
      'bg-gradient-to-br from-[#F97316] to-[#F59E0B] border-amber-300 text-zinc-950 shadow-[0_0_14px_rgba(249,115,22,0.55)]',
    rowCompleted: 'bg-orange-500/12 border-orange-500/40',
    headerAura:
      'bg-[radial-gradient(ellipse_at_top_right,rgba(249,115,22,0.24),rgba(245,158,11,0.08)_50%,transparent_75%)]',
    nowBadge: 'bg-gradient-to-r from-[#F97316] to-[#F59E0B] text-zinc-950',
  },
  2: {
    day: 2,
    name: 'Neon Cyan & Electric Blue',
    primaryHex: '#06B6D4',
    secondaryHex: '#3B82F6',
    glowRgba: 'rgba(6, 182, 212, 0.36)',
    softGlowRgba: 'rgba(59, 130, 246, 0.18)',
    borderAccent: 'border-cyan-400/45',
    pillActive:
      'bg-gradient-to-br from-[#06B6D4]/25 to-[#3B82F6]/22 border-[#06B6D4] text-cyan-100 shadow-[0_0_18px_rgba(6,182,212,0.34)]',
    badgeClass: 'bg-cyan-500/18 border-cyan-400/50 text-cyan-200',
    indexBadge: 'bg-gradient-to-br from-[#06B6D4] to-[#3B82F6] text-zinc-950',
    repsPill: 'bg-sky-500/15 border-cyan-400/45 text-cyan-200',
    accentText: 'text-[#06B6D4]',
    gradientBtn:
      'bg-gradient-to-r from-[#06B6D4] via-[#38BDF8] to-[#3B82F6] text-zinc-950 shadow-[0_0_26px_rgba(6,182,212,0.42)]',
    checkActive:
      'bg-gradient-to-br from-[#06B6D4] to-[#3B82F6] border-cyan-300 text-zinc-950 shadow-[0_0_14px_rgba(6,182,212,0.55)]',
    rowCompleted: 'bg-cyan-500/12 border-cyan-500/40',
    headerAura:
      'bg-[radial-gradient(ellipse_at_top_right,rgba(6,182,212,0.25),rgba(59,130,246,0.1)_50%,transparent_75%)]',
    nowBadge: 'bg-gradient-to-r from-[#06B6D4] to-[#3B82F6] text-zinc-950',
  },
  3: {
    day: 3,
    name: 'Electric Violet & Magenta',
    primaryHex: '#8B5CF6',
    secondaryHex: '#EC4899',
    glowRgba: 'rgba(139, 92, 246, 0.38)',
    softGlowRgba: 'rgba(236, 72, 153, 0.18)',
    borderAccent: 'border-violet-400/45',
    pillActive:
      'bg-gradient-to-br from-[#8B5CF6]/28 to-[#EC4899]/22 border-[#EC4899] text-fuchsia-100 shadow-[0_0_18px_rgba(236,72,153,0.34)]',
    badgeClass: 'bg-violet-500/20 border-fuchsia-400/50 text-fuchsia-200',
    indexBadge: 'bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] text-white',
    repsPill: 'bg-fuchsia-500/15 border-fuchsia-400/45 text-fuchsia-200',
    accentText: 'text-[#EC4899]',
    gradientBtn:
      'bg-gradient-to-r from-[#8B5CF6] via-[#C026D3] to-[#EC4899] text-white shadow-[0_0_26px_rgba(236,72,153,0.44)]',
    checkActive:
      'bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] border-pink-300 text-white shadow-[0_0_14px_rgba(236,72,153,0.58)]',
    rowCompleted: 'bg-fuchsia-500/12 border-fuchsia-500/40',
    headerAura:
      'bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.26),rgba(236,72,153,0.12)_50%,transparent_75%)]',
    nowBadge: 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-white',
  },
  4: {
    day: 4,
    name: 'Fresh Emerald & Teal',
    primaryHex: '#10B981',
    secondaryHex: '#14B8A6',
    glowRgba: 'rgba(16, 185, 129, 0.36)',
    softGlowRgba: 'rgba(20, 184, 166, 0.18)',
    borderAccent: 'border-emerald-400/45',
    pillActive:
      'bg-gradient-to-br from-[#10B981]/25 to-[#14B8A6]/20 border-[#10B981] text-emerald-100 shadow-[0_0_18px_rgba(16,185,129,0.34)]',
    badgeClass: 'bg-emerald-500/18 border-teal-400/50 text-emerald-200',
    indexBadge: 'bg-gradient-to-br from-[#10B981] to-[#14B8A6] text-zinc-950',
    repsPill: 'bg-teal-500/15 border-teal-400/45 text-teal-200',
    accentText: 'text-[#10B981]',
    gradientBtn:
      'bg-gradient-to-r from-[#10B981] via-[#14B8A6] to-[#34D399] text-zinc-950 shadow-[0_0_26px_rgba(16,185,129,0.42)]',
    checkActive:
      'bg-gradient-to-br from-[#10B981] to-[#14B8A6] border-emerald-300 text-zinc-950 shadow-[0_0_14px_rgba(16,185,129,0.55)]',
    rowCompleted: 'bg-emerald-500/12 border-emerald-500/40',
    headerAura:
      'bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.24),rgba(20,184,166,0.1)_50%,transparent_75%)]',
    nowBadge: 'bg-gradient-to-r from-[#10B981] to-[#14B8A6] text-zinc-950',
  },
};

export function getDayTheme(dayNumber) {
  return STRENGTH_DAY_THEMES[Number(dayNumber)] || STRENGTH_DAY_THEMES[1];
}
