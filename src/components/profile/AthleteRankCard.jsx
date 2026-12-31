import { Crown, Dumbbell, Mountain, Shield, Sparkles, Zap } from 'lucide-react';
import { ATHLETE_RANKS } from '../../features/gamification/xpRankEngine';
import { useLanguage } from '../../features/i18n/LanguageContext';

const RANK_ICON_MAP = {
  Zap,
  Shield,
  Mountain,
  Dumbbell,
  Sparkles,
  Crown,
};

export function RankIcon({ iconName, size = 14, strokeWidth = 2, className = '' }) {
  const Icon = RANK_ICON_MAP[iconName] || Zap;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} />;
}

/**
 * Clean rank badge pill for HomeGreetingHeader and Leaderboard rows.
 */
export function AthleteRankPill({ rank, compact = false }) {
  if (!rank) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 text-amber-800 font-semibold whitespace-nowrap tabular-nums ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      }`}
    >
      <RankIcon iconName={rank.iconName} size={compact ? 10 : 12} strokeWidth={2.2} className="text-amber-600" />
      <span>{`Lv.${rank.level} ${rank.title}`}</span>
    </span>
  );
}

/**
 * Clean Play Store Athlete Rank & XP Progress Card displayed in ProfileScreen.
 */
export function AthleteRankCard({ xpState }) {
  const { t } = useLanguage();
  if (!xpState?.currentRank) return null;

  const { totalXp, currentRank, nextRank, progressPct, xpToNext, breakdown } = xpState;

  return (
    <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-4">
      {/* Top Row: Emblem + Rank Title + Total XP */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
            <RankIcon iconName={currentRank.iconName} size={22} strokeWidth={2.1} />
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--app-text-secondary,#6B7280)]">
              {t('rank.title')}
            </p>
            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
              <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                {currentRank.title}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-[10px] font-bold tabular-nums">
                {t('rank.level', { level: currentRank.level })}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0 tabular-nums">
          <p className="text-lg font-extrabold text-[#0D5BFF] leading-none">
            {totalXp.toLocaleString()}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--app-text-muted,#9CA3AF)] mt-1">
            Total XP
          </p>
        </div>
      </div>

      {/* XP Progress Bar to Next Rank */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <span className="text-[var(--app-text-secondary,#6B7280)] font-medium">
            {nextRank
              ? t('rank.nextRank', { xp: xpToNext.toLocaleString(), rank: nextRank.title })
              : t('rank.maxRank')}
          </span>
          <span className="font-bold text-[#0D5BFF]">{progressPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-[var(--app-subtle,#F1F4F9)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0D5BFF] transition-all duration-500"
            style={{ width: `${Math.max(progressPct, totalXp > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

      {/* Compact XP Source Breakdown */}
      {breakdown && (
        <div className="grid grid-cols-5 gap-1.5 text-center tabular-nums">
          {[
            { label: 'HS', val: breakdown.handstandXp, hint: '+100/day' },
            { label: 'STR', val: breakdown.strengthXp, hint: '+100/ses' },
            { label: 'HABIT', val: breakdown.routineXp, hint: '+40/100%' },
            { label: 'HOLD', val: breakdown.holdPrXp, hint: '+5/sec' },
            { label: 'EXP', val: breakdown.expressXp, hint: '+50/exp' },
          ].map((item) => (
            <div
              key={item.label}
              title={`${item.label}: ${item.hint}`}
              className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] py-1.5 px-1"
            >
              <p className="text-[9px] font-semibold uppercase text-[var(--app-text-muted,#9CA3AF)]">
                {item.label}
              </p>
              <p className="text-[11px] font-bold text-[var(--app-text,#111827)] mt-0.5">
                +{item.val}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 6-Rank Ladder */}
      <div className="pt-3 border-t border-[var(--app-border,#E8EDF5)] space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--app-text-secondary,#6B7280)]">
          {t('rank.roadmap')}
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {ATHLETE_RANKS.map((tier) => {
            const reached = totalXp >= tier.minXp;
            const isCurrent = tier.id === currentRank.id;
            return (
              <div
                key={tier.id}
                className={`rounded-xl px-2 py-2 border flex items-center gap-1.5 transition-colors ${
                  isCurrent
                    ? 'bg-[#F5F9FF] border-[#0D5BFF] text-[#0D5BFF]'
                    : reached
                      ? 'bg-[var(--app-subtle,#F1F4F9)] border-transparent text-[var(--app-text,#111827)]'
                      : 'bg-[var(--app-subtle,#F1F4F9)]/60 border-transparent text-[var(--app-text-muted,#9CA3AF)]'
                }`}
              >
                <RankIcon
                  iconName={tier.iconName}
                  size={12}
                  strokeWidth={2.1}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold truncate leading-tight">{tier.title}</p>
                  <p className="text-[9px] opacity-80 tabular-nums">
                    {tier.minXp.toLocaleString()}+ XP
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
