import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  BODYWEIGHT_ONLY_GEAR,
  DEFAULT_STRENGTH_GEAR,
  STANDARD_DUMBBELL_GEAR,
  TRAINING_SPLIT_MODES,
  formatKg,
  isBodyweightOnlyGear,
  normalizeStrengthGear,
} from './strengthData';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from '../../components/common/ToastContext';
import { triggerSetHaptic } from '../../lib/haptics';

const GEAR_SLOTS = [
  {
    key: 'heavy',
    titleKey: 'gear.heavyTitle',
    descKey: 'gear.heavyDesc',
    unit: 'kg',
    step: 0.5,
    accent: 'text-orange-300 border-orange-400/40 bg-orange-500/12',
    examples: 'Goblet Squat • Single-Arm Row • Glute Bridge • Sumo Squat • Calf Raise • Suitcase Carry',
  },
  {
    key: 'pair',
    titleKey: 'gear.pairTitle',
    descKey: 'gear.pairDesc',
    unit: 'kg each',
    step: 0.5,
    accent: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/12',
    examples: 'Floor Press • Floor Flyes • Overhead Press • Shrugs • Bicep & Hammer Curls • Split Squat • RDL',
  },
  {
    key: 'light',
    titleKey: 'gear.lightTitle',
    descKey: 'gear.lightDesc',
    unit: 'kg',
    step: 0.5,
    accent: 'text-violet-300 border-violet-400/40 bg-violet-500/12',
    examples: 'Strict Single-Arm Lateral Raise • Bent-Over Single-Arm Rear Delt Fly',
  },
  {
    key: 'plate',
    titleKey: 'gear.plateTitle',
    descKey: 'gear.plateDesc',
    unit: 'kg each',
    step: 0.5,
    accent: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/12',
    examples: 'Plate Wrist & Reverse Curls • Double Plate Pinch Hold • Weighted Back Extensions',
  },
];

