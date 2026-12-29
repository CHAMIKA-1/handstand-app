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
  Sparkles,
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
  1: { label: 'Push', dot: 'bg-orange-400' },
  2: { label: 'Pull', dot: 'bg-cyan-400' },
  3: { label: 'Legs', dot: 'bg-violet-400' },
  4: { label: 'Rec', dot: 'bg-emerald-400' },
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
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Start at Level 2 Confirmation"
    >
      <div className="relative w-full max-w-sm strength-card rounded-3xl p-5 border border-cyan-400/45 space-y-4 celebration-modal-in">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close confirmation"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(6,182,212,0.4)]">
            <Dumbbell size={21} strokeWidth={2.3} />
          </div>
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
              Experienced Lifter Fast-Track
            </p>
            <h3 className="text-base font-black text-zinc-50 leading-tight">
              Start at Level 2 (Day 29)?
            </h3>
          </div>
        </div>

        <div className="space-y-2 text-xs text-zinc-300 leading-relaxed">
          <p>
            Jumps your active program directly to <strong className="text-cyan-200">Level 2: Hypertrophy Volume (Day 29 — Push)</strong> with{' '}
            <span className="font-mono text-zinc-100">4 sets × 10–14 reps</span>.
          </p>
          <p className="rounded-xl bg-[#070C15] border border-white/10 p-2.5 text-[11px] text-zinc-400">
            Level 1 (Days 1–28) remains available anytime in safe Replay Mode. Your XP stays strictly tied to real logged workouts.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[42px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-200 font-bold text-xs hover:bg-zinc-800 transition-colors"
          >
            Stay at Day 1
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#38BDF8] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(6,182,212,0.35)] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Unlocking...</span>
              </>
            ) : (
              <>
                <Sparkles size={14} />
                <span>Start Day 29</span>
              </>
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
      {/* Overall 6-Level Progression Banner */}
      <div className="strength-card rounded-2xl p-4 border border-amber-500/35 space-y-3 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-amber-500/15 blur-2xl" />

        <div className="relative flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
              {t('strength.levelsEyebrow')}
            </p>
            <h2 className="text-base font-black text-zinc-50 leading-tight mt-0.5">
              {t('strength.levelsTitle')}
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-200 text-[11px] font-mono font-black tabular-nums">
            Day {unlockedDay} / {TOTAL_STRENGTH_DAYS}
          </span>
        </div>

        <div className="relative space-y-1">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
            <span>
              Level {currentLevelNum} of 6 • {getLevelForStrengthDay(unlockedDay).name}
            </span>
            <span className="text-emerald-300 font-bold">
              {totalCompletedCount}/{TOTAL_STRENGTH_DAYS} ({overallPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-zinc-900 overflow-hidden border border-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#39FF14] transition-all duration-500"
              style={{ width: `${Math.max(overallPct, 2)}%` }}
            />
          </div>
        </div>

        <div className="relative flex items-center gap-3 text-[10px] font-mono text-zinc-400 flex-wrap">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-orange-400" /> Push
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400" /> Pull
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-violet-400" /> Legs
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Recovery
          </span>
        </div>
      </div>

      {/* Endless Mastery Mode Banner (After Day 168 Complete) */}
      {endlessMasteryUnlocked && (
        <div className="rounded-2xl p-4 bg-gradient-to-r from-yellow-400/20 via-[#151220] to-emerald-500/20 border border-yellow-400/55 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-yellow-300 to-amber-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(250,204,21,0.4)]">
            <Crown size={21} strokeWidth={2.3} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-mono font-black uppercase tracking-wider text-yellow-300">
              All 168 Days Conquered
            </p>
            <h3 className="text-sm font-black text-zinc-50">Endless Mastery Mode Unlocked</h3>
            <p className="text-[11px] text-zinc-300 mt-0.5">
              Tap any Level 1–6 day below to replay sessions and keep pushing your PRs and tonnage.
            </p>
          </div>
        </div>
      )}

      {/* Optional Experienced Lifter Start Banner (Day 1 zero-state only) */}
      {showExperiencedBanner && (
        <button
          type="button"
          onClick={() => setConfirmL2Open(true)}
          className="w-full text-left rounded-2xl px-3.5 py-3 bg-gradient-to-r from-cyan-500/14 via-[#091220] to-blue-500/14 border border-cyan-400/40 hover:border-cyan-300 flex items-center justify-between gap-2.5 transition-all active:scale-[0.99]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/18 border border-cyan-400/45 text-cyan-300 flex items-center justify-center shrink-0">
              <Flame size={15} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-zinc-100 leading-snug">
                {t('strength.experiencedPrompt')}
              </p>
              <p className="text-[10px] text-cyan-300 font-mono mt-0.5">
                {t('strength.experiencedCta')}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[10px] font-mono font-bold shrink-0">
            L2 →
          </span>
        </button>
      )}

      {/* 6 Level Accordion Roadmap Cards */}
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
              className={`strength-card rounded-2xl border overflow-hidden transition-all ${
                isCurrentLevel
                  ? 'border-amber-400/55 shadow-[0_0_22px_rgba(245,158,11,0.14)]'
                  : isLevelDone
                    ? 'border-emerald-400/40'
                    : isLevelUnlocked
                      ? 'border-white/15'
                      : 'border-white/[0.08] opacity-85'
              }`}
            >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => setOpenLevel((prev) => (prev === lvl.level ? null : lvl.level))}
                className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-mono font-black text-sm shrink-0 border"
                    style={
                      isLevelDone
                        ? {
                            backgroundColor: 'rgba(16,185,129,0.18)',
                            borderColor: 'rgba(52,211,153,0.55)',
                            color: '#6EE7B7',
                          }
                        : isLevelUnlocked
                          ? {
                              backgroundColor: `${lvl.accentHex}22`,
                              borderColor: `${lvl.accentHex}88`,
                              color: lvl.accentHex,
                            }
                          : {
                              backgroundColor: 'rgba(24,24,27,0.9)',
                              borderColor: 'rgba(255,255,255,0.1)',
                              color: '#71717A',
                            }
                    }
                  >
                    {isLevelDone ? (
                      <Check size={18} strokeWidth={3} />
                    ) : isLevelUnlocked ? (
                      `L${lvl.level}`
                    ) : (
                      <Lock size={15} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="text-[10px] font-mono font-black uppercase tracking-wider"
                        style={{ color: isLevelUnlocked ? lvl.accentHex : '#71717A' }}
                      >
                        Level {lvl.level} • Days {lvl.startDay}–{lvl.endDay}
                      </span>
                      {isCurrentLevel && (
                        <span className="px-1.5 py-[1px] rounded-full bg-amber-500/20 border border-amber-400/55 text-[8px] font-mono font-black text-amber-200 uppercase">
                          ACTIVE
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-black text-zinc-50 leading-snug mt-0.5 truncate">
                      {t(lvl.nameKey)}
                    </h3>

                    <div className="flex items-center gap-1.5 flex-wrap mt-1 text-[10px] font-mono text-zinc-400">
                      <span>
                        {lvl.baseSets === lvl.compoundSets
                          ? `${lvl.baseSets} sets`
                          : `${lvl.baseSets}–${lvl.compoundSets} sets`}{' '}
                        × {lvl.repsMin}–{lvl.repsMax}
                      </span>
                      <span>•</span>
                      <span>{lvl.restSeconds}s rest</span>
                      {lvl.tempoBadge && (
                        <>
                          <span>•</span>
                          <span style={{ color: lvl.secondaryHex }}>{lvl.tempoBadge}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-mono font-bold text-zinc-300 tabular-nums">
                    {doneInLevel}/28
                  </span>
                  {isExpanded ? (
                    <ChevronUp size={16} className="text-zinc-400" />
                  ) : (
                    <ChevronDown size={16} className="text-zinc-500" />
                  )}
                </div>
              </button>

              {/* Expanded 28-Day Grid (7 Cycles × 4 Days) */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-1 border-t border-white/[0.07] space-y-3">
                  <p className="text-[11px] text-zinc-400 leading-snug pt-2">
                    {lvl.intensityCue}
                  </p>

                  <div className="grid grid-cols-4 gap-1.5">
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
                          className={`rounded-xl p-2 border text-left flex flex-col justify-between min-h-[54px] transition-all ${
                            isActive
                              ? 'bg-gradient-to-br from-amber-500/25 to-orange-500/15 border-amber-400 text-zinc-50 shadow-[0_0_14px_rgba(245,158,11,0.28)]'
                              : isCompleted
                                ? isViewing
                                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                                  : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-100 hover:border-emerald-300'
                                : 'bg-[#070C14]/75 border-white/[0.06] text-zinc-600 cursor-not-allowed'
                          }`}
                          title={
                            isLocked
                              ? `Locked — Complete Day ${unlockedDay} first`
                              : isCompleted
                                ? `Day ${dayNum} (${cycleMeta.label}) — Tap for Replay Mode`
                                : `Day ${dayNum} (${cycleMeta.label}) — Active Unlocked Day`
                          }
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-mono font-black tabular-nums">
                              D{dayNum}
                            </span>
                            {isCompleted ? (
                              <Check size={11} strokeWidth={3} className="text-emerald-400 shrink-0" />
                            ) : isActive ? (
                              <Play size={10} fill="currentColor" className="text-amber-300 shrink-0" />
                            ) : (
                              <Lock size={10} className="text-zinc-600 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isLocked ? 'bg-zinc-700' : cycleMeta.dot
                              }`}
                            />
                            <span className="text-[9px] font-mono truncate opacity-90">
                              {cycleMeta.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {isLevelUnlocked && (
                    <p className="text-[10px] font-mono text-zinc-500 flex items-center gap-1.5">
                      <RotateCcw size={10} className="text-cyan-400 shrink-0" />
                      <span>Tap any completed day to open it safely in Replay / Practice Mode.</span>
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
