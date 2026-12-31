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

export const AchievementBadgesGrid = memo(function AchievementBadgesGrid({
  badges = [],
  unlockedCount = 0,
  totalCount = 8,
}) {
  return (
    <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Award size={16} strokeWidth={2.1} />
          </div>
          <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            Achievement Badges
          </h3>
        </div>
        <span className="text-xs font-bold text-[#0D5BFF] bg-[#EEF4FF] px-2.5 py-0.5 rounded-full tabular-nums">
          {unlockedCount}/{totalCount}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {badges.map((badge) => {
          const Icon = ICON_MAP[badge.iconName] || Trophy;
          const pct =
            badge.target > 0
              ? Math.min(100, Math.round((badge.current / badge.target) * 100))
              : 0;

          return (
            <div
              key={badge.id}
              className={`rounded-2xl p-3 border transition-colors space-y-2 ${
                badge.unlocked
                  ? 'border-amber-200/90 bg-amber-50/40'
                  : 'border-[var(--app-border,#E8EDF5)] bg-[var(--app-subtle,#F1F4F9)]/55'
              }`}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    badge.unlocked
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-[var(--app-surface,#FFFFFF)] text-[var(--app-text-muted,#9CA3AF)] border border-[var(--app-border,#E8EDF5)]'
                  }`}
                >
                  <Icon size={17} strokeWidth={2} />
                </div>

                {badge.unlocked ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-bold text-emerald-700">
                    Unlocked
                  </span>
                ) : (
                  <Lock size={13} className="text-[var(--app-text-muted,#9CA3AF)] mt-1" />
                )}
              </div>

              <div>
                <h4
                  className={`text-xs font-bold leading-tight ${
                    badge.unlocked
                      ? 'text-[var(--app-text,#111827)]'
                      : 'text-[var(--app-text-secondary,#6B7280)]'
                  }`}
                >
                  {badge.title}
                </h4>
                <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)] mt-0.5 leading-snug">
                  {badge.requirement}
                </p>
              </div>

              <div className="space-y-1">
                <div className="h-1.5 rounded-full bg-[var(--app-border,#E8EDF5)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      badge.unlocked ? 'bg-amber-500' : 'bg-[#0D5BFF]/55'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[10px] font-semibold text-[var(--app-text-secondary,#6B7280)] tabular-nums text-right">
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
