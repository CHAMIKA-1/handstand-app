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
 * Compact glowing rank badge pill for HomeGreetingHeader and Leaderboard rows.
 */
export function AthleteRankPill({ rank, compact = false }) {
  if (!rank) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-mono font-bold whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[10px]'
      } ${rank.badgeClass}`}
      style={{ boxShadow: `0 0 12px ${rank.glowRgba}` }}
    >
      <RankIcon iconName={rank.iconName} size={compact ? 10 : 11} strokeWidth={2.2} />
      <span>{`Lv.${rank.level} ${rank.title}`}</span>
    </span>
  );
}

/**
 * Rich glowing Athlete Rank & XP Progress Card displayed in ProfileScreen.
 */
export function AthleteRankCard({ xpState }) {
  const { t } = useLanguage();
  if (!xpState?.currentRank) return null;

  const { totalXp, currentRank, nextRank, progressPct, xpToNext, breakdown } = xpState;

  return (
    <div
      className="pro-card rounded-2xl p-4 space-y-3.5 relative overflow-hidden border-white/15"
      style={{ boxShadow: `0 0 28px ${currentRank.glowRgba}` }}
    >
      {/* Subtle tier aura */}
      <div
        className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full blur-3xl opacity-25"
        style={{ backgroundColor: currentRank.primaryHex }}
      />

      {/* Top Row: Emblem + Rank Title + Total XP */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${currentRank.gradient} text-zinc-950 flex items-center justify-center shrink-0 shadow-lg`}
            style={{ boxShadow: `0 0 20px ${currentRank.glowRgba}` }}
          >
            <RankIcon iconName={currentRank.iconName} size={23} strokeWidth={2.3} />
          </div>

          <div className="min-w-0">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
              {t('rank.title')}
            </p>
            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
              <h3 className="text-base font-black text-zinc-50 leading-tight truncate">
                {currentRank.title}
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-extrabold ${currentRank.badgeClass}`}
              >
                {t('rank.level', { level: currentRank.level })}
              </span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0 tabular-nums">
          <p
            className="text-lg font-mono font-black leading-none"
            style={{ color: currentRank.primaryHex }}
          >
            {totalXp.toLocaleString()}
          </p>
          <p className="text-[10px] font-mono text-zinc-400 mt-0.5">TOTAL XP</p>
        </div>
      </div>

      {/* XP Progress Bar to Next Rank */}
      <div className="relative space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
          <span className="text-zinc-300 font-semibold">
            {nextRank
              ? t('rank.nextRank', { xp: xpToNext.toLocaleString(), rank: nextRank.title })
              : t('rank.maxRank')}
          </span>
          <span className="font-bold" style={{ color: currentRank.primaryHex }}>
            {progressPct}%
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-zinc-900/95 border border-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${currentRank.gradient} transition-all duration-500`}
            style={{ width: `${Math.max(progressPct, totalXp > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

      {/* Compact XP Source Pills */}
      {breakdown && (
        <div className="relative grid grid-cols-5 gap-1 text-center tabular-nums">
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
              className="rounded-xl bg-[#070C14]/85 border border-white/[0.08] py-1.5 px-1"
            >
              <p className="text-[8px] font-mono uppercase text-zinc-500">{item.label}</p>
              <p className="text-[10px] font-mono font-extrabold text-zinc-200 mt-0.5">
                +{item.val}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 6-Rank Roadmap Preview */}
      <div className="relative pt-2.5 border-t border-white/10 space-y-1.5">
        <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400">
          {t('rank.roadmap')}
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {ATHLETE_RANKS.map((tier) => {
            const reached = totalXp >= tier.minXp;
            const isCurrent = tier.id === currentRank.id;
            return (
              <div
                key={tier.id}
                className={`rounded-xl px-2 py-1.5 border flex items-center gap-1.5 transition-all ${
                  isCurrent
                    ? `${tier.badgeClass} shadow-sm`
                    : reached
                      ? 'bg-white/[0.05] border-white/15 text-zinc-200'
                      : 'bg-[#070C14]/65 border-white/[0.06] text-zinc-500 opacity-75'
                }`}
              >
                <RankIcon
                  iconName={tier.iconName}
                  size={12}
                  strokeWidth={2.2}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[9px] font-bold truncate leading-tight">{tier.title}</p>
                  <p className="text-[8px] font-mono opacity-80 tabular-nums">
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
