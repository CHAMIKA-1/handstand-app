import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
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

export function FormVideoModal({
  open,
  onClose,
  exerciseId,
  exerciseName,
  animationType = 'handstand',
  gearBadgeLabel = '',
  primaryColor = '#F59E0B',
  secondaryColor = '#06B6D4',
  slowTempo = false,
}) {
  const { lang, t } = useLanguage();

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
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${exerciseName || exerciseId} Form Breakdown`}
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-3xl bg-[#090F1B] border border-cyan-400/40 shadow-[0_24px_64px_rgba(0,0,0,0.92)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(6,182,212,0.4)]">
              <Play size={16} fill="currentColor" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                {t('v6.formModalEyebrow')}
              </p>
              <h2 className="text-sm font-black text-zinc-50 leading-tight truncate">
                {exerciseName || exerciseId}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close form breakdown"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 btn-spring"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {/* 1. Large 0.5x Slow-Mo Anatomical 2D Preview (100% Offline Ready) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 px-0.5">
              <span className="uppercase tracking-wider text-cyan-300 font-bold flex items-center gap-1">
                <Sparkles size={10} />
                <span>{t('v6.offlineSlowMo')}</span>
              </span>
              <span>0.5x Slow-Mo • Interactive</span>
            </div>

            {isStrength ? (
              <StrengthFormAnimation
                exerciseId={exerciseId}
                exerciseName={exerciseName || exerciseId}
                gearBadgeLabel={gearBadgeLabel}
                defaultSpeed={0.5}
                slowTempo={slowTempo}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
              />
            ) : (
              <div className="rounded-xl overflow-hidden border border-white/12 h-52 bg-[#060A10]">
                <ProAthleteAnimation
                  exerciseId={exerciseId}
                  exerciseName={exerciseName || exerciseId}
                  isPlaying={true}
                  defaultSpeed={0.5}
                  showControls={true}
                />
              </div>
            )}
          </div>

          {/* 2. Crisp 3-Step Form Breakdown (Setup / Execution / Avoid This Mistake) */}
          <div className="space-y-2">
            <div className="rounded-2xl bg-[#070C15] border border-cyan-400/30 p-3 flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-400/45 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5">
                <Target size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-black uppercase tracking-wider text-cyan-300">
                  1. {t('v6.stepSetup')}
                </p>
                <p className="text-xs text-zinc-200 leading-relaxed mt-0.5">{demo.setup}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#070C15] border border-emerald-400/30 p-3 flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-black uppercase tracking-wider text-emerald-300">
                  2. {t('v6.stepExecution')}
                </p>
                <p className="text-xs text-zinc-200 leading-relaxed mt-0.5">{demo.execution}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-rose-950/25 border border-rose-500/35 p-3 flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-rose-500/15 border border-rose-400/45 text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldAlert size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-black uppercase tracking-wider text-rose-300">
                  3. {t('v6.stepMistake')}
                </p>
                <p className="text-xs text-rose-100/90 leading-relaxed mt-0.5">{demo.mistake}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Footer: Real-Athlete YouTube Demo + Close */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95 space-y-2">
          <a
            href={demo.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#FF0033] via-[#E11D48] to-[#F97316] text-white font-black text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(225,29,72,0.35)] hover:brightness-110 btn-spring"
          >
            <Play size={14} fill="currentColor" />
            <span>{t('v6.watchYoutubeDemo')}</span>
            <ExternalLink size={13} />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[40px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 font-bold text-xs transition-colors"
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
