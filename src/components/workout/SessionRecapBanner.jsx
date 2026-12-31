import { useEffect, useState } from 'react';
import { Award, Crown, Flame, Sparkles } from 'lucide-react';
import { getRankForXp } from '../../features/gamification/xpRankEngine';
import { useLanguage } from '../../features/i18n/LanguageContext';

/**
 * Reusable Pro Session Performance Recap block (used inside both HandstandUnlockModal
 * and StrengthUnlockModal):
 * - Tactile `S` / `A+` Grade Badge
 * - Smooth animated XP bar (`prevXp -> newXp`) with Rank-Up celebration banner
 * - Muscles Trained tags
 * Supports `variant="light"` (V8 Clean Studio White) and `variant="dark"`.
 */
export function SessionRecapBanner({
  grade = 'S',
  xpEarned = 100,
  prevXp = 0,
  musclesTrained = [],
  variant = 'light',
}) {
  const { t } = useLanguage();
  const safePrev = Math.max(0, Number(prevXp) || 0);
  const safeGain = Math.max(0, Number(xpEarned) || 0);
  const newXp = safePrev + safeGain;

  const prevRank = getRankForXp(safePrev);
  const nextRank = getRankForXp(newXp);
  const didRankUp = nextRank.currentRank.level > prevRank.currentRank.level;

  const [barPct, setBarPct] = useState(didRankUp ? 0 : prevRank.progressPct);

  useEffect(() => {
    setBarPct(didRankUp ? 0 : prevRank.progressPct);
    const id = window.setTimeout(() => {
      setBarPct(nextRank.progressPct);
    }, 180);
    return () => window.clearTimeout(id);
  }, [prevRank.progressPct, nextRank.progressPct, didRankUp]);

  const isGradeS = grade === 'S';
  const isLight = variant === 'light';
  const tags = Array.isArray(musclesTrained) ? musclesTrained.filter(Boolean).slice(0, 5) : [];

  if (isLight) {
    return (
      <div className="space-y-2.5 text-left">
        {/* Clean White S / A+ Performance Grade + Animated XP Bar */}
        <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3 flex items-center gap-3">
          <div
            className={`w-[50px] h-[50px] min-w-[50px] rounded-xl flex flex-col items-center justify-center shrink-0 ${
              isGradeS
                ? 'bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#B45309]'
                : 'bg-[#EFF6FF] border border-[#0D5BFF]/30 text-[#0D5BFF]'
            }`}
          >
            <span className="text-[8px] font-bold uppercase tracking-wider leading-none opacity-80">
              {t('v7.recap.gradeLabel')}
            </span>
            <span className="text-xl font-extrabold leading-none tracking-tight mt-0.5 tabular-nums">
              {grade}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#111827] truncate flex items-center gap-1">
                {didRankUp ? (
                  <Crown size={13} className="text-[#D97706] shrink-0" />
                ) : (
                  <Award size={13} className="text-[#0D5BFF] shrink-0" />
                )}
                <span className="truncate">
                  Lv.{nextRank.currentRank.level} {nextRank.currentRank.title}
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[10px] font-bold text-[#0D5BFF] shrink-0 tabular-nums">
                +{safeGain} XP
              </span>
            </div>

            <div className="h-2 rounded-full bg-[#E8EDF5] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] transition-all duration-700 ease-out"
                style={{ width: `${Math.max(4, barPct)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] font-medium text-[#6B7280] tabular-nums">
              <span>{newXp.toLocaleString()} XP</span>
              <span>
                {nextRank.nextRank
                  ? `${nextRank.xpToNext.toLocaleString()} XP → ${nextRank.nextRank.title}`
                  : t('rank.maxRank')}
              </span>
            </div>
          </div>
        </div>

        {/* Clean Rank-Up Banner */}
        {didRankUp && (
          <div className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-[#B45309]">
            <Sparkles size={14} className="text-[#D97706] shrink-0" />
            <span>{t('v7.recap.rankUp', { rank: nextRank.currentRank.title })}</span>
          </div>
        )}

        {/* Subtle Muscles Trained Line */}
        {tags.length > 0 && (
          <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-[#6B7280]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#6B7280] shrink-0">
              <Flame size={12} className="text-[#D97706]" />
              <span>{t('v7.recap.musclesTrained')}:</span>
            </span>
            <span className="font-semibold text-[#111827] truncate text-right">
              {tags.join(' • ')}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 text-left">
      <div className="rounded-2xl bg-[#070C16]/95 border border-white/12 p-3 flex items-center gap-3">
        <div
          className={`w-[52px] h-[52px] min-w-[52px] rounded-2xl border flex flex-col items-center justify-center shrink-0 animate-check-pop ${
            isGradeS
              ? 'bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 border-amber-200/80 text-zinc-950'
              : 'bg-gradient-to-br from-cyan-400 via-sky-400 to-emerald-400 border-cyan-200/70 text-zinc-950'
          }`}
        >
          <span className="text-[8px] font-mono font-black uppercase tracking-wider leading-none opacity-80">
            {t('v7.recap.gradeLabel')}
          </span>
          <span className="text-2xl font-black leading-none tracking-tight mt-0.5">
            {grade}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black text-zinc-100 truncate flex items-center gap-1">
              {didRankUp ? (
                <Crown size={12} className="text-yellow-300 shrink-0" />
              ) : (
                <Award size={12} className="text-amber-300 shrink-0" />
              )}
              <span className="truncate">
                Lv.{nextRank.currentRank.level} {nextRank.currentRank.title}
              </span>
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/18 border border-emerald-400/45 text-[10px] font-mono font-black text-[#39FF14] shrink-0 tabular-nums">
              +{safeGain} XP
            </span>
          </div>

          <div className="h-2 rounded-full bg-zinc-900 border border-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-[#39FF14] to-cyan-400 transition-all duration-700 ease-out"
              style={{ width: `${Math.max(4, barPct)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
            <span>{newXp.toLocaleString()} XP</span>
            <span>
              {nextRank.nextRank
                ? `${nextRank.xpToNext.toLocaleString()} XP → ${nextRank.nextRank.title}`
                : t('rank.maxRank')}
            </span>
          </div>
        </div>
      </div>

      {didRankUp && (
        <div className="rounded-xl bg-amber-500/20 border border-yellow-400/60 px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-black text-yellow-200">
          <Sparkles size={14} className="text-yellow-300 shrink-0" />
          <span>{t('v7.recap.rankUp', { rank: nextRank.currentRank.title })}</span>
        </div>
      )}

      {tags.length > 0 && (
        <div className="rounded-xl bg-[#070C16]/85 border border-white/[0.08] px-3 py-2 space-y-1.5">
          <p className="text-[9px] font-mono font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
            <Flame size={10} className="text-rose-400" />
            <span>{t('v7.recap.musclesTrained')}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((muscle) => (
              <span
                key={muscle}
                className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-200 text-[10px] font-mono font-bold"
              >
                {muscle}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default SessionRecapBanner;