export function MyGearTab({ appProfile, onUpdateAppProfile }) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const savedGear = normalizeStrengthGear(appProfile?.strength_gear);
  const splitMode =
    appProfile?.training_split_mode === TRAINING_SPLIT_MODES.COMBINED
      ? TRAINING_SPLIT_MODES.COMBINED
      : TRAINING_SPLIT_MODES.SPLIT_AM_PM;

  const [draft, setDraft] = useState(savedGear);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(normalizeStrengthGear(appProfile?.strength_gear));
  }, [
    appProfile?.strength_gear?.heavy,
    appProfile?.strength_gear?.pair,
    appProfile?.strength_gear?.light,
    appProfile?.strength_gear?.plate,
  ]);

  const isDirty =
    draft.heavy !== savedGear.heavy ||
    draft.pair !== savedGear.pair ||
    draft.light !== savedGear.light ||
    draft.plate !== savedGear.plate;

  const adjustSlot = (key, delta) => {
    triggerSetHaptic();
    setDraft((prev) => {
      const nextVal = Math.max(0, Math.min(200, Number(prev[key] || 0) + delta));
      return { ...prev, [key]: Math.round(nextVal * 2) / 2 };
    });
  };

  const setSlotRaw = (key, rawVal) => {
    if (rawVal === '') {
      setDraft((prev) => ({ ...prev, [key]: '' }));
      return;
    }
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) return;
    setDraft((prev) => ({ ...prev, [key]: Math.max(0, Math.min(200, parsed)) }));
  };

  const handleSaveGear = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const clean = normalizeStrengthGear(draft);
      setDraft(clean);
      await onUpdateAppProfile?.({ strength_gear: clean });
      triggerSetHaptic();
      showToast({
        type: 'success',
        title: t('gear.savedTitle'),
        message: `${formatKg(clean.heavy)}kg • ${formatKg(clean.pair)}kg×2 • ${formatKg(clean.light)}kg • ${formatKg(clean.plate)}kg`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    triggerSetHaptic();
    const defaults = { ...DEFAULT_STRENGTH_GEAR };
    setDraft(defaults);
    await onUpdateAppProfile?.({ strength_gear: defaults });
    showToast({
      type: 'info',
      title: t('gear.resetDone'),
      message: '13 kg Heavy • 6.5 kg Pair • 5 kg Light • 2 kg Plates',
    });
  };

  const handleApplyBodyweightOnly = async () => {
    triggerSetHaptic();
    const bw = { ...BODYWEIGHT_ONLY_GEAR };
    setDraft(bw);
    await onUpdateAppProfile?.({ strength_gear: bw });
    showToast({
      type: 'success',
      title: t('v7.bwModeActive'),
      message: t('v7.bwModeDesc'),
    });
  };

  const handleApplyStandardPreset = async () => {
    triggerSetHaptic();
    const std = { ...STANDARD_DUMBBELL_GEAR };
    setDraft(std);
    await onUpdateAppProfile?.({ strength_gear: std });
    showToast({
      type: 'success',
      title: t('v7.stdPresetBtn'),
      message: '10 kg Heavy • 5 kg Pair • 3 kg Light • 2 kg Plates',
    });
  };

  const handleSelectSplitMode = async (nextMode) => {
    if (nextMode === splitMode) return;
    triggerSetHaptic();
    await onUpdateAppProfile?.({ training_split_mode: nextMode });
    showToast({
      type: 'success',
      title:
        nextMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
          ? t('split.amPmShort')
          : t('split.combinedShort'),
      message:
        nextMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
          ? t('split.amPmDesc')
          : t('split.combinedDesc'),
    });
  };

  const previewGear = normalizeStrengthGear(draft);
  const isBodyweightMode = isBodyweightOnlyGear(previewGear);

  return (
    <div className="space-y-4">
      {/* Intro Hero */}
      <div className="strength-card rounded-2xl p-4 border border-amber-500/30 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
            <Dumbbell size={14} />
            <span>{t('gear.eyebrow')}</span>
          </div>
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/12 text-[10px] font-mono font-bold text-zinc-300 hover:text-white hover:border-white/30 transition-colors"
          >
            <RotateCcw size={11} />
            <span>{t('gear.resetBtn')}</span>
          </button>
        </div>

        <h2 className="text-base font-black text-zinc-50 leading-tight">
          {t('gear.title')}
        </h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          {t('gear.subtitle')}
        </p>

        {/* 1-Tap Quick Gear Presets (Universal Bodyweight Mode + Standard + Pro Default) */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={handleApplyBodyweightOnly}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-[0.97] ${
              isBodyweightMode
                ? 'bg-emerald-500/20 border-emerald-400/65 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.22)]'
                : 'bg-emerald-950/35 border-emerald-500/35 text-emerald-300 hover:border-emerald-400/60'
            }`}
          >
            <Flame size={12} />
            <span>{t('v7.bwModePreset')}</span>
          </button>

          <button
            type="button"
            onClick={handleApplyStandardPreset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cyan-950/35 border border-cyan-500/30 text-cyan-200 hover:border-cyan-400/60 text-[11px] font-bold transition-all active:scale-[0.97]"
          >
            <span>{t('v7.stdPresetBtn')}</span>
          </button>
        </div>

        {/* Live Dynamic Badge Preview */}
        {isBodyweightMode ? (
          <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-3 py-2 flex items-start gap-2">
            <Flame size={14} className="text-emerald-300 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-snug">
              <span className="font-black text-emerald-200 block">{t('v7.bwModeActive')}</span>
              <span className="text-zinc-300">{t('v7.bwModeDesc')}</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="px-2 py-0.5 rounded-full bg-orange-500/15 border border-orange-400/40 text-orange-200 text-[10px] font-mono font-bold">
              Heavy: {previewGear.heavy > 0 ? `${formatKg(previewGear.heavy)} kg` : 'Bodyweight'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[10px] font-mono font-bold">
              Pair: {previewGear.pair > 0 ? `${formatKg(previewGear.pair)} kg × 2` : 'Bodyweight'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/40 text-violet-200 text-[10px] font-mono font-bold">
              Light: {previewGear.light > 0 ? `${formatKg(previewGear.light)} kg` : 'Bodyweight'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-[10px] font-mono font-bold">
              Plates: {previewGear.plate > 0 ? `${formatKg(previewGear.plate)} kg × 2` : 'Bodyweight'}
            </span>
          </div>
        )}
      </div>

      {/* 4 Adjustable Equipment Slot Cards */}
      <div className="space-y-2.5">
        {GEAR_SLOTS.map((slot) => {
          const val = draft[slot.key];
          return (
            <div
              key={slot.key}
              className="strength-card rounded-2xl p-3.5 border border-white/12 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[9px] font-mono font-black uppercase ${slot.accent}`}
                    >
                      {slot.key}
                    </span>
                    <h3 className="text-sm font-extrabold text-zinc-100 truncate">
                      {t(slot.titleKey)}
                    </h3>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{t(slot.descKey)}</p>
                </div>

                <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                  {slot.unit}
                </span>
              </div>

              {/* Numeric Stepper Control */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustSlot(slot.key, -slot.step)}
                  aria-label={`Decrease ${t(slot.titleKey)}`}
                  className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/12 text-zinc-200 hover:border-white/30 flex items-center justify-center active:scale-95 transition-all shrink-0"
                >
                  <Minus size={15} />
                </button>

                <div className="relative flex-1">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0"
                    max="200"
                    aria-label={t(slot.titleKey)}
                    value={val}
                    onChange={(e) => setSlotRaw(slot.key, e.target.value)}
                    className="w-full min-h-[40px] rounded-xl bg-[#070C15] border border-white/15 px-3 pr-14 text-center text-base font-mono font-black text-zinc-50 focus:outline-none focus:border-amber-400 tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-400">
                    {slot.unit}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => adjustSlot(slot.key, slot.step)}
                  aria-label={`Increase ${t(slot.titleKey)}`}
                  className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/12 text-zinc-200 hover:border-white/30 flex items-center justify-center active:scale-95 transition-all shrink-0"
                >
                  <Plus size={15} />
                </button>
              </div>

              <p className="text-[10px] text-zinc-500 leading-snug">
                {slot.examples}
              </p>
            </div>
          );
        })}
      </div>

      {/* Save My Gear CTA */}
      <button
        type="button"
        onClick={handleSaveGear}
        disabled={saving}
        className={`w-full min-h-[46px] rounded-xl font-black text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
          isDirty
            ? 'bg-gradient-to-r from-[#F97316] via-[#F59E0B] to-[#39FF14] text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
            : 'bg-emerald-500/15 border border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/22'
        }`}
      >
        {isDirty ? <Save size={15} /> : <CheckCircle2 size={15} />}
        <span>{saving ? 'Saving Gear...' : isDirty ? t('gear.saveBtn') : t('gear.syncedBtn')}</span>
      </button>

      {/* Training Schedule Mode Configurator (AM/PM Split vs Combined) */}
      <div className="strength-card rounded-2xl p-4 border border-cyan-500/30 space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">
          <Clock size={14} />
          <span>{t('split.sectionTitle')}</span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => handleSelectSplitMode(TRAINING_SPLIT_MODES.SPLIT_AM_PM)}
            className={`rounded-2xl p-3.5 border text-left flex items-start gap-3 transition-all ${
              splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                ? 'bg-gradient-to-r from-cyan-500/18 to-emerald-500/14 border-cyan-400/65 shadow-[0_0_18px_rgba(6,182,212,0.2)]'
                : 'bg-[#070C15] border-white/10 hover:border-white/25'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-cyan-500/18 border border-cyan-400/45 text-cyan-300 flex items-center justify-center shrink-0">
              <Sun size={17} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-zinc-50">{t('split.amPmTitle')}</p>
                {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[9px] font-mono font-black text-emerald-300">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                {t('split.amPmDesc')}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSplitMode(TRAINING_SPLIT_MODES.COMBINED)}
            className={`rounded-2xl p-3.5 border text-left flex items-start gap-3 transition-all ${
              splitMode === TRAINING_SPLIT_MODES.COMBINED
                ? 'bg-gradient-to-r from-amber-500/18 to-violet-500/14 border-amber-400/65 shadow-[0_0_18px_rgba(245,158,11,0.2)]'
                : 'bg-[#070C15] border-white/10 hover:border-white/25'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-amber-500/18 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
              <Layers size={17} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-zinc-50">{t('split.combinedTitle')}</p>
                {splitMode === TRAINING_SPLIT_MODES.COMBINED && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-[9px] font-mono font-black text-amber-200">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                {t('split.combinedDesc')}
              </p>
            </div>
          </button>
        </div>

        <p className="text-[10px] text-zinc-500 flex items-center gap-1.5">
          <Sparkles size={11} className="text-cyan-400 shrink-0" />
          <span>Synced with the AM/PM pill on your Handstand Home screen and Profile Settings.</span>
        </p>
      </div>
    </div>
  );
}
