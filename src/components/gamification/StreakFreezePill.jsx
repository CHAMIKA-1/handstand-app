import { ShieldCheck, Snowflake } from 'lucide-react';
import { useLanguage } from '../../features/i18n/LanguageContext';

/**
 * Compact clickable pill shown next to the Streak indicator in HomeGreetingHeader & ProfileScreen.
 * Kept in its own tiny file so StreakFreezeModal stays 100% lazy-loaded on demand.
 */
export function StreakFreezePill({ freezeState, onClick, compact = false }) {
  const { t } = useLanguage();
  if (!freezeState) return null;

  const isFrozenToday = Boolean(freezeState.isFrozenToday);
  const remaining = Number(freezeState.remaining) || 0;

  const toneClass = isFrozenToday
    ? 'bg-cyan-500/20 border-cyan-400/55 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.28)]'
    : remaining > 0
      ? 'bg-sky-500/12 border-sky-400/40 text-sky-200 hover:bg-sky-500/22'
      : 'bg-zinc-900/90 border-white/10 text-zinc-500';

  const label = isFrozenToday
    ? t('greeting.freezeProtected')
    : remaining > 0
      ? t('greeting.freezeReady', { count: remaining })
      : t('greeting.freezeUsed');

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-xl border font-mono font-bold transition-transform duration-150 ease-out active:scale-95 ${
        compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
      } ${toneClass}`}
      title="Weekly Streak Freeze — refreshes every Monday"
    >
      {isFrozenToday ? (
        <ShieldCheck size={compact ? 11 : 13} strokeWidth={2.2} className="text-cyan-300 shrink-0" />
      ) : (
        <Snowflake size={compact ? 11 : 13} strokeWidth={2.2} className="text-sky-300 shrink-0" />
      )}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}
