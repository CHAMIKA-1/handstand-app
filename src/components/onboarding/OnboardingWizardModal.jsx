import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  Flame,
  Minus,
  Plus,
  Scale,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth';
import { useLanguage } from '../../features/i18n/LanguageContext';
import {
  BODYWEIGHT_ONLY_GEAR,
  DEFAULT_STRENGTH_GEAR,
  TRAINING_SPLIT_MODES,
  isBodyweightOnlyGear,
} from '../../features/strength/strengthData';
import { applyExperiencedStrengthStart } from '../../features/strength/strengthProgressionRepo';
import { addBodyWeightLog } from '../../features/strength/strengthRepo';
import { toLocalDateString } from '../../features/progression/progression';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const WIZARD_KEY_PREFIX = 'v7_onboarding_done_';
const PULLUP_BAR_KEY = 'v8_has_pullup_bar';

export function hasCompletedV7Onboarding(userId) {
  if (!userId || typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(`${WIZARD_KEY_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

export function markV7OnboardingDone(userId) {
  if (!userId || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(`${WIZARD_KEY_PREFIX}${userId}`, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedWeeklyGoal(userId) {
  if (!userId || typeof window === 'undefined' || !window.localStorage) return 7;
  try {
    const val = Number(window.localStorage.getItem(`v8_weekly_goal_${userId}`));
    return val >= 3 && val <= 7 ? val : 7;
  } catch {
    return 7;
  }
}

function saveWeeklyGoal(userId, days) {
  if (!userId || typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(`v8_weekly_goal_${userId}`, String(days));
  } catch {
    // Ignore storage errors
  }
}

function computeBmiStatus(weightKg, heightCm) {
  const hM = Math.max(1.1, (Number(heightCm) || 170) / 100);
  const w = Math.max(30, Number(weightKg) || 68);
  const val = Number((w / (hM * hM)).toFixed(1));
  if (val < 18.5) {
    return { value: val, label: 'Underweight', dot: 'bg-[#3B82F6]', text: 'text-[#2563EB]' };
  }
  if (val < 25) {
    return { value: val, label: 'Healthy weight', dot: 'bg-[#10B981]', text: 'text-[#059669]' };
  }
  if (val < 30) {
    return { value: val, label: 'Overweight', dot: 'bg-[#F59E0B]', text: 'text-[#D97706]' };
  }
  return { value: val, label: 'Obese', dot: 'bg-[#F43F5E]', text: 'text-[#E11D48]' };
}

function formatFeetInches(cm) {
  const totalIn = Math.round((Number(cm) || 170) / 2.54);
  const ft = Math.floor(totalIn / 12);
  const inches = totalIn % 12;
  return `${ft} ft ${inches} in`;
}

const GOAL_CARDS = [
  {
    id: 'handstand',
    titleKey: 'v8.wiz.goalHandstand',
    descKey: 'v8.wiz.goalHandstandDesc',
    goalValue: 'Master Freestanding Handstand',
    icon: Flame,
    iconBg: 'bg-[#EFF6FF] text-[#0D5BFF]',
  },
  {
    id: 'strength',
    titleKey: 'v8.wiz.goalStrength',
    descKey: 'v8.wiz.goalStrengthDesc',
    goalValue: 'Build Lean Full-Body Strength',
    icon: Dumbbell,
    iconBg: 'bg-[#FFFBEB] text-[#D97706]',
  },
  {
    id: 'athlete',
    titleKey: 'v8.wiz.goalAthlete',
    descKey: 'v8.wiz.goalAthleteDesc',
    goalValue: 'Freestanding Handstand & Lean Strength',
    icon: Target,
    iconBg: 'bg-[#ECFDF5] text-[#059669]',
  },
];

const EXPERIENCE_CARDS = [
  {
    id: 'beginner',
    titleKey: 'v8.wiz.expBeginner',
    descKey: 'v8.wiz.expBeginnerDesc',
    bolts: 1,
  },
  {
    id: 'intermediate',
    titleKey: 'v8.wiz.expIntermediate',
    descKey: 'v8.wiz.expIntermediateDesc',
    bolts: 2,
  },
  {
    id: 'advanced',
    titleKey: 'v8.wiz.expAdvanced',
    descKey: 'v8.wiz.expAdvancedDesc',
    bolts: 3,
  },
];

const WEEKLY_GOAL_OPTIONS = [3, 4, 5, 6, 7];

/**
 * V8 Eye-Friendly Clean White Card-Based 4-Step Onboarding & Body Profile Wizard.
 * Portaled cleanly at z-[9999].
 */
export function OnboardingWizardModal({
  open,
  userId,
  appProfile,
  onUpdateAppProfile,
  onFinish,
  onSkip,
}) {
  const { profile, updateProfile, recordBodyMetric } = useAuth();
  const { lang, setLang, t } = useLanguage();

  const [step, setStep] = useState(0); // 0..3
  const [goalId, setGoalId] = useState('athlete');
  const [unitSystem, setUnitSystem] = useState('metric'); // 'metric' | 'imperial'
  const [heightCm, setHeightCm] = useState(() => Number(profile?.height_cm) || 170);
  const [weightKg, setWeightKg] = useState(() => Number(profile?.weight_kg) || 68);
  const [experience, setExperience] = useState('beginner'); // 'beginner' | 'intermediate' | 'advanced'
  const [weeklyGoal, setWeeklyGoal] = useState(() => getSavedWeeklyGoal(userId));
  const [hasDumbbells, setHasDumbbells] = useState(
    () => !isBodyweightOnlyGear(appProfile?.strength_gear)
  );
  const [hasPullupBar, setHasPullupBar] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem(PULLUP_BAR_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [bodyweightOnly, setBodyweightOnly] = useState(() =>
    isBodyweightOnlyGear(appProfile?.strength_gear)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setSaving(false);
    if (Number(profile?.height_cm) > 100) setHeightCm(Number(profile.height_cm));
    if (Number(profile?.weight_kg) > 25) setWeightKg(Number(profile.weight_kg));
    setWeeklyGoal(getSavedWeeklyGoal(userId));
    const isBw = isBodyweightOnlyGear(appProfile?.strength_gear);
    setBodyweightOnly(isBw);
    setHasDumbbells(!isBw);
  }, [open, profile?.height_cm, profile?.weight_kg, userId, appProfile?.strength_gear]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const bmiInfo = useMemo(() => computeBmiStatus(weightKg, heightCm), [weightKg, heightCm]);

  if (!open) return null;

  const totalSteps = 4;
  const progressPct = Math.round(((step + 1) / totalSteps) * 100);
  const weightLbs = Math.round(weightKg * 2.20462);

  const handleSkip = () => {
    if (userId) markV7OnboardingDone(userId);
    onSkip?.();
  };

  const handleFinish = async () => {
    if (saving) return;
    triggerCelebrateHaptic();
    setSaving(true);
    try {
      const selectedGoal = GOAL_CARDS.find((g) => g.id === goalId) || GOAL_CARDS[2];
      const nextGear = bodyweightOnly
        ? { ...BODYWEIGHT_ONLY_GEAR }
        : hasDumbbells
          ? appProfile?.strength_gear && !isBodyweightOnlyGear(appProfile.strength_gear)
            ? appProfile.strength_gear
            : { ...DEFAULT_STRENGTH_GEAR }
          : { ...BODYWEIGHT_ONLY_GEAR };

      const splitMode =
        goalId === 'athlete'
          ? TRAINING_SPLIT_MODES.SPLIT_AM_PM
          : appProfile?.training_split_mode || TRAINING_SPLIT_MODES.SPLIT_AM_PM;

      // Save body metrics (Height & Weight) + seed initial Weight Log for Profile/Report
      const cleanHeight = Math.round(heightCm * 10) / 10;
      const cleanWeight = Math.round(weightKg * 10) / 10;

      const tasks = [];
      if (onUpdateAppProfile) {
        tasks.push(
          onUpdateAppProfile({
            fitness_goal: selectedGoal.goalValue,
            strength_gear: nextGear,
            training_split_mode: splitMode,
            onboarding_seen: true,
          })
        );
      }
      if (updateProfile) {
        tasks.push(
          updateProfile({
            height_cm: cleanHeight,
            weight_kg: cleanWeight,
          }).catch(() => {})
        );
      }
      if (recordBodyMetric) {
        tasks.push(recordBodyMetric({ weight_kg: cleanWeight }).catch(() => {}));
      }
      if (userId) {
        tasks.push(
          addBodyWeightLog(userId, {
            weightKg: cleanWeight,
            logDate: toLocalDateString(),
            note: 'Initial body profile',
          }).catch(() => {})
        );
        saveWeeklyGoal(userId, weeklyGoal);
        try {
          window.localStorage.setItem(PULLUP_BAR_KEY, hasPullupBar ? '1' : '0');
        } catch {
          // Ignore storage error
        }
        if (experience === 'advanced') {
          tasks.push(applyExperiencedStrengthStart(userId, 29).catch(() => {}));
        }
        markV7OnboardingDone(userId);
      }

      await Promise.all(tasks);
      onFinish?.({ goalId, heightCm: cleanHeight, weightKg: cleanWeight, experience, weeklyGoal });
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-[#F5F7FA] text-[#111827] flex justify-center select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Personalize Your Training Plan"
    >
      <div className="w-full max-w-lg h-[100dvh] bg-[#F5F7FA] sm:border-x sm:border-[#E8EDF5] flex flex-col overflow-hidden">
        {/* Top Clean Header + Slim Royal Blue Progress Bar */}
        <div className="shrink-0 bg-white border-b border-[#E8EDF5] px-5 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  aria-label="Previous step"
                  className="w-8 h-8 rounded-full bg-[#F1F4F9] text-[#111827] flex items-center justify-center hover:bg-[#E8EDF5] transition-colors"
                >
                  <ArrowLeft size={15} />
                </button>
              ) : (
                <img
                  src="/images/app-logo.png"
                  alt="Handstand Pro"
                  className="w-8 h-8 rounded-lg object-cover bg-[#0B1220]"
                />
              )}
              <span className="text-xs font-bold text-[#6B7280] tabular-nums">
                {t('v7.wiz.stepOf', { current: step + 1, total: totalSteps })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Compact EN / සිං Pill */}
              <div className="flex items-center p-0.5 rounded-full bg-[#F1F4F9] text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 py-0.5 rounded-full transition-colors ${
                    lang === 'en' ? 'bg-white text-[#0D5BFF] shadow-sm' : 'text-[#6B7280]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('si')}
                  className={`px-2 py-0.5 rounded-full transition-colors ${
                    lang === 'si' ? 'bg-white text-[#0D5BFF] shadow-sm' : 'text-[#6B7280]'
                  }`}
                >
                  සිං
                </button>
              </div>

              <button
                type="button"
                onClick={handleSkip}
                className="text-xs font-semibold text-[#6B7280] hover:text-[#111827] inline-flex items-center gap-1 px-2 py-1 rounded-full"
              >
                <span>{t('tour.skip')}</span>
                <X size={13} />
              </button>
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-[#E8EDF5] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0D5BFF] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Scrollable Eye-Friendly White Card Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-6">
          {step === 0 && (
            /* STEP 1: YOUR MAIN GOAL */
            <div key="step-goal" className="space-y-5 animate-tab-enter">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold text-[#111827] tracking-tight leading-tight">
                  {t('v8.wiz.s1Title')}
                </h2>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  {t('v8.wiz.s1Desc')}
                </p>
              </div>

              <div className="space-y-3">
                {GOAL_CARDS.map((card) => {
                  const Icon = card.icon;
                  const selected = goalId === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        triggerSetHaptic();
                        setGoalId(card.id);
                      }}
                      className={`w-full rounded-2xl p-4 text-left flex items-center gap-3.5 transition-colors ${
                        selected
                          ? 'bg-[#F5F9FF] border-2 border-[#0D5BFF]'
                          : 'bg-white border border-[#E8EDF5] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                      >
                        <Icon size={22} strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-bold text-[#111827] leading-snug">
                          {t(card.titleKey)}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-0.5 leading-snug">
                          {t(card.descKey)}
                        </p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                          selected
                            ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                            : 'bg-white border-[#CBD5E1] text-transparent'
                        }`}
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            /* STEP 2: BODY STATS — HEIGHT & WEIGHT + LIVE INSTANT BMI */
            <div key="step-body" className="space-y-5 animate-tab-enter">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-2xl font-extrabold text-[#111827] tracking-tight leading-tight">
                    {t('v8.wiz.s2Title')}
                  </h2>
                  <p className="text-sm text-[#6B7280]">
                    {t('v8.wiz.s2Desc')}
                  </p>
                </div>

                {/* Unit Switcher Pill */}
                <div className="shrink-0 flex items-center p-0.5 rounded-full bg-[#E8EDF5] text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setUnitSystem('metric')}
                    className={`px-2.5 py-1 rounded-full transition-colors ${
                      unitSystem === 'metric' ? 'bg-white text-[#0D5BFF] shadow-sm' : 'text-[#6B7280]'
                    }`}
                  >
                    cm/kg
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnitSystem('imperial')}
                    className={`px-2.5 py-1 rounded-full transition-colors ${
                      unitSystem === 'imperial' ? 'bg-white text-[#0D5BFF] shadow-sm' : 'text-[#6B7280]'
                    }`}
                  >
                    ft/lbs
                  </button>
                </div>
              </div>

              <div className="rounded-3xl bg-white border border-[#E8EDF5] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-6">
                {/* HEIGHT CONTROL */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                      {t('v8.wiz.heightLabel')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSetHaptic();
                          setHeightCm((h) => Math.max(120, Math.round((h - 1) * 10) / 10));
                        }}
                        aria-label="Decrease height"
                        className="w-9 h-9 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="min-w-[92px] text-center text-2xl font-extrabold text-[#111827] tabular-nums">
                        {unitSystem === 'metric' ? `${heightCm} cm` : formatFeetInches(heightCm)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          triggerSetHaptic();
                          setHeightCm((h) => Math.min(220, Math.round((h + 1) * 10) / 10));
                        }}
                        aria-label="Increase height"
                        className="w-9 h-9 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="130"
                    max="215"
                    step="1"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    aria-label="Height slider"
                    className="w-full accent-[#0D5BFF] h-2 bg-[#E8EDF5] rounded-full cursor-pointer"
                  />
                </div>

                <div className="border-t border-[#EDF0F5]" />

                {/* WEIGHT CONTROL */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                      {t('v8.wiz.weightLabel')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          triggerSetHaptic();
                          setWeightKg((w) => Math.max(35, Math.round((w - 0.5) * 10) / 10));
                        }}
                        aria-label="Decrease weight"
                        className="w-9 h-9 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center"
                      >
                        <Minus size={15} />
                      </button>
                      <span className="min-w-[92px] text-center text-2xl font-extrabold text-[#111827] tabular-nums">
                        {unitSystem === 'metric' ? `${weightKg.toFixed(1)} kg` : `${weightLbs} lbs`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          triggerSetHaptic();
                          setWeightKg((w) => Math.min(180, Math.round((w + 0.5) * 10) / 10));
                        }}
                        aria-label="Increase weight"
                        className="w-9 h-9 rounded-full bg-[#F1F4F9] hover:bg-[#E8EDF5] text-[#111827] flex items-center justify-center"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="38"
                    max="150"
                    step="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    aria-label="Weight slider"
                    className="w-full accent-[#0D5BFF] h-2 bg-[#E8EDF5] rounded-full cursor-pointer"
                  />
                </div>

                {/* LIVE INSTANT BMI PREVIEW STRIP */}
                <div className="rounded-2xl bg-[#F8FAFC] border border-[#E8EDF5] px-4 py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scale size={16} className="text-[#0D5BFF]" />
                    <span className="text-xs font-bold text-[#6B7280]">Live BMI</span>
                    <span className="text-lg font-extrabold text-[#111827] tabular-nums">
                      {bmiInfo.value}
                    </span>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${bmiInfo.text}`}>
                    <span className={`w-2.5 h-2.5 rounded-full ${bmiInfo.dot}`} />
                    <span>{bmiInfo.label}</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            /* STEP 3: EXPERIENCE LEVEL & WEEKLY GOAL */
            <div key="step-exp" className="space-y-5 animate-tab-enter">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold text-[#111827] tracking-tight leading-tight">
                  {t('v8.wiz.s3Title')}
                </h2>
                <p className="text-sm text-[#6B7280]">
                  {t('v8.wiz.s3Desc')}
                </p>
              </div>

              <div className="space-y-2.5">
                {EXPERIENCE_CARDS.map((card) => {
                  const selected = experience === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        triggerSetHaptic();
                        setExperience(card.id);
                      }}
                      className={`w-full rounded-2xl p-4 text-left flex items-center justify-between gap-3 transition-colors ${
                        selected
                          ? 'bg-[#F5F9FF] border-2 border-[#0D5BFF]'
                          : 'bg-white border border-[#E8EDF5] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[15px] font-bold text-[#111827]">
                          {t(card.titleKey)}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-0.5 leading-snug">
                          {t(card.descKey)}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3].map((b) => (
                          <Zap
                            key={b}
                            size={15}
                            className={
                              b <= card.bolts
                                ? 'text-[#0D5BFF] fill-[#0D5BFF]'
                                : 'text-[#DDE3EC] fill-[#DDE3EC]'
                            }
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Clean Weekly Goal Pill Row */}
              <div className="rounded-2xl bg-white border border-[#E8EDF5] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#111827]">{t('v8.weeklyGoal')}</span>
                  <span className="text-xs font-extrabold text-[#0D5BFF] tabular-nums">
                    {weeklyGoal} days / week
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {WEEKLY_GOAL_OPTIONS.map((days) => {
                    const active = weeklyGoal === days;
                    return (
                      <button
                        key={days}
                        type="button"
                        onClick={() => {
                          triggerSetHaptic();
                          setWeeklyGoal(days);
                        }}
                        className={`h-11 rounded-xl font-extrabold text-sm tabular-nums transition-colors ${
                          active
                            ? 'bg-[#0D5BFF] text-white'
                            : 'bg-[#F1F4F9] text-[#111827] hover:bg-[#E8EDF5]'
                        }`}
                      >
                        {days}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            /* STEP 4: TRAINING SETUP / MY GEAR */
            <div key="step-gear" className="space-y-5 animate-tab-enter">
              <div className="space-y-1.5">
                <h2 className="text-2xl font-extrabold text-[#111827] tracking-tight leading-tight">
                  {t('v8.wiz.s4Title')}
                </h2>
                <p className="text-sm text-[#6B7280]">
                  {t('v8.wiz.s4Desc')}
                </p>
              </div>

              <div className="space-y-3">
                {/* Dumbbells Toggle Card */}
                <div className="rounded-2xl bg-white border border-[#E8EDF5] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
                      <Dumbbell size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111827]">Home Dumbbells</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        Adjustable weights (fine-tune anytime in My Gear)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hasDumbbells && !bodyweightOnly}
                    onClick={() => {
                      triggerSetHaptic();
                      const next = !(hasDumbbells && !bodyweightOnly);
                      setHasDumbbells(next);
                      if (next) setBodyweightOnly(false);
                    }}
                    className={`shrink-0 w-12 h-7 rounded-full p-0.5 transition-colors flex items-center ${
                      hasDumbbells && !bodyweightOnly ? 'bg-[#0D5BFF]' : 'bg-[#DDE3EC]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                        hasDumbbells && !bodyweightOnly ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Pull-Up Bar Toggle Card */}
                <div className="rounded-2xl bg-white border border-[#E8EDF5] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-[#FFFBEB] text-[#D97706] flex items-center justify-center shrink-0">
                      <Sparkles size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111827]">{t('v8.pullupBarTitle')}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{t('v8.pullupBarDesc')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={hasPullupBar}
                    onClick={() => {
                      triggerSetHaptic();
                      setHasPullupBar((v) => !v);
                    }}
                    className={`shrink-0 w-12 h-7 rounded-full p-0.5 transition-colors flex items-center ${
                      hasPullupBar ? 'bg-[#0D5BFF]' : 'bg-[#DDE3EC]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                        hasPullupBar ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Bodyweight Only Mode Card */}
                <div className="rounded-2xl bg-white border border-[#E8EDF5] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                      <Flame size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111827]">{t('v7.bwModePreset')}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{t('v7.bwModeDesc')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bodyweightOnly}
                    onClick={() => {
                      triggerSetHaptic();
                      const next = !bodyweightOnly;
                      setBodyweightOnly(next);
                      if (next) setHasDumbbells(false);
                    }}
                    className={`shrink-0 w-12 h-7 rounded-full p-0.5 transition-colors flex items-center ${
                      bodyweightOnly ? 'bg-[#0D5BFF]' : 'bg-[#DDE3EC]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                        bodyweightOnly ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sticky Full-Width Royal Blue Pill CTA */}
        <div className="shrink-0 bg-white border-t border-[#E8EDF5] px-5 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              triggerSetHaptic();
              if (step < totalSteps - 1) setStep((s) => s + 1);
              else handleFinish();
            }}
            className="w-full h-14 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            <span>
              {saving
                ? t('v7.wiz.personalizing')
                : step === totalSteps - 1
                  ? t('v8.wiz.startPlanBtn')
                  : t('v8.continueBtn')}
            </span>
            {!saving && <ArrowRight size={18} strokeWidth={2.4} />}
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

export default OnboardingWizardModal;
