import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Dumbbell,
  Flame,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  STRENGTH_LEVELS,
  TOTAL_STRENGTH_DAYS,
  getCycleDayForStrengthDay,
  getLevelForStrengthDay,
} from './strengthData';
import { useLanguage } from '../i18n/LanguageContext';

const CYCLE_SHORT = {
  1: { label: 'Push', dot: 'bg-[#0D5BFF]' },
  2: { label: 'Pull', dot: 'bg-[#0284C7]' },
  3: { label: 'Legs', dot: 'bg-[#D97706]' },
  4: { label: 'Rec', dot: 'bg-[#10B981]' },
};

function ExperiencedStartModal({ open, loading, onConfirm, onClose }) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const content = (
    <div
      className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Start at Level 2 Confirmation"
    >
      <div className="relative w-full max-w-sm bg-white rounded-[24px] p-5 border border-[#E8EDF5] shadow-2xl space-y-4 text-[#111827]">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close confirmation"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F1F4F9] text-[#6B7280] hover:text-[#111827] flex items-center justify-center"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] flex items-center justify-center shrink-0">
            <Dumbbell size={20} strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#0D5BFF]">
              Experienced Lifter Fast-Track
            </p>
            <h3 className="text-base font-extrabold text-[#111827] leading-tight">
              Start at Level 2 (Day 29)?
            </h3>
          </div>
        </div>

        <div className="space-y-2 text-xs text-[#6B7280] leading-relaxed">
          <p>
            Jumps your active program directly to <strong className="text-[#111827]">Level 2: Hypertrophy Volume (Day 29 — Push)</strong> with{' '}
            <span className="font-bold text-[#111827]">4 sets × 10–14 reps</span>.
          </p>
          <p className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF5] p-3 text-[11px] text-[#6B7280]">
            Level 1 (Days 1–28) remains available anytime in safe Replay Mode. Your XP stays strictly tied to real logged workouts.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="h-11 rounded-full bg-[#F1F4F9] text-[#111827] font-bold text-xs hover:bg-[#E8EDF5] transition-colors"
          >
            Stay at Day 1
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="h-11 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Unlocking...</span>
              </>
            ) : (
              <span>Start Day 29</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
}

