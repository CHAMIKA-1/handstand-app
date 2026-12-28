import { memo } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Dumbbell,
  Flame,
  Lock,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  zap: Zap,
  flame: Flame,
  dumbbell: Dumbbell,
  target: Target,
  timer: Timer,
  check: CheckCircle2,
  trophy: Trophy,
  crown: Crown,
};

const ACCENT_STYLES = {
  emerald: {
    card: 'border-emerald-400/50 bg-emerald-950/25 shadow-[0_0_18px_rgba(34,197,94,0.16)]',
    icon: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300',
    bar: 'bg-gradient-to-r from-[#22C55E] to-[#39FF14]',
  },
  orange: {
    card: 'border-orange-400/50 bg-orange-950/25 shadow-[0_0_18px_rgba(249,115,22,0.16)]',
    icon: 'bg-orange-500/20 border-orange-400/50 text-orange-300',
    bar: 'bg-gradient-to-r from-[#F97316] to-[#F59E0B]',
  },
  amber: {
    card: 'border-amber-400/50 bg-amber-950/25 shadow-[0_0_18px_rgba(245,158,11,0.16)]',
    icon: 'bg-amber-500/20 border-amber-400/50 text-amber-300',
    bar: 'bg-gradient-to-r from-[#F59E0B] to-[#FACC15]',
  },
  cyan: {
    card: 'border-cyan-400/50 bg-cyan-950/25 shadow-[0_0_18px_rgba(6,182,212,0.16)]',
    icon: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300',
    bar: 'bg-gradient-to-r from-[#06B6D4] to-[#38BDF8]',
  },
  sky: {
    card: 'border-sky-400/50 bg-sky-950/25 shadow-[0_0_18px_rgba(56,189,248,0.16)]',
    icon: 'bg-sky-500/20 border-sky-400/50 text-sky-300',
    bar: 'bg-gradient-to-r from-[#38BDF8] to-[#3B82F6]',
  },
  teal: {
    card: 'border-teal-400/50 bg-teal-950/25 shadow-[0_0_18px_rgba(20,184,166,0.16)]',
    icon: 'bg-teal-500/20 border-teal-400/50 text-teal-300',
    bar: 'bg-gradient-to-r from-[#14B8A6] to-[#10B981]',
  },
  violet: {
    card: 'border-violet-400/50 bg-violet-950/25 shadow-[0_0_18px_rgba(139,92,246,0.18)]',
    icon: 'bg-violet-500/20 border-violet-400/50 text-violet-300',
    bar: 'bg-gradient-to-r from-[#8B5CF6] to-[#A855F7]',
  },
  magenta: {
    card: 'border-fuchsia-400/50 bg-fuchsia-950/25 shadow-[0_0_18px_rgba(236,72,153,0.18)]',
    icon: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-300',
    bar: 'bg-gradient-to-r from-[#A855F7] to-[#EC4899]',
  },
};

export const AchievementBadgesGrid = memo(function AchievementBadgesGrid({ badges = [], unlockedCount = 0, totalCount = 8 }) {
  return (
    <div className="pro-card rounded-2xl p-4 space-y-3 border-white/12">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-mono font-bold uppercase tracking-wider">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center">
            <Award size={14} strokeWidth={2} />
          </div>
          <span>Achievement Badges</span>
        </div>
        <span className="text-[11px] font-mono font-bold text-zinc-300 tabular-nums px-2 py-0.5 rounded-full bg-zinc-900 border border-white/10">
          {unlockedCount}/{totalCount}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {badges.map((badge) => {
          const Icon = ICON_MAP[badge.iconName] || Trophy;
          const style = ACCENT_STYLES[badge.accent] || ACCENT_STYLES.emerald;
          const pct =
            badge.target > 0
              ? Math.min(100, Math.round((badge.current / badge.target) * 100))
              : 0;

          return (
            <div
              key={badge.id}
              className={`rounded-2xl p-3 border transition-all space-y-2 ${
                badge.unlocked
                  ? style.card
                  : 'border-white/[0.07] bg-[#070C14]/80 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                    badge.unlocked
                      ? style.icon
                      : 'bg-zinc-900 border-white/10 text-zinc-500'
                  }`}
                >
                  <Icon size={17} strokeWidth={1.9} />
                </div>

                {badge.unlocked ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[9px] font-mono font-bold text-emerald-300 uppercase">
                    Unlocked
                  </span>
                ) : (
                  <Lock size={12} className="text-zinc-600 mt-1" />
                )}
              </div>

              <div>
                <h4
                  className={`text-xs font-extrabold leading-tight ${
                    badge.unlocked ? 'text-zinc-50' : 'text-zinc-400'
                  }`}
                >
                  {badge.title}
                </h4>
                <p className="text-[10px] text-zinc-500 mt-0.5 leading-snug">
                  {badge.requirement}
                </p>
              </div>

              <div className="space-y-1">
                <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      badge.unlocked ? style.bar : 'bg-zinc-700'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[9px] font-mono text-zinc-400 tabular-nums text-right">
                  {badge.progressLabel}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
