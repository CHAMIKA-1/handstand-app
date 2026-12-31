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
    ? 'bg-sky-50 border-sky-200 text-sky-700'
    : remaining > 0
      ? 'bg-[#EEF4FF] border-[#0D5BFF]/20 text-[#0D5BFF] hover:bg-[#E0ECFF]'
      : 'bg-[var(--app-subtle,#F1F4F9)] border-[var(--app-border,#E8EDF5)] text-[var(--app-text-muted,#9CA3AF)]';

  const label = isFrozenToday
    ? t('greeting.freezeProtected')
    : remaining > 0
      ? t('greeting.freezeReady', { count: remaining })
      : t('greeting.freezeUsed');

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border font-semibold transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D5BFF]/30 ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs'
      } ${toneClass}`}
      title="Weekly Streak Freeze — refreshes every Monday"
    >
      {isFrozenToday ? (
        <ShieldCheck size={compact ? 12 : 13} strokeWidth={2.2} className="shrink-0" />
      ) : (
        <Snowflake size={compact ? 12 : 13} strokeWidth={2.2} className="shrink-0" />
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
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('freeze.title')}
    >
      <div className="w-full max-w-sm rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
              <Snowflake size={19} strokeWidth={2.1} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0D5BFF]">
                {t('freeze.title')}
              </p>
              <h3 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
                {t('freeze.modalTitle')}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={activating}
            aria-label="Close streak freeze modal"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5">
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
            {t('freeze.modalDesc', { streak })}
          </p>

          <div className="rounded-2xl bg-[var(--app-subtle,#F1F4F9)] px-3.5 py-3 flex items-center justify-between text-xs tabular-nums">
            <span className="font-semibold text-[var(--app-text-secondary,#6B7280)]">
              Weekly Balance
            </span>
            <span className={remaining > 0 ? 'text-[#0D5BFF] font-bold' : 'text-[var(--app-text-secondary,#6B7280)] font-semibold'}>
              {isFrozenToday
                ? t('freeze.alreadyActive')
                : remaining > 0
                  ? '1 / 1 Free Freeze Ready'
                  : t('freeze.noneLeft')}
            </span>
          </div>

          {trainedToday && !isFrozenToday && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
              <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
              <span>You already logged training today—save your freeze for a rest day!</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--app-border,#E8EDF5)] p-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={activating}
            className="flex-1 h-11 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-sm hover:opacity-90 transition-opacity"
          >
            {t('freeze.cancel')}
          </button>

          {canActivate && (
            <button
              type="button"
              onClick={onConfirmActivate}
              disabled={activating}
              className="flex-1 h-11 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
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
