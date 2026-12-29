import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Dumbbell,
  Flame,
  Globe,
  Layers,
  Play,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../../features/navigation/BrandLogo';
import { useLanguage } from '../../features/i18n/LanguageContext';
import {
  BODYWEIGHT_ONLY_GEAR,
  DEFAULT_STRENGTH_GEAR,
  STANDARD_DUMBBELL_GEAR,
  TRAINING_SPLIT_MODES,
} from '../../features/strength/strengthData';
import { applyExperiencedStrengthStart } from '../../features/strength/strengthProgressionRepo';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const WIZARD_KEY_PREFIX = 'v7_onboarding_done_';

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

const GEAR_PRESETS = [
  {
    id: 'pro',
    titleKey: 'v7.wiz.gearPro',
    descKey: 'v7.wiz.gearProDesc',
    badge: '13 / 6.5 / 5 / 2 kg',
    gear: DEFAULT_STRENGTH_GEAR,
    icon: Dumbbell,
    accent: 'from-amber-500/20 to-orange-500/15 border-amber-400/60',
  },
  {
    id: 'standard',
    titleKey: 'v7.wiz.gearStd',
    descKey: 'v7.wiz.gearStdDesc',
    badge: '10 / 5 / 3 / 2 kg',
    gear: STANDARD_DUMBBELL_GEAR,
    icon: Zap,
    accent: 'from-cyan-500/20 to-sky-500/15 border-cyan-400/60',
  },
  {
    id: 'bodyweight',
    titleKey: 'v7.wiz.gearBw',
    descKey: 'v7.wiz.gearBwDesc',
    badge: '0 kg • No Dumbbells',
    gear: BODYWEIGHT_ONLY_GEAR,
    icon: Flame,
    accent: 'from-emerald-500/20 to-teal-500/15 border-emerald-400/60',
  },
  {
    id: 'custom',
    titleKey: 'v7.wiz.gearCustom',
    descKey: 'v7.wiz.gearCustomDesc',
    badge: 'My Gear Tab',
    gear: null,
    icon: SlidersHorizontal,
    accent: 'from-violet-500/20 to-fuchsia-500/15 border-violet-400/60',
  },
];

/**
 * Interactive 4-Step First-Run Onboarding Wizard (lazy-loaded, portaled at z-[9999]).
 * Persists cleanly inside existing `user_app_profiles` fields + `v7_onboarding_done_<uid>`.
 */