export function StrengthLevelsTab({
  progression,
  selectedProgramDay,
  onSelectDay,
  onStartLevelTwo,
}) {
  const { t } = useLanguage();
  const unlockedDay = Number(progression?.unlocked_day) || 1;
  const completedSet = useMemo(
    () => new Set(Array.isArray(progression?.completed_days) ? progression.completed_days : []),
    [progression?.completed_days]
  );
  const currentLevelNum = getLevelForStrengthDay(unlockedDay).level;
  const endlessMasteryUnlocked =
    unlockedDay >= TOTAL_STRENGTH_DAYS && completedSet.has(TOTAL_STRENGTH_DAYS);

  const [openLevel, setOpenLevel] = useState(currentLevelNum);
  const [confirmL2Open, setConfirmL2Open] = useState(false);
  const [startingL2, setStartingL2] = useState(false);

  useEffect(() => {
    setOpenLevel(currentLevelNum);
  }, [currentLevelNum]);

  const showExperiencedBanner =
    unlockedDay === 1 && completedSet.size === 0 && typeof onStartLevelTwo === 'function';

  const totalCompletedCount = completedSet.size;
  const overallPct = Math.min(100, Math.round((totalCompletedCount / TOTAL_STRENGTH_DAYS) * 100));

  const handleConfirmL2 = async () => {
    if (startingL2) return;
    setStartingL2(true);
    try {
      await onStartLevelTwo?.();
      setConfirmL2Open(false);
      setOpenLevel(2);
    } finally {
      setStartingL2(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Clean White Overall 6-Level Progression Banner */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0D5BFF]">
              {t('strength.levelsEyebrow')}
            </p>
            <h2 className="text-base font-extrabold text-[var(--app-text,#111827)] leading-tight mt-0.5">
              {t('strength.levelsTitle')}
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] text-xs font-extrabold tabular-nums">
            Day {unlockedDay} / {TOTAL_STRENGTH_DAYS}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--app-text-secondary,#6B7280)] tabular-nums">
            <span>
              Level {currentLevelNum} of 6 • {getLevelForStrengthDay(unlockedDay).name}
            </span>
            <span className="text-[#10B981] font-bold">
              {totalCompletedCount}/{TOTAL_STRENGTH_DAYS} ({overallPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--app-subtle,#E8EDF5)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] transition-all duration-500"
              style={{ width: `${Math.max(overallPct, 2)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)] flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0D5BFF]" /> Push
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#0284C7]" /> Pull
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#D97706]" /> Legs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Recovery
          </span>
        </div>
      </div>

      {/* Endless Mastery Mode Banner */}
      {endlessMasteryUnlocked && (
        <div className="rounded-2xl p-4 bg-[#FFFBEB] border border-[#FDE68A] flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
            <Crown size={20} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#D97706]">
              All 168 Days Completed
            </p>
            <h3 className="text-sm font-extrabold text-[#111827]">Endless Mastery Mode Unlocked</h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Tap any Level 1–6 day below to replay sessions and keep progressing.
            </p>
          </div>
        </div>
      )}

      {/* Optional Experienced Lifter Start Banner (Day 1 zero-state only) */}
      {showExperiencedBanner && (
        <button
          type="button"
          onClick={() => setConfirmL2Open(true)}
          className="w-full text-left rounded-2xl px-4 py-3.5 bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE]/70 flex items-center justify-between gap-2.5 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Flame size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#111827] leading-snug">
                {t('strength.experiencedPrompt')}
              </p>
              <p className="text-[11px] text-[#0D5BFF] font-semibold mt-0.5">
                {t('strength.experiencedCta')}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#0D5BFF] text-white text-[11px] font-bold shrink-0">
            L2
          </span>
        </button>
      )}

      {/* 6 Clean White Level Accordion Roadmap Cards */}
      <div className="space-y-3">
        {STRENGTH_LEVELS.map((lvl) => {
          const days = Array.from(
            { length: lvl.endDay - lvl.startDay + 1 },
            (_, idx) => lvl.startDay + idx
          );
          const doneInLevel = days.filter((d) => completedSet.has(d)).length;
          const isLevelUnlocked = unlockedDay >= lvl.startDay;
          const isLevelDone = doneInLevel === days.length;
          const isCurrentLevel =
            unlockedDay >= lvl.startDay && unlockedDay <= lvl.endDay && !isLevelDone;
          const isExpanded = openLevel === lvl.level;

          return (
            <div
              key={lvl.level}
              className={`rounded-2xl bg-[var(--app-surface,#FFFFFF)] border overflow-hidden transition-colors shadow-[0_2px_10px_rgba(15,23,42,0.03)] ${
                isCurrentLevel
                  ? 'border-[#0D5BFF]/45'
                  : isLevelDone
                    ? 'border-emerald-200'
                    : 'border-[var(--app-border,#E8EDF5)]'
              }`}
            >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => setOpenLevel((prev) => (prev === lvl.level ? null : lvl.level))}
                className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-[var(--app-subtle,#F8FAFC)] transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 tabular-nums ${
                      isLevelDone
                        ? 'bg-emerald-50 border border-emerald-200 text-[#10B981]'
                        : isCurrentLevel
                          ? 'bg-[#0D5BFF] text-white'
                          : isLevelUnlocked
                            ? 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF]'
                            : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-muted,#9CA3AF)]'
                    }`}
                  >
                    {isLevelDone ? (
                      <Check size={18} strokeWidth={2.8} />
                    ) : isLevelUnlocked ? (
                      `L${lvl.level}`
                    ) : (
                      <Lock size={15} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-[#0D5BFF] tabular-nums">
                        Level {lvl.level} • Days {lvl.startDay}–{lvl.endDay}
                      </span>
                      {isCurrentLevel && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[10px] font-bold text-[#0D5BFF]">
                          Active
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-extrabold text-[var(--app-text,#111827)] leading-snug mt-0.5 truncate">
                      {t(lvl.nameKey)}
                    </h3>

                    <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)] mt-0.5 tabular-nums">
                      {lvl.baseSets === lvl.compoundSets
                        ? `${lvl.baseSets} sets`
                        : `${lvl.baseSets}–${lvl.compoundSets} sets`}{' '}
                      × {lvl.repsMin}–{lvl.repsMax} • {lvl.restSeconds}s rest
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                    {doneInLevel}/28
                  </span>
                  {isExpanded ? (
                    <ChevronUp size={16} className="text-[var(--app-text-muted,#9CA3AF)]" />
                  ) : (
                    <ChevronDown size={16} className="text-[var(--app-text-muted,#9CA3AF)]" />
                  )}
                </div>
              </button>

              {/* Expanded 28-Day Grid */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-[var(--app-border,#EDF0F5)] space-y-3">
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-snug">
                    {lvl.intensityCue}
                  </p>

                  <div className="grid grid-cols-4 gap-2">
                    {days.map((dayNum) => {
                      const cycleNum = getCycleDayForStrengthDay(dayNum);
                      const cycleMeta = CYCLE_SHORT[cycleNum] || CYCLE_SHORT[1];
                      const isCompleted = completedSet.has(dayNum);
                      const isActive = dayNum === unlockedDay && !endlessMasteryUnlocked;
                      const isLocked = dayNum > unlockedDay;
                      const isViewing = dayNum === selectedProgramDay;

                      return (
                        <button
                          key={dayNum}
                          type="button"
                          disabled={isLocked}
                          onClick={() => onSelectDay?.(dayNum)}
                          className={`rounded-xl p-2 border text-left flex flex-col justify-between min-h-[54px] transition-colors ${
                            isActive
                              ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                              : isCompleted
                                ? isViewing
                                  ? 'bg-[#EFF6FF] border-[#0D5BFF] text-[#0D5BFF]'
                                  : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70'
                                : 'bg-[var(--app-subtle,#F8FAFC)] border-[var(--app-border,#E8EDF5)] text-[var(--app-text-muted,#9CA3AF)] cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold tabular-nums">
                              D{dayNum}
                            </span>
                            {isCompleted ? (
                              <Check size={11} strokeWidth={3} className="text-[#10B981] shrink-0" />
                            ) : isActive ? (
                              <Play size={10} fill="currentColor" className="text-white shrink-0" />
                            ) : (
                              <Lock size={10} className="opacity-60 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isActive ? 'bg-white' : isLocked ? 'bg-[#CBD5E1]' : cycleMeta.dot
                              }`}
                            />
                            <span className="text-[10px] font-semibold truncate">
                              {cycleMeta.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {isLevelUnlocked && (
                    <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)] flex items-center gap-1.5">
                      <RotateCcw size={11} className="text-[#0D5BFF] shrink-0" />
                      <span>Tap any completed day to open it safely in Replay Mode.</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ExperiencedStartModal
        open={confirmL2Open}
        loading={startingL2}
        onConfirm={handleConfirmL2}
        onClose={() => setConfirmL2Open(false)}
      />
    </div>
  );
}
