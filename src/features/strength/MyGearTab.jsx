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

const PULLUP_BAR_KEY = 'v8_has_pullup_bar';

const GEAR_SLOTS = [
  {
    key: 'heavy',
    titleKey: 'gear.heavyTitle',
    descKey: 'gear.heavyDesc',
    unit: 'kg',
    step: 0.5,
    examples: 'Goblet Squat • Single-Arm Row • Glute Bridge • Sumo Squat • Calf Raise',
  },
  {
    key: 'pair',
    titleKey: 'gear.pairTitle',
    descKey: 'gear.pairDesc',
    unit: 'kg each',
    step: 0.5,
    examples: 'Floor Press • Floor Flyes • Overhead Press • Curls • Split Squat • RDL',
  },
  {
    key: 'light',
    titleKey: 'gear.lightTitle',
    descKey: 'gear.lightDesc',
    unit: 'kg',
    step: 0.5,
    examples: 'Strict Single-Arm Lateral Raise • Bent-Over Single-Arm Rear Delt Fly',
  },
  {
    key: 'plate',
    titleKey: 'gear.plateTitle',
    descKey: 'gear.plateDesc',
    unit: 'kg each',
    step: 0.5,
    examples: 'Plate Wrist & Reverse Curls • Double Plate Pinch Hold • Back Extensions',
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
  const [hasPullupBar, setHasPullupBar] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem(PULLUP_BAR_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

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

  const handleTogglePullupBar = () => {
    triggerSetHaptic();
    setHasPullupBar((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PULLUP_BAR_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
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
      {/* Crisp Studio Equipment Hero Banner (/images/gear-banner.jpeg) */}
      <div className="rounded-2xl overflow-hidden bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="relative h-40 w-full overflow-hidden bg-[#111827]">
          <img
            src="/images/gear-banner.jpeg"
            alt="Home Strength Gear"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(17,24,39,0.18) 0%, rgba(17,24,39,0.72) 100%)',
            }}
          />
          <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                {t('gear.eyebrow')}
              </p>
              <h2 className="text-lg font-extrabold text-white tracking-tight leading-tight">
                {t('gear.title')}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleResetDefault}
              className="h-8 px-3 rounded-full bg-white/90 hover:bg-white text-[#111827] text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <RotateCcw size={12} />
              <span>{t('gear.resetBtn')}</span>
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
            {t('gear.subtitle')}
          </p>

          {/* 1-Tap Presets */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleApplyStandardPreset}
              className="h-9 px-3.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:bg-[#E8EDF5] text-[var(--app-text,#111827)] text-xs font-bold transition-colors"
            >
              {t('v7.stdPresetBtn')}
            </button>
            <button
              type="button"
              onClick={handleResetDefault}
              className="h-9 px-3.5 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:bg-[#E8EDF5] text-[var(--app-text,#111827)] text-xs font-bold transition-colors"
            >
              Pro (13/6.5/5/2 kg)
            </button>
          </div>
        </div>
      </div>

      {/* Bodyweight Only Mode Toggle Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
            <Flame size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--app-text,#111827)]">
              {t('v7.bwModePreset')}
            </p>
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 leading-snug">
              {t('v7.bwModeDesc')}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isBodyweightMode}
          onClick={() => (isBodyweightMode ? handleResetDefault() : handleApplyBodyweightOnly())}
          className={`shrink-0 w-12 h-7 rounded-full p-0.5 transition-colors flex items-center ${
            isBodyweightMode ? 'bg-[#0D5BFF]' : 'bg-[#DDE3EC]'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
              isBodyweightMode ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Pull-Up Bar Availability Toggle Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0D5BFF] flex items-center justify-center shrink-0">
            <Dumbbell size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--app-text,#111827)]">
              {t('v8.pullupBarTitle')}
            </p>
            <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 leading-snug">
              {t('v8.pullupBarDesc')}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hasPullupBar}
          onClick={handleTogglePullupBar}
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

      {/* 4 Adjustable Weight Selector Cards */}
      <div className="space-y-2.5">
        {GEAR_SLOTS.map((slot) => {
          const val = draft[slot.key];
          return (
            <div
              key={slot.key}
              className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[var(--app-text,#111827)] truncate">
                    {t(slot.titleKey)}
                  </h3>
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5">
                    {t(slot.descKey)}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[var(--app-text-muted,#9CA3AF)] shrink-0">
                  {slot.unit}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustSlot(slot.key, -slot.step)}
                  aria-label={`Decrease ${t(slot.titleKey)}`}
                  className="w-10 h-10 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:bg-[#E8EDF5] text-[var(--app-text,#111827)] flex items-center justify-center shrink-0 transition-colors"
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
                    className="w-full h-10 rounded-xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] px-3 pr-14 text-center text-base font-extrabold text-[var(--app-text,#111827)] focus:border-[#0D5BFF] tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[var(--app-text-muted,#9CA3AF)]">
                    {slot.unit}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => adjustSlot(slot.key, slot.step)}
                  aria-label={`Increase ${t(slot.titleKey)}`}
                  className="w-10 h-10 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:bg-[#E8EDF5] text-[var(--app-text,#111827)] flex items-center justify-center shrink-0 transition-colors"
                >
                  <Plus size={15} />
                </button>
              </div>

              <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)] leading-snug">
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
        className={`w-full h-12 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
          isDirty
            ? 'bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white shadow-sm'
            : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
        }`}
      >
        {isDirty ? <Save size={15} /> : <CheckCircle2 size={15} />}
        <span>{saving ? 'Saving Gear...' : isDirty ? t('gear.saveBtn') : t('gear.syncedBtn')}</span>
      </button>

      {/* Training Schedule Mode Configurator */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0D5BFF]">
          <Clock size={14} />
          <span>{t('split.sectionTitle')}</span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => handleSelectSplitMode(TRAINING_SPLIT_MODES.SPLIT_AM_PM)}
            className={`rounded-2xl p-3.5 border text-left flex items-start gap-3 transition-colors ${
              splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM
                ? 'bg-[#EFF6FF] border-[#0D5BFF]'
                : 'bg-[var(--app-subtle,#F8FAFC)] border-[var(--app-border,#E8EDF5)]'
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-white border border-[#E8EDF5] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Sun size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[var(--app-text,#111827)]">
                  {t('split.amPmTitle')}
                </p>
                {splitMode === TRAINING_SPLIT_MODES.SPLIT_AM_PM && (
                  <span className="px-2 py-0.5 rounded-full bg-[#0D5BFF] text-[10px] font-bold text-white">
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 leading-snug">
                {t('split.amPmDesc')}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSplitMode(TRAINING_SPLIT_MODES.COMBINED)}
            className={`rounded-2xl p-3.5 border text-left flex items-start gap-3 transition-colors ${
              splitMode === TRAINING_SPLIT_MODES.COMBINED
                ? 'bg-[#EFF6FF] border-[#0D5BFF]'
                : 'bg-[var(--app-subtle,#F8FAFC)] border-[var(--app-border,#E8EDF5)]'
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-white border border-[#E8EDF5] text-[#D97706] flex items-center justify-center shrink-0">
              <Layers size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[var(--app-text,#111827)]">
                  {t('split.combinedTitle')}
                </p>
                {splitMode === TRAINING_SPLIT_MODES.COMBINED && (
                  <span className="px-2 py-0.5 rounded-full bg-[#0D5BFF] text-[10px] font-bold text-white">
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] mt-0.5 leading-snug">
                {t('split.combinedDesc')}
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
