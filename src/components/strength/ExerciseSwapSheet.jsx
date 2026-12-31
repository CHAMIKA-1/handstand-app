import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, Check, Dumbbell, RotateCcw, X } from 'lucide-react';
import { getSwapOptionsForExercise } from '../../features/strength/exerciseSwaps';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { triggerSetHaptic } from '../../lib/haptics';

/**
 * Clean Play Store bottom sheet for 1-tap Strength exercise swap (today's session only).
 */
export function ExerciseSwapSheet({
  open,
  onClose,
  originalExercise,
  activeExerciseId,
  gearConfig,
  levelNumber = 1,
  onSelectSwap,
  onResetOriginal,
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

  if (!open || !originalExercise) return null;

  const options = getSwapOptionsForExercise(
    originalExercise.id,
    gearConfig,
    levelNumber
  );
  const isSwapped = activeExerciseId && activeExerciseId !== originalExercise.id;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v6.swapTitle')}
    >
      <div className="w-full max-w-md max-h-[86dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl">
        {/* Clean Mobile Bottom-Sheet Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-4 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <ArrowLeftRight size={17} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0D5BFF]">
                {t('v6.swapEyebrow')}
              </p>
              <h2 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                {originalExercise.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close swap sheet"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-snug">
            {t('v6.swapSubtitle')}
          </p>

          {isSwapped && (
            <button
              type="button"
              onClick={() => {
                triggerSetHaptic();
                onResetOriginal?.();
                onClose?.();
              }}
              className="w-full rounded-2xl p-3.5 bg-[#EEF4FF] border border-[#0D5BFF]/30 hover:border-[#0D5BFF] text-left flex items-center justify-between gap-2.5 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#0D5BFF] flex items-center gap-1">
                  <RotateCcw size={11} />
                  <span>{t('v6.swapResetOriginal')}</span>
                </p>
                <p className="text-sm font-bold text-[var(--app-text,#111827)] mt-0.5 truncate">
                  {originalExercise.name}
                </p>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5">
                  {originalExercise.gearBadge} • {originalExercise.muscles}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#0D5BFF] text-white text-xs font-bold shrink-0">
                Restore
              </span>
            </button>
          )}

          {options.map((alt) => {
            const isSelected = activeExerciseId === alt.id;
            return (
              <button
                key={alt.id}
                type="button"
                onClick={() => {
                  triggerSetHaptic();
                  onSelectSwap?.(alt.id);
                  onClose?.();
                }}
                className={`w-full rounded-2xl p-3.5 border text-left space-y-1.5 transition-all ${
                  isSelected
                    ? 'bg-[#F5F9FF] border-2 border-[#0D5BFF]'
                    : 'bg-[var(--app-surface,#FFFFFF)] border-[var(--app-border,#E8EDF5)] hover:border-[#0D5BFF]/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] text-[11px] font-semibold">
                        <Dumbbell size={10} className="text-[#0D5BFF]" />
                        <span>{alt.gearBadge}</span>
                      </span>
                      <span className="text-[11px] text-[var(--app-text-secondary,#6B7280)] truncate">
                        {alt.muscles}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[var(--app-text,#111827)] mt-1 leading-snug">
                      {alt.name}
                    </h3>
                  </div>

                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-[#0D5BFF] text-white flex items-center justify-center shrink-0">
                      <Check size={13} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-snug">
                  {alt.swapReason}
                </p>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[var(--app-border,#E8EDF5)] p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:opacity-90 text-[var(--app-text,#111827)] font-bold text-sm transition-opacity"
          >
            {t('freeze.cancel')}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export default ExerciseSwapSheet;
