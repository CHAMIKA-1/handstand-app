import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Dumbbell,
  Play,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';

const TOUR_STEPS = [
  {
    id: 'handstand',
    eyebrow: 'Step 1 of 3 • Workout Tab',
    title: '6-Month Handstand Progression',
    description:
      'Follow a structured Day 1 → Day 182 sequential unlock path across 6 training phases. Complete today’s session to unlock tomorrow—and safely replay any completed day anytime without losing progress.',
    icon: Trophy,
    accentClasses: 'from-[#22C55E] to-[#39FF14] text-zinc-950',
    badgeBorder: 'border-emerald-400/45 bg-emerald-500/12 text-emerald-300',
    bullets: [
      'Sequential unlock keeps form & wrist strength progressing safely',
      'Built-in Freestanding Hold stopwatch tracks your Personal Best curve',
    ],
  },
  {
    id: 'strength',
    eyebrow: 'Step 2 of 3 • Strength Tab',
    title: '4-Day Strength & Daily Routine',
    description:
      'Pair your handstand skills with a 4-day Dumbbell & Bodyweight strength cycle (Push, Pull, Legs & Core, Rest Day), a customizable Daily Routine timeline, and a Bulk Weight progress tracker.',
    icon: Dumbbell,
    accentClasses: 'from-[#F97316] to-[#F59E0B] text-zinc-950',
    badgeBorder: 'border-amber-400/45 bg-amber-500/12 text-amber-300',
    bullets: [
      'Completion-based cycle—missed days never skip a muscle group',
      'Customize your Daily Routine by adding personal habits anytime',
    ],
  },
  {
    id: 'coaching',
    eyebrow: 'Step 3 of 3 • Smart Coaching',
    title: 'Live Animations, Timers & Cloud Sync',
    description:
      'Every single exercise includes a smooth 2D form animation with Play/Pause and 0.5x Slow-Mo, interactive Hold & Rest timers with audio cues and haptics, progressive overload hints, and automatic Cloud Sync.',
    icon: Sparkles,
    accentClasses: 'from-[#06B6D4] to-[#8B5CF6] text-white',
    badgeBorder: 'border-cyan-400/45 bg-cyan-500/12 text-cyan-300',
    bullets: [
      'Tap any set checkbox to auto-start your glowing circular Rest Timer',
      'Works offline and syncs automatically when back online',
    ],
  },
];

export function QuickTourModal({ open, onComplete }) {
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

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome Quick Tour"
    >
      <div className="relative w-full max-w-sm pro-card rounded-3xl p-5 border border-white/15 overflow-hidden celebration-modal-in space-y-4">
        {/* Skip Button */}
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider ${step.badgeBorder}`}
          >
            <CalendarCheck2 size={11} strokeWidth={2} />
            <span>{step.eyebrow}</span>
          </span>

          <button
            type="button"
            onClick={handleFinish}
            className="text-[11px] font-semibold text-zinc-400 hover:text-zinc-100 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            <span>Skip</span>
            <X size={13} />
          </button>
        </div>

        {/* Center Visual Emblem */}
        <div key={step.id} className="text-center space-y-3 py-1 celebration-modal-in">
          <div
            className={`w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br flex items-center justify-center shadow-xl ${step.accentClasses}`}
          >
            <Icon size={30} strokeWidth={2} />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xl font-black text-zinc-50 leading-tight">{step.title}</h2>
            <p className="text-xs text-zinc-300 leading-relaxed">{step.description}</p>
          </div>

          <ul className="space-y-1.5 text-left pt-1">
            {step.bullets.map((b, i) => (
              <li
                key={i}
                className="flex items-start gap-2 rounded-xl bg-[#070C14]/85 border border-white/[0.08] px-3 py-2 text-[11px] text-zinc-200 leading-snug"
              >
                <CheckCircle2
                  size={14}
                  strokeWidth={2}
                  className="text-[var(--accent-primary,#39FF14)] shrink-0 mt-0.5"
                />
                <span>{b}</span>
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
                  ? 'w-7 bg-[var(--accent-primary,#39FF14)]'
                  : 'w-2 bg-zinc-700 hover:bg-zinc-500'
              }`}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center gap-2 pt-1">
          {!isFirst && (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="min-h-[44px] px-3.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-200 font-bold text-xs flex items-center gap-1 hover:bg-zinc-800 transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isLast) handleFinish();
              else setStepIdx((i) => i + 1);
            }}
            className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[var(--accent-solid,#22C55E)] to-[var(--accent-secondary,#06B6D4)] text-zinc-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-[0_0_20px_var(--accent-glow,rgba(57,255,20,0.28))] hover:brightness-105 active:scale-[0.98] transition-all"
          >
            {isLast ? (
              <>
                <Play size={15} fill="currentColor" />
                <span>Start Training</span>
              </>
            ) : (
              <>
                <span>Next</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
