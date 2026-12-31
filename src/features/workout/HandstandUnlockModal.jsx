import { Suspense, lazy, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Trophy,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ShareWorkoutButton } from '../../components/common/ShareWorkoutButton';
import { SessionRecapBanner } from '../../components/workout/SessionRecapBanner';
import { triggerConfettiBurst } from '../../components/common/ConfettiBurst';
import { useLanguage } from '../i18n/LanguageContext';

const BreathingVisualizerModal = lazy(() => import('../../components/wellness/BreathingVisualizerModal'));

const STUDIO_CONFETTI = [
  { x: '14%', y: '18px', color: '#0D5BFF', size: 7, rot: '18deg' },
  { x: '26%', y: '34px', color: '#F59E0B', size: 6, rot: '-24deg' },
  { x: '38%', y: '14px', color: '#38BDF8', size: 6, rot: '35deg' },
  { x: '62%', y: '16px', color: '#F59E0B', size: 7, rot: '-18deg' },
  { x: '74%', y: '32px', color: '#0D5BFF', size: 6, rot: '22deg' },
  { x: '86%', y: '20px', color: '#38BDF8', size: 7, rot: '-30deg' },
];

export function HandstandUnlockModal({
  open,
  completedDay,
  unlockedNextDay,
  streak = 0,
  isReplay = false,
  setsCompleted = 0,
  totalSets = 0,
  durationMinutes = 15,
  exerciseCount = 5,
  musclesTrained = [],
  prevXp = 0,
  xpEarned = 100,
  onGoToNextDay,
  onClose,
}) {
  const { t } = useLanguage();
  const [breatheOpen, setBreatheOpen] = useState(false);

  useEffect(() => {
    if (open && !isReplay) {
      triggerConfettiBurst({ colors: ['#0D5BFF', '#38BDF8', '#F59E0B', '#FBBF24', '#10B981'] });
    }
  }, [open, isReplay, completedDay]);

  if (!open) return null;

  const isProgramComplete = !isReplay && completedDay >= 182;
  const sessionGrade = !totalSets || setsCompleted >= totalSets ? 'S' : 'A+';
  const estMinutes = Math.max(5, Number(durationMinutes) || 15);
  const estExercises = Math.max(1, Number(exerciseCount) || 4);
  const estKcal = Math.round(estMinutes * 6.5);
  const defaultMuscles =
    Array.isArray(musclesTrained) && musclesTrained.length > 0
      ? musclesTrained
      : ['Wrists', 'Shoulders', 'Core', 'Balance'];

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isReplay ? 'Practice Complete' : 'Workout Complete'}
    >
      <div className="relative w-full max-w-sm max-h-[92dvh] overflow-y-auto bg-white rounded-[28px] p-5 border border-[#E8EDF5] shadow-2xl celebration-modal-in text-[#111827]">
        {/* Tasteful Blue & Gold Top Confetti Dots */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden">
          {STUDIO_CONFETTI.map((dot, idx) => (
            <span
              key={idx}
              className="absolute rounded-sm opacity-75"
              style={{
                left: dot.x,
                top: dot.y,
                width: dot.size,
                height: dot.size,
                backgroundColor: dot.color,
                transform: `rotate(${dot.rot})`,
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F1F4F9] text-[#6B7280] hover:text-[#111827] flex items-center justify-center z-10 transition-colors"
        >
          <X size={16} />
        </button>

        <div className="relative z-10 text-center space-y-4 pt-3">
          {/* Clean Trophy Emblem */}
          <div className="w-16 h-16 mx-auto rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#0D5BFF]">
            <Trophy size={30} strokeWidth={2} className="text-[#D97706]" />
          </div>

          {/* Headline + Day Done + Emerald Completed Badge */}
          <div className="space-y-1.5">
            <h3 className="text-2xl font-extrabold text-[#0D5BFF] tracking-tight uppercase leading-none">
              {t('v8.workoutComplete')}
            </h3>
            <p className="text-base font-extrabold text-[#111827] tracking-tight">
              {isProgramComplete
                ? 'DAY 182 DONE!'
                : t('v8.dayDone', { day: completedDay })}
            </p>
            <div className="flex items-center justify-center pt-0.5">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <CheckCircle2 size={13} strokeWidth={2.4} />
                <span>{isReplay ? 'Practice Logged' : t('v8.completedBadge')}</span>
              </span>
            </div>
          </div>

          {/* 3 Crisp White Metric Cards: MINUTES | EXERCISES | KCAL */}
          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3">
              <p className="text-lg font-extrabold text-[#111827] leading-none">
                {estMinutes}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mt-1.5">
                {t('v8.metricMinutes')}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3">
              <p className="text-lg font-extrabold text-[#111827] leading-none">
                {estExercises}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mt-1.5">
                {t('v8.metricExercises')}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] p-3">
              <p className="text-lg font-extrabold text-[#111827] leading-none">
                {estKcal}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mt-1.5">
                {t('v8.metricKcal')}
              </p>
            </div>
          </div>

          {/* Compact Royal Blue +XP Pill & Amber Streak Pill */}
          <div className="flex items-center justify-center gap-2 flex-wrap tabular-nums">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] text-xs font-bold">
              <Zap size={13} strokeWidth={2.3} />
              <span>+{xpEarned} XP</span>
            </span>
            {!isReplay && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/35 text-[#D97706] text-xs font-bold">
                <Flame size={13} strokeWidth={2.3} />
                <span>{streak}d Streak</span>
              </span>
            )}
          </div>

          {/* Clean Light Session Recap (S / A+ Grade & Animated XP Bar) */}
          <SessionRecapBanner
            variant="light"
            grade={sessionGrade}
            xpEarned={xpEarned}
            prevXp={prevXp}
            musclesTrained={defaultMuscles}
          />

          {/* Centered Official App Emblem + Motivational 1-Line Summary */}
          <div className="pt-1 flex flex-col items-center space-y-2">
            <img
              src="/images/app-logo.png"
              alt="Handstand Pro"
              className="w-16 h-16 rounded-2xl object-cover border border-[#E8EDF5] shadow-sm"
            />
            <p className="text-xs font-medium text-[#6B7280] leading-relaxed px-2">
              {isReplay
                ? `Great extra practice on Day ${completedDay}. Your active progression stays on Day ${unlockedNextDay}.`
                : isProgramComplete
                  ? 'You mastered the complete 6-Month Handstand journey.'
                  : `Day ${unlockedNextDay} is now unlocked. Consistency builds gravity mastery.`}
            </p>
          </div>

          {/* Primary Royal Blue CONTINUE Pill + Outlined SHARE RESULTS Pill */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={!isReplay && !isProgramComplete && onGoToNextDay ? onGoToNextDay : onClose}
              className="w-full h-14 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
            >
              <span>{t('v8.continueBtn')}</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </button>

            <ShareWorkoutButton
              variant="light"
              label={t('v8.shareResults')}
              eyebrow={isReplay ? 'HANDSTAND PRACTICE' : '6-MONTH HANDSTAND'}
              title={
                isReplay
                  ? `Day ${completedDay} Practice Complete`
                  : isProgramComplete
                    ? 'Day 182 Program Cleared!'
                    : `Day ${completedDay} Complete!`
              }
              subtitle={
                isReplay
                  ? 'Extra reps & balance mastery'
                  : `Day ${unlockedNextDay} Unlocked • Sequential Progression`
              }
              statLabel="ACTIVE STREAK"
              statValue={`${streak} DAYS`}
              secondaryStat={`Day ${completedDay} of 182`}
              accentPrimary="#0D5BFF"
              accentSecondary="#38BDF8"
            />

            <button
              type="button"
              onClick={() => setBreatheOpen(true)}
              className="w-full py-2 text-xs font-semibold text-[#6B7280] hover:text-[#0D5BFF] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Wind size={13} />
              <span>{t('v4.breatheBtn')} (4-7-8)</span>
            </button>
          </div>
        </div>
      </div>

      {breatheOpen && (
        <Suspense fallback={null}>
          <BreathingVisualizerModal
            open={true}
            initialMode="relax"
            onClose={() => setBreatheOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
