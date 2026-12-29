import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftRight, Check, Dumbbell, RotateCcw, X } from 'lucide-react';
import {
  getSwapOptionsForExercise,
} from '../../features/strength/exerciseSwaps';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { triggerSetHaptic } from '../../lib/haptics';

/**
 * Fast bottom sheet for 1-tap Strength exercise swap (today's session only).
 * Always reuses valid animated V5 Strength IDs so 2D animations, My Gear badges,
 * FormVideoModal demos, and Session Tonnage stay 100% seamless.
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
      className="fixed inset-0 z-[9999] bg-black/84 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v6.swapTitle')}
    >
      <div className="w-full max-w-md max-h-[86dvh] flex flex-col overflow-hidden rounded-3xl bg-[#090F1B] border border-amber-400/40 shadow-[0_24px_64px_rgba(0,0,0,0.92)] celebration-modal-in">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 flex items-center justify-center shrink-0">
              <ArrowLeftRight size={17} strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                {t('v6.swapEyebrow')}
              </p>
              <h2 className="text-sm font-black text-zinc-50 leading-tight truncate">
                {originalExercise.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close swap sheet"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 btn-spring"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-2.5">
          <p className="text-xs text-zinc-400 leading-snug">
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
              className="w-full rounded-2xl p-3 bg-cyan-500/12 border border-cyan-400/45 hover:border-cyan-300 text-left flex items-center justify-between gap-2.5 transition-all btn-spring"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
                  <RotateCcw size={10} />
                  <span>{t('v6.swapResetOriginal')}</span>
                </p>
                <p className="text-xs font-extrabold text-zinc-100 mt-0.5 truncate">
                  {originalExercise.name}
                </p>
                <p className="text-[10px] font-mono text-zinc-400 mt-0.5">
                  {originalExercise.gearBadge} • {originalExercise.muscles}
                </p>
              </div>
              <span className="px-2 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-[10px] font-bold shrink-0">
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
                className={`w-full rounded-2xl p-3.5 border text-left space-y-1.5 transition-all btn-spring ${
                  isSelected
                    ? 'bg-amber-500/16 border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.2)]'
                    : 'bg-[#070C15] border-white/12 hover:border-amber-400/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[10px] font-mono font-bold">
                        <Dumbbell size={10} />
                        <span>{alt.gearBadge}</span>
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400 truncate">
                        {alt.muscles}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-zinc-50 mt-1 leading-snug">
                      {alt.name}
                    </h3>
                  </div>

                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-amber-400 text-zinc-950 flex items-center justify-center shrink-0">
                      <Check size={13} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-zinc-300/90 leading-snug">
                  {alt.swapReason}
                </p>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[40px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 font-bold text-xs transition-colors"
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
