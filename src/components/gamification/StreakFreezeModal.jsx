import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, ShieldCheck, Snowflake, X } from 'lucide-react';
import { useLanguage } from '../../features/i18n/LanguageContext';

/**
 * Compact clickable pill shown next to the Streak indicator in HomeGreetingHeader & ProfileScreen.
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
      className={`inline-flex items-center gap-1 rounded-xl border font-mono font-bold transition-all active:scale-95 ${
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

/**
 * Confirmation modal to activate Weekly Streak Freeze for today.
 */
export function StreakFreezeModal({
  open,
  onClose,
  freezeState,
  streak = 0,
  trainedToday = false,
  activating = false,
  onConfirmActivate,
}) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const isFrozenToday = Boolean(freezeState?.isFrozenToday);
  const remaining = Number(freezeState?.remaining) || 0;
  const canActivate = !isFrozenToday && !trainedToday && remaining > 0;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('freeze.title')}
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0A101C] border border-sky-400/40 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden celebration-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/18 border border-sky-400/45 text-sky-300 flex items-center justify-center">
              <Snowflake size={18} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-sky-300 font-bold">
                {t('freeze.title')}
              </p>
              <h3 className="text-sm font-black text-zinc-50 leading-tight">
                {t('freeze.modalTitle')}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={activating}
            aria-label="Close streak freeze modal"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <p className="text-xs text-zinc-300 leading-relaxed">
            {t('freeze.modalDesc', { streak })}
          </p>

          <div className="rounded-xl bg-[#070C15] border border-white/10 p-3 flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-zinc-400">Weekly Balance</span>
            <span className={remaining > 0 ? 'text-sky-300 font-black' : 'text-zinc-400 font-bold'}>
              {isFrozenToday
                ? t('freeze.alreadyActive')
                : remaining > 0
                  ? '1 / 1 Free Freeze Ready'
                  : t('freeze.noneLeft')}
            </span>
          </div>

          {trainedToday && !isFrozenToday && (
            <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/35 px-3 py-2 text-[11px] text-emerald-200 flex items-center gap-2">
              <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
              <span>You already logged training today—save your freeze for a rest day!</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 p-3.5 bg-slate-950/95 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={activating}
            className="flex-1 min-h-[42px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 font-bold text-xs hover:bg-zinc-800 transition-colors"
          >
            {t('freeze.cancel')}
          </button>

          {canActivate && (
            <button
              type="button"
              onClick={onConfirmActivate}
              disabled={activating}
              className="flex-1 min-h-[42px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-400 text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(56,189,248,0.35)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
            >
              {activating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Activating...</span>
                </>
              ) : (
                <>
                  <Snowflake size={14} />
                  <span>{t('freeze.activate')}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}


export default StreakFreezeModal;
