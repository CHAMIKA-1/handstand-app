import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Play,
  ShieldAlert,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { ProAthleteAnimation } from '../../features/workout/ProAthleteAnimation';
import { StrengthFormAnimation } from '../strength/StrengthFormAnimation';
import { getExerciseFormDemo } from '../../lib/exerciseVideoDemos';
import { useLanguage } from '../../features/i18n/LanguageContext';

const ALIGNMENT_STORAGE_KEY = 'v8_pro_alignment_overlay';

function readAlignmentPref() {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(ALIGNMENT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function FormVideoModal({
  open,
  onClose,
  exerciseId,
  exerciseName,
  animationType = 'handstand',
  gearBadgeLabel = '',
  primaryColor = '#0D5BFF',
  secondaryColor = '#38BDF8',
  slowTempo = false,
}) {
  const { lang, t } = useLanguage();
  const [showAlignment, setShowAlignment] = useState(readAlignmentPref);

  useEffect(() => {
    if (open) {
      setShowAlignment(readAlignmentPref());
    }
  }, [open]);

  const toggleAlignment = () => {
    setShowAlignment((prev) => {
      const next = !prev;
      try {
        window.localStorage?.setItem(ALIGNMENT_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const demo = getExerciseFormDemo(exerciseId, exerciseName, lang);
  const isStrength = animationType === 'strength';

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${exerciseName || exerciseId} Form Breakdown`}
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl celebration-modal-in">
        {/* Pinned Clean Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-4 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Play size={16} fill="currentColor" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D5BFF]">
                {t('v6.formModalEyebrow')}
              </p>
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                {exerciseName || exerciseId}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close form breakdown"
            className="w-9 h-9 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center shrink-0 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* 1. Large 0.5x Slow-Mo Anatomical 2D Preview (100% Offline Ready) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] px-0.5">
              <span className="uppercase tracking-wider text-[#0D5BFF] font-bold flex items-center gap-1">
                <Sparkles size={11} />
                <span>{t('v6.offlineSlowMo')}</span>
              </span>
              <button
                type="button"
                onClick={toggleAlignment}
                aria-pressed={showAlignment}
                className={`h-7 px-2.5 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
                  showAlignment
                    ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                    : 'bg-[var(--app-subtle,#F1F4F9)] border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF]'
                }`}
              >
                <Crosshair size={11} strokeWidth={2.2} />
                <span>{t('v85.alignmentToggle')}</span>
              </button>
            </div>

            {isStrength ? (
              <StrengthFormAnimation
                exerciseId={exerciseId}
                exerciseName={exerciseName || exerciseId}
                gearBadgeLabel={gearBadgeLabel}
                defaultSpeed={0.5}
                slowTempo={slowTempo}
                showBreathCue={true}
                showAlignment={showAlignment}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
              />
            ) : (
              <div className="rounded-2xl overflow-hidden border border-[var(--app-border,#E8EDF5)] h-52 bg-[#F8FAFC] v8-studio-stage">
                <ProAthleteAnimation
                  exerciseId={exerciseId}
                  exerciseName={exerciseName || exerciseId}
                  isPlaying={true}
                  defaultSpeed={0.5}
                  showControls={true}
                  showBreathCue={true}
                  showAlignment={showAlignment}
                />
              </div>
            )}
          </div>

          {/* 2. Crisp 3-Step Form Breakdown (Setup / Execution / Avoid This Mistake) */}
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] text-[#0D5BFF] flex items-center justify-center shrink-0 mt-0.5">
                <Target size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0D5BFF]">
                  1. {t('v6.stepSetup')}
                </p>
                <p className="text-xs text-[var(--app-text,#111827)] leading-relaxed mt-0.5">
                  {demo.setup}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600">
                  2. {t('v6.stepExecution')}
                </p>
                <p className="text-xs text-[var(--app-text,#111827)] leading-relaxed mt-0.5">
                  {demo.execution}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-rose-50 border border-rose-200/80 p-3.5 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldAlert size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-600">
                  3. {t('v6.stepMistake')}
                </p>
                <p className="text-xs text-rose-700 leading-relaxed mt-0.5">
                  {demo.mistake}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Footer: Real-Athlete YouTube Demo + Close */}
        <div className="shrink-0 border-t border-[var(--app-border,#E8EDF5)] px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] space-y-2.5">
          <a
            href={demo.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
          >
            <Play size={14} fill="currentColor" />
            <span>{t('v6.watchYoutubeDemo')}</span>
            <ExternalLink size={13} />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-xs transition-colors"
          >
            {t('leaderboard.close')}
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

export default FormVideoModal;
