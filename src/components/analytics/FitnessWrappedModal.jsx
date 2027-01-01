import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Crown,
  Dumbbell,
  Flame,
  Loader2,
  Share2,
  Sparkles,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import {
  computeFitnessWrapped,
  getCurrentYearMonth,
} from '../../features/analytics/fitnessWrappedEngine';
import { shareOrDownloadResultCard } from '../../lib/shareResultCard';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { useToast } from '../common/ToastContext';

const SLIDE_META = [
  {
    id: 'consistency',
    titleKey: 'v4.wrappedConsistency',
    iconTone: 'bg-[#EEF4FF] text-[#0D5BFF]',
    accent: '#0D5BFF',
    icon: Flame,
  },
  {
    id: 'tonnage',
    titleKey: 'v4.wrappedTonnage',
    iconTone: 'bg-amber-50 text-[#D97706]',
    accent: '#D97706',
    icon: Dumbbell,
  },
  {
    id: 'gravity',
    titleKey: 'v4.wrappedGravity',
    iconTone: 'bg-sky-50 text-[#0284C7]',
    accent: '#0284C7',
    icon: Timer,
  },
  {
    id: 'summary',
    titleKey: 'v4.wrappedSummary',
    iconTone: 'bg-amber-50 text-[#D97706]',
    accent: '#D97706',
    icon: Crown,
  },
];