export function OnboardingWizardModal({
  open,
  userId,
  appProfile,
  onUpdateAppProfile,
  onFinish,
  onSkip,
}) {
  const { lang, setLang, t } = useLanguage();
  const [step, setStep] = useState(0); // 0..3
  const [experience, setExperience] = useState('fresh'); // 'fresh' | 'experienced'
  const [gearPreset, setGearPreset] = useState('pro');
  const [splitMode, setSplitMode] = useState(
    appProfile?.training_split_mode === TRAINING_SPLIT_MODES.COMBINED
      ? TRAINING_SPLIT_MODES.COMBINED
      : TRAINING_SPLIT_MODES.SPLIT_AM_PM
  );
  const [personalizing, setPersonalizing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setPersonalizing(false);
    setSplitMode(
      appProfile?.training_split_mode === TRAINING_SPLIT_MODES.COMBINED
        ? TRAINING_SPLIT_MODES.COMBINED
        : TRAINING_SPLIT_MODES.SPLIT_AM_PM
    );
  }, [open, appProfile?.training_split_mode]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const totalSteps = 4;
  const pct = Math.round(((step + 1) / totalSteps) * 100);

  const handleSkip = () => {
    if (userId) markV7OnboardingDone(userId);
    onSkip?.();
  };

  const handleCompleteWizard = async () => {
    if (personalizing) return;
    triggerCelebrateHaptic();
    setPersonalizing(true);

    try {
      const selectedPreset = GEAR_PRESETS.find((g) => g.id === gearPreset);
      const patch = {
        training_split_mode: splitMode,
        onboarding_seen: true,
      };
      if (selectedPreset?.gear) {
        patch.strength_gear = { ...selectedPreset.gear };
      }

      const workPromise = (async () => {
        if (onUpdateAppProfile) {
          await onUpdateAppProfile(patch);
        }
        if (experience === 'experienced' && userId) {
          await applyExperiencedStrengthStart(userId, 29);
        }
        if (userId) {
          markV7OnboardingDone(userId);
        }
      })();

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const delayMs = prefersReduced ? 120 : 900;

      await Promise.all([
        workPromise,
        new Promise((resolve) => window.setTimeout(resolve, delayMs)),
      ]);

      onFinish?.({ experience, gearPreset, splitMode });
    } finally {
      setPersonalizing(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Personalize Your 6-Month Plan"
    >
      <div className="relative w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-3xl bg-[#090E19] border border-white/15 border-t-amber-300/35 shadow-[0_24px_70px_rgba(0,0,0,0.92)] celebration-modal-in">
        {/* Ambient Luxury Gold/Cyan Spotlight */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.16),rgba(6,182,212,0.1)_48%,transparent_76%)]" />

        {personalizing ? (
          /* Sleek 0.9s Personalization Shimmer Confirmation */
          <div className="relative z-10 px-6 py-12 text-center space-y-5 animate-tab-enter">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-amber-400/20 via-cyan-400/20 to-emerald-400/20 border border-amber-300/45 flex items-center justify-center shadow-[0_0_36px_rgba(245,158,11,0.3)]">
              <BrandLogo size={54} rounded="rounded-2xl" />
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-amber-300 flex items-center justify-center gap-1.5">
                <Sparkles size={12} />
                <span>Handstand Pro</span>
              </p>
              <h2 className="text-lg font-black text-zinc-50 leading-tight">
                {t('v7.wiz.personalizing')}
              </h2>
              <p className="text-xs text-zinc-400">
                {t('v7.wiz.personalizingSub')}
              </p>
            </div>
            <div className="max-w-xs mx-auto h-2.5 rounded-full bg-zinc-900 border border-white/10 overflow-hidden relative">
              <div className="h-full w-full rounded-full bg-gradient-to-r from-amber-400 via-[#39FF14] to-cyan-400 shadow-[0_0_16px_rgba(57,255,20,0.45)]" />
              <div className="pointer-events-none absolute inset-0 shimmer-bar" />
            </div>
          </div>
        ) : (
          <>
            {/* Top Header + Progress Bar */}
            <div className="relative z-10 shrink-0 px-5 pt-4 pb-3 space-y-2.5 border-b border-white/[0.08]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-cyan-300">
                  {t('v7.wiz.stepOf', { current: step + 1, total: totalSteps })}
                </span>
                <button
                  type="button"
                  onClick={handleSkip}
                  className="text-[11px] font-semibold text-zinc-400 hover:text-zinc-100 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors"
                >
                  <span>{t('tour.skip')}</span>
                  <X size={13} />
                </button>
              </div>

              <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-[#39FF14] to-cyan-400 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Scrollable Step Body */}
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 py-4">
              {step === 0 && (
                /* STEP 1: WELCOME & LIVE LANGUAGE */
                <div key="wiz-0" className="space-y-4 text-center animate-tab-enter">
                  <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-amber-400/20 via-[#0C1524] to-cyan-400/20 border border-amber-300/40 flex items-center justify-center shadow-[0_0_32px_rgba(6,182,212,0.22)]">
                    <BrandLogo size={54} rounded="rounded-2xl" />
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-xl font-black text-zinc-50 leading-tight">
                      {t('v7.wiz.s1Title')}
                    </h2>
                    <p className="text-xs text-zinc-400 leading-relaxed max-w-xs mx-auto">
                      {t('v7.wiz.s1Desc')}
                    </p>
                  </div>

                  <div className="pt-1 space-y-2 text-left">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 px-1">
                      <Globe size={12} className="text-cyan-400" />
                      <span>{t('settings.language')}</span>
                    </p>

                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { id: 'en', badge: 'EN', title: 'English', sub: 'Clear cues & stats' },
                        { id: 'si', badge: 'සිං', title: 'සිංහල', sub: 'සිංහල මාර්ගෝපදේශ' },
                      ].map((opt) => {
                        const active = lang === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              triggerSetHaptic();
                              setLang(opt.id);
                            }}
                            className={`btn-spring rounded-2xl p-3.5 border text-left space-y-1.5 transition-all ${
                              active
                                ? 'bg-gradient-to-br from-emerald-500/20 to-cyan-500/15 border-[#39FF14] shadow-[0_0_18px_rgba(57,255,20,0.22)]'
                                : 'bg-[#070C15] border-white/12 hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-md bg-black/50 border border-white/15 text-[10px] font-mono font-black text-zinc-100">
                                {opt.badge}
                              </span>
                              {active && (
                                <span className="w-5 h-5 rounded-full bg-[#39FF14] text-zinc-950 flex items-center justify-center">
                                  <Check size={12} strokeWidth={3} />
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-black text-zinc-50">{opt.title}</p>
                            <p className="text-[11px] text-zinc-400">{opt.sub}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                /* STEP 2: EXPERIENCE LEVEL */
                <div key="wiz-1" className="space-y-3.5 animate-tab-enter">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                      <Trophy size={11} />
                      <span>{t('v7.wiz.s2Eyebrow')}</span>
                    </span>
                    <h2 className="text-lg font-black text-zinc-50 leading-tight">
                      {t('v7.wiz.s2Title')}
                    </h2>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {t('v7.wiz.s2Desc')}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerSetHaptic();
                        setExperience('fresh');
                      }}
                      className={`btn-spring w-full rounded-2xl p-4 border text-left flex items-start gap-3 transition-all ${
                        experience === 'fresh'
                          ? 'bg-gradient-to-r from-emerald-500/18 to-cyan-500/12 border-[#39FF14] shadow-[0_0_20px_rgba(57,255,20,0.2)]'
                          : 'bg-[#070C15] border-white/12 hover:border-white/25'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/18 border border-emerald-400/45 text-[#39FF14] flex items-center justify-center shrink-0">
                        <Flame size={19} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-black text-zinc-50">{t('v7.wiz.expFresh')}</p>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/18 border border-emerald-400/45 text-[9px] font-mono font-black text-emerald-300 shrink-0">
                            DEFAULT
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                          {t('v7.wiz.expFreshDesc')}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerSetHaptic();
                        setExperience('experienced');
                      }}
                      className={`btn-spring w-full rounded-2xl p-4 border text-left flex items-start gap-3 transition-all ${
                        experience === 'experienced'
                          ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/12 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.24)]'
                          : 'bg-[#070C15] border-white/12 hover:border-white/25'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-amber-500/18 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
                        <Dumbbell size={19} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-black text-zinc-50">{t('v7.wiz.expL2')}</p>
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/18 border border-amber-400/45 text-[9px] font-mono font-black text-amber-200 shrink-0">
                            DAY 29
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                          {t('v7.wiz.expL2Desc')}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                /* STEP 3: YOUR HOME GEAR PRESET */
                <div key="wiz-2" className="space-y-3 animate-tab-enter">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                      <Dumbbell size={11} />
                      <span>{t('v7.wiz.s3Eyebrow')}</span>
                    </span>
                    <h2 className="text-lg font-black text-zinc-50 leading-tight">
                      {t('v7.wiz.s3Title')}
                    </h2>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {t('v7.wiz.s3Desc')}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {GEAR_PRESETS.map((preset) => {
                      const Icon = preset.icon;
                      const active = gearPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            triggerSetHaptic();
                            setGearPreset(preset.id);
                          }}
                          className={`btn-spring w-full rounded-2xl p-3.5 border text-left flex items-center gap-3 transition-all ${
                            active
                              ? `bg-gradient-to-r ${preset.accent} shadow-lg`
                              : 'bg-[#070C15] border-white/12 hover:border-white/25'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-xl bg-black/45 border border-white/12 text-zinc-100 flex items-center justify-center shrink-0">
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-black text-zinc-50 truncate">
                                {t(preset.titleKey)}
                              </p>
                              <span className="text-[10px] font-mono font-bold text-amber-200 shrink-0">
                                {preset.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                              {t(preset.descKey)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 3 && (
                /* STEP 4: DAILY TRAINING RHYTHM */
                <div key="wiz-3" className="space-y-3.5 animate-tab-enter">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                      <Clock size={11} />
                      <span>{t('v7.wiz.s4Eyebrow')}</span>
                    </span>
                    <h2 className="text-lg font-black text-zinc-50 leading-tight">
                      {t('v7.wiz.s4Title')}
                    </h2>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {t('v7.wiz.s4Desc')}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerSetHaptic();
                        setSplitMode(TRAINING_SPLIT_MODES.SPLIT_AM_PM);
                      }}
                      className={`btn-spring w-full rounded-2xl p-4 border text-left flex items-start gap-3 transition-all ${
                        splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                          ? 'bg-gradient-to-r from-cyan-500/20 to-emerald-500/14 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.22)]'
                          : 'bg-[#070C15] border-white/12 hover:border-white/25'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/18 border border-cyan-400/45 text-cyan-300 flex items-center justify-center shrink-0">
                        <Sun size={19} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black text-zinc-50">{t('split.amPmTitle')}</p>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                          {t('split.amPmDesc')}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerSetHaptic();
                        setSplitMode(TRAINING_SPLIT_MODES.COMBINED);
                      }}
                      className={`btn-spring w-full rounded-2xl p-4 border text-left flex items-start gap-3 transition-all ${
                        splitMode === TRAINING_SPLIT_MODES.COMBINED
                          ? 'bg-gradient-to-r from-amber-500/20 to-violet-500/14 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
                          : 'bg-[#070C15] border-white/12 hover:border-white/25'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-amber-500/18 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
                        <Layers size={19} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black text-zinc-50">{t('split.combinedTitle')}</p>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                          {t('split.combinedDesc')}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Footer Navigation */}
            <div className="relative z-10 shrink-0 px-5 py-3.5 border-t border-white/[0.08] bg-slate-950/90 flex items-center gap-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="btn-spring min-h-[44px] px-3.5 rounded-xl bg-zinc-900 border border-white/12 text-zinc-200 font-bold text-xs flex items-center gap-1"
                >
                  <ArrowLeft size={14} />
                  <span>{t('tour.back')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerSetHaptic();
                  if (step < totalSteps - 1) setStep((s) => s + 1);
                  else handleCompleteWizard();
                }}
                className="btn-spring flex-1 min-h-[46px] rounded-xl bg-gradient-to-r from-[#F59E0B] via-[#39FF14] to-[#06B6D4] text-zinc-950 font-black text-sm flex items-center justify-center gap-1.5 shadow-[0_0_24px_rgba(57,255,20,0.28)]"
              >
                {step === totalSteps - 1 ? (
                  <>
                    <Play size={15} fill="currentColor" />
                    <span>{t('v7.wiz.finishBtn')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('tour.next')}</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

export default OnboardingWizardModal;
