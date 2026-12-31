import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Dumbbell,
  LayoutGrid,
  Play,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useLanguage } from '../../features/i18n/LanguageContext';

const TOUR_STEPS = [
  {
    id: 'handstand',
    eyebrowKey: 'tour.step1.eyebrow',
    titleKey: 'tour.step1.title',
    descKey: 'tour.step1.desc',
    icon: Trophy,
    iconTone: 'bg-[#EEF4FF] text-[#0D5BFF]',
    bulletKeys: ['tour.step1.b1', 'tour.step1.b2'],
  },
  {
    id: 'strength',
    eyebrowKey: 'tour.step2.eyebrow',
    titleKey: 'tour.step2.title',
    descKey: 'tour.step2.desc',
    icon: Dumbbell,
    iconTone: 'bg-amber-50 text-amber-600',
    bulletKeys: ['tour.step2.b1', 'tour.step2.b2'],
  },
  {
    id: 'guided',
    eyebrowKey: 'tour.step3.eyebrow',
    titleKey: 'tour.step3.title',
    descKey: 'tour.step3.desc',
    icon: Sparkles,
    iconTone: 'bg-sky-50 text-sky-600',
    bulletKeys: ['tour.step3.b1', 'tour.step3.b2'],
  },
  {
    id: 'hubs',
    eyebrowKey: 'tour.step4.eyebrow',
    titleKey: 'tour.step4.title',
    descKey: 'tour.step4.desc',
    icon: LayoutGrid,
    iconTone: 'bg-emerald-50 text-emerald-600',
    bulletKeys: ['tour.step4.b1', 'tour.step4.b2'],
  },
];

export function QuickTourModal({ open, onComplete }) {
  const { t } = useLanguage();
  const [stepIdx, setStepIdx] = useState(0);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx] || TOUR_STEPS[0];
  const Icon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const handleFinish = () => {
    setStepIdx(0);
    onComplete?.();
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome Quick Tour"
    >
      <div className="relative w-full max-w-sm rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl p-5 overflow-hidden space-y-4">
        {/* Top Row */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-[11px] font-bold">
            <CalendarCheck2 size={12} strokeWidth={2} />
            <span>{t(step.eyebrowKey)}</span>
          </span>

          <button
            type="button"
            onClick={handleFinish}
            className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center gap-1 px-2 py-1 rounded-full hover:bg-[var(--app-subtle,#F1F4F9)] transition-colors"
          >
            <span>{t('tour.skip')}</span>
            <X size={14} />
          </button>
        </div>

        {/* Center Visual Emblem */}
        <div key={step.id} className="text-center space-y-3 py-1">
          <div
            className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${step.iconTone}`}
          >
            <Icon size={30} strokeWidth={2} />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight">
              {t(step.titleKey)}
            </h2>
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
              {t(step.descKey)}
            </p>
          </div>

          <ul className="space-y-2 text-left pt-1">
            {step.bulletKeys.map((bKey, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-2xl bg-[var(--app-subtle,#F1F4F9)] px-3.5 py-2.5 text-xs text-[var(--app-text,#111827)] leading-snug"
              >
                <CheckCircle2
                  size={15}
                  strokeWidth={2.2}
                  className="text-[#0D5BFF] shrink-0 mt-0.5"
                />
                <span>{t(bKey)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Step Indicator Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Go to step ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIdx
                  ? 'w-7 bg-[#0D5BFF]'
                  : 'w-2 bg-[var(--app-border,#E8EDF5)] hover:bg-[#9CA3AF]'
              }`}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center gap-2.5 pt-1">
          {!isFirst && (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="h-12 px-4 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-xs flex items-center gap-1 hover:opacity-90 transition-opacity"
            >
              <ArrowLeft size={14} />
              <span>{t('tour.back')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) handleFinish();
              else setStepIdx((i) => i + 1);
            }}
            className="flex-1 h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all"
          >
            {isLast ? (
              <>
                <Play size={15} fill="currentColor" />
                <span>{t('tour.startTraining')}</span>
              </>
            ) : (
              <>
                <span>{t('tour.next')}</span>
                <ArrowRight size={15} />
              </>
            )}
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

export default QuickTourModal;