export function FitnessWrappedModal({
  open,
  onClose,
  appProfile,
  progression,
  completedDays = [],
  workoutLogs = [],
  strengthLogs = [],
  routineHistory = [],
  holds = [],
  expressLogs = [],
}) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [scope, setScope] = useState('month'); // 'month' | 'all'
  const [slideIdx, setSlideIdx] = useState(0);
  const [sharing, setSharing] = useState(false);

  const currentYm = useMemo(() => getCurrentYearMonth(), []);

  const monthData = useMemo(
    () =>
      computeFitnessWrapped({
        scope: 'month',
        yearMonth: currentYm,
        progression,
        completedDays,
        workoutLogs,
        strengthLogs,
        routineHistory,
        holds,
        expressLogs,
      }),
    [currentYm, progression, completedDays, workoutLogs, strengthLogs, routineHistory, holds, expressLogs]
  );

  const allTimeData = useMemo(
    () =>
      computeFitnessWrapped({
        scope: 'all',
        yearMonth: currentYm,
        progression,
        completedDays,
        workoutLogs,
        strengthLogs,
        routineHistory,
        holds,
        expressLogs,
      }),
    [currentYm, progression, completedDays, workoutLogs, strengthLogs, routineHistory, holds, expressLogs]
  );

  useEffect(() => {
    if (!open) return undefined;
    setSlideIdx(0);
    if (monthData.isDayOneStarter && !allTimeData.isDayOneStarter) {
      setScope('all');
    } else {
      setScope('month');
    }

    const prevOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
    return () => {
      if (typeof document !== 'undefined') document.body.style.overflow = prevOverflow;
    };
  }, [open, monthData.isDayOneStarter, allTimeData.isDayOneStarter]);

  if (!open) return null;

  const data = scope === 'all' ? allTimeData : monthData;
  const slide = SLIDE_META[slideIdx] || SLIDE_META[0];
  const SlideIcon = slide.icon;

  const handleShareWrapped = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const res = await shareOrDownloadResultCard({
        eyebrow: `FITNESS WRAPPED • ${data.periodLabel}`,
        title: `${data.consistency.totalWorkouts} WORKOUTS`,
        subtitle: `${data.summary.rankTitle} • ${data.summary.totalXp.toLocaleString()} Total XP`,
        displayName: appProfile?.display_name || 'Athlete',
        streak: Math.max(1, Number(data.consistency.longestStreak) || 1),
        minutes: data.gravity.totalHandstandMinutes || data.consistency.totalWorkouts * 20,
        exercises: data.consistency.totalWorkouts,
        thirdMetricValue:
          data.ironVolume.totalTonnageKg > 0
            ? `${data.ironVolume.totalTonnageKg.toLocaleString()} kg`
            : `${data.gravity.bestHoldSec.toFixed(1)}s`,
        thirdMetricLabel:
          data.ironVolume.totalTonnageKg > 0 ? 'TONNAGE' : 'BEST HOLD',
      });

      if (res?.method === 'download') {
        showToast({
          type: 'success',
          title: 'Wrapped Story Card Saved',
          message: '1080×1920 PNG saved—ready to share!',
        });
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Share Failed',
        message: err?.message || 'Could not generate Wrapped Story Card.',
      });
    } finally {
      setSharing(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v4.wrappedTitle')}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-xl text-[var(--app-text,#111827)]">
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* Story Progress Bars + Pinned Header */}
        <div className="shrink-0 px-5 pt-3 pb-3.5 border-b border-[var(--app-border,#E8EDF5)] space-y-3">
          <div className="grid grid-cols-4 gap-1.5">
            {SLIDE_META.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className="h-1.5 rounded-full bg-[var(--app-subtle,#E8EDF5)] overflow-hidden"
              >
                <span
                  className="block h-full rounded-full transition-all duration-300"
                  style={{
                    width: idx <= slideIdx ? '100%' : '0%',
                    backgroundColor: idx === slideIdx ? '#0D5BFF' : '#93C5FD',
                  }}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
                <Sparkles size={17} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                  {t('v4.wrappedTitle')}
                </h2>
                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate">
                  {data.periodLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center p-0.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setScope('month')}
                  className={`px-2.5 py-1 rounded-full transition-colors ${
                    scope === 'month'
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)]'
                  }`}
                >
                  Month
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-2.5 py-1 rounded-full transition-colors ${
                    scope === 'all'
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)]'
                  }`}
                >
                  All-Time
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close fitness wrapped"
                className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Story Slide Stage */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          <div className="text-center space-y-2">
            <div
              className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${slide.iconTone}`}
            >
              <SlideIcon size={26} strokeWidth={2.2} />
            </div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D5BFF]">
              Slide {slideIdx + 1}/4 • {t(slide.titleKey)}
            </p>
          </div>

          {data.isDayOneStarter && slideIdx < 3 ? (
            <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-5 text-center space-y-2">
              <Calendar size={22} className="mx-auto text-[#0D5BFF]" />
              <h3 className="text-base font-extrabold text-[var(--app-text,#111827)]">
                Your Day 1 Chapter Begins!
              </h3>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
                Complete your first Handstand workout, Strength session, or Express circuit and your live Wrapped stats will appear right here automatically.
              </p>
            </div>
          ) : slideIdx === 0 ? (
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-[#EFF6FF] dark:bg-[#0D5BFF]/15 border border-[#BFDBFE] dark:border-[#0D5BFF]/30 p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#0D5BFF]">
                  Total Workouts Completed
                </p>
                <p className="text-5xl font-extrabold text-[#0D5BFF] tabular-nums mt-1">
                  {data.consistency.totalWorkouts}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5">
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">Active Days</p>
                  <p className="text-2xl font-extrabold text-[var(--app-text,#111827)] mt-0.5">
                    {data.consistency.activeDays}
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5">
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">Best Streak</p>
                  <p className="text-2xl font-extrabold text-[#D97706] mt-0.5">
                    {data.consistency.longestStreak}d
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] py-2.5">
                  <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">Handstand</p>
                  <p className="text-sm font-extrabold text-[var(--app-text,#111827)] mt-0.5">
                    {data.consistency.handstandSessions}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] py-2.5">
                  <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">Strength</p>
                  <p className="text-sm font-extrabold text-[var(--app-text,#111827)] mt-0.5">
                    {data.consistency.strengthSessions}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] py-2.5">
                  <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">100% Habits</p>
                  <p className="text-sm font-extrabold text-[var(--app-text,#111827)] mt-0.5">
                    {data.consistency.perfectRoutineDays}
                  </p>
                </div>
              </div>
            </div>
          ) : slideIdx === 1 ? (
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#D97706]">
                  Total Iron Tonnage Lifted
                </p>
                <p className="text-4xl font-extrabold text-[#D97706] tabular-nums mt-1">
                  {data.ironVolume.totalTonnageKg.toLocaleString()} kg
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5">
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">Strength Sets</p>
                  <p className="text-2xl font-extrabold text-[var(--app-text,#111827)] mt-0.5">
                    {data.ironVolume.totalStrengthSets}
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5">
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">Total Reps</p>
                  <p className="text-2xl font-extrabold text-[#0D5BFF] mt-0.5">
                    {data.ironVolume.totalStrengthReps.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--app-subtle,#F1F4F9)] px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-[var(--app-text-secondary,#6B7280)] font-medium">
                  Top Muscle Focus
                </span>
                <span className="font-extrabold text-[#0D5BFF]">
                  {data.ironVolume.topMuscleFocus}
                </span>
              </div>
            </div>
          ) : slideIdx === 2 ? (
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-[#EFF6FF] dark:bg-[#0D5BFF]/15 border border-[#BFDBFE] dark:border-[#0D5BFF]/30 p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#0D5BFF]">
                  Best Freestanding Hold PR
                </p>
                <p className="text-5xl font-extrabold text-[#0D5BFF] tabular-nums mt-1">
                  {data.gravity.bestHoldSec.toFixed(1)}s
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5">
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">Training Time</p>
                  <p className="text-2xl font-extrabold text-[var(--app-text,#111827)] mt-0.5">
                    {data.gravity.totalHandstandMinutes}m
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5">
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">Current Stage</p>
                  <p className="text-lg font-extrabold text-[#0D5BFF] mt-1">
                    P{data.gravity.currentPhase} • D{data.gravity.unlockedDay}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <div className="rounded-2xl bg-[#EFF6FF] dark:bg-[#0D5BFF]/15 border border-[#BFDBFE] dark:border-[#0D5BFF]/30 p-5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#0D5BFF]">
                  Level {data.summary.rankLevel} Athlete
                </p>
                <h3 className="text-2xl font-extrabold tracking-tight text-[var(--app-text,#111827)]">
                  {data.summary.rankTitle}
                </h3>
                <p className="text-lg font-extrabold text-[#D97706] tabular-nums">
                  {data.summary.totalXp.toLocaleString()} TOTAL XP
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5 flex flex-col items-center">
                  <Trophy size={17} className="text-[#D97706] mb-1" />
                  <p className="text-lg font-extrabold text-[var(--app-text,#111827)]">
                    {data.summary.unlockedBadges}/{data.summary.totalBadges}
                  </p>
                  <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">
                    Badges Unlocked
                  </p>
                </div>
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3.5 flex flex-col items-center">
                  <Award size={17} className="text-[#0D5BFF] mb-1" />
                  <p className="text-lg font-extrabold text-[var(--app-text,#111827)]">
                    {data.consistency.totalWorkouts}
                  </p>
                  <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)]">
                    Sessions Logged
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleShareWrapped}
                disabled={sharing}
                className="w-full h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform disabled:opacity-60"
              >
                {sharing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Rendering 1080×1920 Story PNG...</span>
                  </>
                ) : (
                  <>
                    <Share2 size={15} />
                    <span>{t('v4.wrappedShare')}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Pinned Footer Navigation */}
        <div className="shrink-0 border-t border-[var(--app-border,#E8EDF5)] p-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            disabled={slideIdx === 0}
            className="h-11 px-4 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-xs flex items-center gap-1 disabled:opacity-40"
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (slideIdx < SLIDE_META.length - 1) setSlideIdx((i) => i + 1);
              else onClose?.();
            }}
            className="flex-1 h-11 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-1 transition-colors"
          >
            <span>{slideIdx < SLIDE_META.length - 1 ? 'Next Slide' : 'Done'}</span>
            {slideIdx < SLIDE_META.length - 1 && <ChevronRight size={15} />}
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

export default FitnessWrappedModal;
