import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Pencil,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import handstandExercises from '../../data/exercises.json';
import {
  STRENGTH_CYCLE_DAYS,
  normalizeStrengthGear,
  resolveExerciseGearWeight,
} from '../../features/strength/strengthData';
import { ProAthleteRigSVG } from '../animations/ProAthleteRigSVG';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { useToast } from '../common/ToastContext';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';

const GuidedWorkoutPlayerModal = lazy(() =>
  import('../workout/GuidedWorkoutPlayerModal')
);

const CATEGORIES = [
  { id: 'all', labelKey: 'v84.catAll', fallback: 'All' },
  { id: 'handstand', labelKey: 'v84.catHandstand', fallback: 'Handstand' },
  { id: 'push', labelKey: 'v84.catPush', fallback: 'Push' },
  { id: 'pull', labelKey: 'v84.catPull', fallback: 'Pull' },
  { id: 'legs', labelKey: 'v84.catLegs', fallback: 'Legs' },
  { id: 'core', labelKey: 'v84.catCore', fallback: 'Core' },
  { id: 'recovery', labelKey: 'v84.catRecovery', fallback: 'Recovery' },
];

const REST_OPTIONS = [30, 45, 60, 90];

const HANDSTAND_CORE_IDS = new Set(['plank', 'hollow_hold', 'hollow_rocks', 'glute_bridge']);
const HANDSTAND_RECOVERY_IDS = new Set(['wrist_prep', 'shoulder_stretch', 'wrist_stretch', 'childs_pose']);
const STRENGTH_CORE_IDS = new Set(['lying_hanging_leg_raises', 'heavy_suitcase_carry', 'weighted_back_extension']);

function storageKey(userId) {
  return `v84_custom_workouts_${String(userId || 'anon')}`;
}

function buildMasterExerciseCatalog(gearConfig) {
  const gear = normalizeStrengthGear(gearConfig);
  const catalog = [];
  const seen = new Set();

  // 1. All 23 Handstand Curriculum Exercises
  (handstandExercises || []).forEach((ex) => {
    if (!ex?.id || seen.has(ex.id)) return;
    seen.add(ex.id);
    const categories = ['handstand'];
    if (HANDSTAND_CORE_IDS.has(ex.id)) categories.push('core');
    if (HANDSTAND_RECOVERY_IDS.has(ex.id)) categories.push('recovery');
    const isTimed = ex.type === 'hold';
    catalog.push({
      id: ex.id,
      name: ex.name,
      animationType: 'handstand',
      categories,
      primaryCat: HANDSTAND_RECOVERY_IDS.has(ex.id)
        ? 'Recovery'
        : HANDSTAND_CORE_IDS.has(ex.id)
          ? 'Core'
          : 'Handstand',
      isTimed,
      defaultSets: 3,
      defaultValue: isTimed ? 30 : 10,
      defaultRest: 45,
      defaultWeightKg: 0,
      gearBadge: 'Bodyweight',
      cue: ex.cues?.[0] || '',
    });
  });

  // 2. All 28 Strength (Push / Pull / Legs) + Active Recovery Drills
  const dayCatMap = { 1: 'push', 2: 'pull', 3: 'legs', 4: 'recovery' };
  const dayLabelMap = { 1: 'Push', 2: 'Pull', 3: 'Legs', 4: 'Recovery' };

  (STRENGTH_CYCLE_DAYS || []).forEach((cycleDay) => {
    const catId = dayCatMap[cycleDay.day] || 'push';
    (cycleDay.exercises || []).forEach((ex) => {
      if (!ex?.id || seen.has(ex.id)) return;
      seen.add(ex.id);
      const categories = [catId];
      if (STRENGTH_CORE_IDS.has(ex.id)) categories.push('core');
      const resolvedGear = resolveExerciseGearWeight(ex.gear || 'bodyweight', gear);
      const isTimed = Boolean(ex.isTimed);
      catalog.push({
        id: ex.id,
        name: ex.name,
        animationType: 'strength',
        categories,
        primaryCat: dayLabelMap[cycleDay.day] || 'Strength',
        isTimed,
        defaultSets: cycleDay.isRestDay ? 2 : 3,
        defaultValue: isTimed ? Number(ex.defaultHoldSeconds || 40) : 12,
        defaultRest: cycleDay.isRestDay ? 30 : 60,
        defaultWeightKg: resolvedGear.weightKg || 0,
        gearBadge: resolvedGear.badgeLabel || 'Bodyweight',
        cue: ex.shortCue || ex.cues?.[0] || '',
      });
    });
  });

  return catalog;
}

function buildStarterPresets() {
  return [
    {
      id: 'preset_wrist_balance',
      name: '10-Min Wrist & Balance Flow',
      isPreset: true,
      items: [
        { id: 'wrist_prep', sets: 2, value: 12, isTimed: false, restSeconds: 30 },
        { id: 'hollow_hold', sets: 3, value: 30, isTimed: true, restSeconds: 45 },
        { id: 'pike_hold', sets: 3, value: 30, isTimed: true, restSeconds: 45 },
        { id: 'chest_to_wall_hold', sets: 3, value: 30, isTimed: true, restSeconds: 60 },
        { id: 'wrist_stretch', sets: 2, value: 30, isTimed: true, restSeconds: 30 },
      ],
    },
    {
      id: 'preset_upper_pump',
      name: 'Quick Upper Body Pump',
      isPreset: true,
      items: [
        { id: 'decline_pushups', sets: 3, value: 12, isTimed: false, restSeconds: 60 },
        { id: 'pullups_chinups', sets: 3, value: 8, isTimed: false, restSeconds: 60 },
        { id: 'db_overhead_press', sets: 3, value: 12, isTimed: false, restSeconds: 60 },
        { id: 'heavy_single_arm_row', sets: 3, value: 12, isTimed: false, restSeconds: 60 },
        { id: 'alternating_bicep_curls', sets: 3, value: 12, isTimed: false, restSeconds: 45 },
      ],
    },
  ];
}

function readSavedRoutines(userId) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return buildStarterPresets();
  }
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) {
      const presets = buildStarterPresets();
      window.localStorage.setItem(storageKey(userId), JSON.stringify(presets));
      return presets;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore storage read errors
  }
  return buildStarterPresets();
}

function writeSavedRoutines(userId, routines) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(routines));
  } catch {
    // Ignore quota errors
  }
}

function estimateRoutineMinutes(items = []) {
  const totalSec = items.reduce((acc, it) => {
    const sets = Math.max(1, Number(it.sets) || 3);
    const workPerSet = it.isTimed ? Math.max(15, Number(it.value) || 30) : Math.max(20, (Number(it.value) || 10) * 3);
    const rest = Math.max(15, Number(it.restSeconds) || 45);
    return acc + sets * (workPerSet + rest);
  }, 0);
  return Math.max(3, Math.round(totalSec / 60));
}

/**
 * V8.4 8th Tool: Custom Workout Builder Modal (all 51 Pro Anatomical Vector V2 Moves).
 * Portaled to document.body at z-[9999].
 */
export function CustomWorkoutBuilderModal({
  open,
  onClose,
  userId,
  gearConfig,
}) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const catalog = useMemo(() => buildMasterExerciseCatalog(gearConfig), [gearConfig]);
  const catalogById = useMemo(() => {
    const map = new Map();
    catalog.forEach((ex) => map.set(ex.id, ex));
    return map;
  }, [catalog]);

  const [routines, setRoutines] = useState(() => readSavedRoutines(userId));
  const [view, setView] = useState('list'); // 'list' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [draftItems, setDraftItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCat, setActiveCat] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');

  // Live Guided Player launch state
  const [playingRoutine, setPlayingRoutine] = useState(null);
  const [playerSetsMap, setPlayerSetsMap] = useState({});

  useEffect(() => {
    if (open) {
      setRoutines(readSavedRoutines(userId));
      setView('list');
      setErrorMsg('');
    }
  }, [open, userId]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((ex) => {
      const catMatch = activeCat === 'all' || ex.categories.includes(activeCat);
      if (!catMatch) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.primaryCat.toLowerCase().includes(q) ||
        ex.id.toLowerCase().includes(q)
      );
    });
  }, [catalog, activeCat, searchQuery]);

  const selectedIdSet = useMemo(
    () => new Set(draftItems.map((it) => it.id)),
    [draftItems]
  );

  const playerItems = useMemo(() => {
    if (!playingRoutine) return [];
    return (playingRoutine.items || []).map((it, idx) => {
      const meta = catalogById.get(it.id);
      const slotKey = `custom_${idx}_${it.id}`;
      const setsCount = Math.max(1, Number(it.sets) || 3);
      const val = Math.max(1, Number(it.value) || (it.isTimed ? 30 : 10));
      const setsArr =
        playerSetsMap[slotKey] ||
        Array.from({ length: setsCount }, (_, sIdx) => ({
          setNumber: sIdx + 1,
          reps: val,
          weightKg: meta?.defaultWeightKg || 0,
          completed: false,
        }));

      return {
        slotKey,
        id: it.id,
        name: meta?.name || it.id,
        animationType: meta?.animationType || 'strength',
        totalSets: setsCount,
        sets: setsArr,
        completedSets: setsArr.map((s) => Boolean(s.completed)),
        repsLabel: it.isTimed ? `${val}s hold` : `${val} reps`,
        defaultReps: val,
        defaultWeightKg: meta?.defaultWeightKg || 0,
        gearBadge: meta?.gearBadge || 'Bodyweight',
        animGearBadge: meta?.gearBadge || 'Bodyweight',
        isTimed: Boolean(it.isTimed),
        holdSeconds: it.isTimed ? val : 0,
        restSeconds: Number(it.restSeconds) || 45,
        cue: meta?.cue || '',
        canSwap: false,
      };
    });
  }, [playingRoutine, catalogById, playerSetsMap]);

  if (!open) return null;

  const persistRoutines = (nextList) => {
    setRoutines(nextList);
    writeSavedRoutines(userId, nextList);
  };

  const openNewBuilder = () => {
    triggerSetHaptic();
    setEditingId(null);
    setDraftName('');
    setDraftItems([]);
    setSearchQuery('');
    setActiveCat('all');
    setErrorMsg('');
    setView('edit');
  };

  const openEditBuilder = (routine) => {
    triggerSetHaptic();
    setEditingId(routine.id);
    setDraftName(routine.name);
    setDraftItems((routine.items || []).map((it) => ({ ...it })));
    setSearchQuery('');
    setActiveCat('all');
    setErrorMsg('');
    setView('edit');
  };

  const handleDeleteRoutine = (id) => {
    triggerSetHaptic();
    persistRoutines(routines.filter((r) => r.id !== id));
  };

  const toggleExerciseInDraft = (ex) => {
    triggerSetHaptic();
    setErrorMsg('');
    if (selectedIdSet.has(ex.id)) {
      setDraftItems((prev) => prev.filter((it) => it.id !== ex.id));
    } else {
      setDraftItems((prev) => [
        ...prev,
        {
          id: ex.id,
          sets: ex.defaultSets,
          value: ex.defaultValue,
          isTimed: ex.isTimed,
          restSeconds: ex.defaultRest,
        },
      ]);
    }
  };

  const moveDraftItem = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= draftItems.length) return;
    triggerSetHaptic();
    setDraftItems((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const updateDraftItem = (idx, patch) => {
    setDraftItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, ...patch } : it))
    );
  };

  const launchRoutineInPlayer = (routine) => {
    triggerSetHaptic();
    const initialSets = {};
    (routine.items || []).forEach((it, idx) => {
      const meta = catalogById.get(it.id);
      const slotKey = `custom_${idx}_${it.id}`;
      const setsCount = Math.max(1, Number(it.sets) || 3);
      const val = Math.max(1, Number(it.value) || (it.isTimed ? 30 : 10));
      initialSets[slotKey] = Array.from({ length: setsCount }, (_, sIdx) => ({
        setNumber: sIdx + 1,
        reps: val,
        weightKg: meta?.defaultWeightKg || 0,
        completed: false,
      }));
    });
    setPlayerSetsMap(initialSets);
    setPlayingRoutine(routine);
  };

  const handleSaveDraft = ({ autoPlay = false } = {}) => {
    const cleanName = draftName.trim() || 'My Custom Workout';
    if (draftItems.length === 0) {
      setErrorMsg(t('v84.builderNeedExercise'));
      return;
    }
    const nextRoutine = {
      id: editingId || `custom_${Date.now()}`,
      name: cleanName,
      isPreset: false,
      items: draftItems,
    };
    const exists = routines.some((r) => r.id === nextRoutine.id);
    const nextList = exists
      ? routines.map((r) => (r.id === nextRoutine.id ? nextRoutine : r))
      : [nextRoutine, ...routines];
    persistRoutines(nextList);

    if (autoPlay) {
      setView('list');
      launchRoutineInPlayer(nextRoutine);
    } else {
      setView('list');
      showToast({
        type: 'success',
        title: t('v84.builderSavedTitle'),
        message: cleanName,
      });
    }
  };

  const handlePlayerUpdateSet = (exIdx, setIdx, patch) => {
    const item = playerItems[exIdx];
    if (!item) return;
    setPlayerSetsMap((prev) => {
      const list = prev[item.slotKey] || item.sets || [];
      const next = list.map((s, idx) =>
        idx === setIdx ? { ...s, ...patch } : s
      );
      return { ...prev, [item.slotKey]: next };
    });
  };

  const handlePlayerComplete = () => {
    const doneName = playingRoutine?.name || 'Custom Workout';
    setPlayingRoutine(null);
    triggerCelebrateHaptic();
    showToast({
      type: 'success',
      title: t('v84.builderCompleteTitle'),
      message: `${doneName} • ${estimateRoutineMinutes(playingRoutine?.items || [])} min`,
    });
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v84.builderTitle')}
    >
      <div className="w-full max-w-lg h-[92dvh] sm:h-[88dvh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-2xl">
        {/* Top Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[var(--app-border,#E8EDF5)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {view === 'edit' ? (
              <button
                type="button"
                onClick={() => setView('list')}
                aria-label="Back to saved routines"
                className="w-9 h-9 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] flex items-center justify-center shrink-0"
              >
                <ArrowLeft size={16} strokeWidth={2.2} />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
                <SlidersHorizontal size={17} strokeWidth={2.2} />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0D5BFF]">
                {view === 'edit'
                  ? editingId
                    ? t('v84.builderEditMode')
                    : t('v84.builderCreateMode')
                  : `${catalog.length} ${t('v84.builderMovesBadge')}`}
              </p>
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] truncate leading-tight">
                {t('v84.builderTitle')}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close workout builder"
            className="w-9 h-9 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* VIEW 1: SAVED ROUTINES LIST */}
        {view === 'list' && (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary,#6B7280)]">
                  {t('v84.builderSavedHeading')} ({routines.length})
                </p>
                <button
                  type="button"
                  onClick={openNewBuilder}
                  className="h-8 px-3 rounded-full bg-[#EEF4FF] text-[#0D5BFF] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#E0ECFF] transition-colors"
                >
                  <Plus size={14} strokeWidth={2.4} />
                  <span>{t('v84.builderNewBtn')}</span>
                </button>
              </div>

              {routines.length === 0 ? (
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-6 text-center space-y-3">
                  <Dumbbell size={26} className="mx-auto text-[#0D5BFF]" />
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                    {t('v84.builderEmpty')}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {routines.map((routine) => {
                    const estMin = estimateRoutineMinutes(routine.items);
                    const previewNames = (routine.items || [])
                      .slice(0, 3)
                      .map((it) => catalogById.get(it.id)?.name || it.id)
                      .join(' • ');
                    return (
                      <div
                        key={routine.id}
                        className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] p-4 space-y-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-[var(--app-text,#111827)] leading-snug truncate">
                              {routine.name}
                            </h3>
                            <div className="flex items-center gap-3 mt-1 text-xs font-semibold text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                              <span>{routine.items.length} moves</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock size={12} className="text-[#0D5BFF]" />
                                ~{estMin} min
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditBuilder(routine)}
                              aria-label={`Edit ${routine.name}`}
                              className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] flex items-center justify-center"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRoutine(routine.id)}
                              aria-label={`Delete ${routine.name}`}
                              className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-rose-500 flex items-center justify-center"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {previewNames && (
                          <p className="text-[11px] text-[var(--app-text-muted,#9CA3AF)] truncate">
                            {previewNames}
                          </p>
                        )}

                        <button
                          type="button"
                          onClick={() => launchRoutineInPlayer(routine)}
                          className="w-full h-11 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform"
                        >
                          <Play size={14} fill="currentColor" />
                          <span>{t('v84.builderPlayNow')}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="shrink-0 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] border-t border-[var(--app-border,#E8EDF5)]">
              <button
                type="button"
                onClick={openNewBuilder}
                className="w-full h-12 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>{t('v84.builderCreateCta')}</span>
              </button>
            </div>
          </>
        )}

        {/* VIEW 2: CREATE / EDIT ROUTINE FLOW */}
        {view === 'edit' && (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Routine Name Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="custom-routine-name"
                  className="text-xs font-bold text-[var(--app-text-secondary,#6B7280)]"
                >
                  {t('v84.builderNameLabel')}
                </label>
                <input
                  id="custom-routine-name"
                  type="text"
                  maxLength={54}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="e.g. Morning Push + Handstand"
                  className="w-full h-11 rounded-2xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3.5 text-sm font-bold text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:border-[#0D5BFF]"
                />
              </div>

              {/* Selected Exercises Reorder & Targets */}
              {draftItems.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0D5BFF]">
                      {t('v84.builderSelected')} ({draftItems.length}) • ~{estimateRoutineMinutes(draftItems)} min
                    </p>
                  </div>

                  <div className="space-y-2">
                    {draftItems.map((item, idx) => {
                      const meta = catalogById.get(item.id);
                      return (
                        <div
                          key={`${item.id}-${idx}`}
                          className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[var(--app-text,#111827)] truncate">
                              {idx + 1}. {meta?.name || item.id}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveDraftItem(idx, -1)}
                                aria-label="Move up"
                                className="w-7 h-7 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)] disabled:opacity-35 flex items-center justify-center"
                              >
                                <ChevronUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draftItems.length - 1}
                                onClick={() => moveDraftItem(idx, 1)}
                                aria-label="Move down"
                                className="w-7 h-7 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)] disabled:opacity-35 flex items-center justify-center"
                              >
                                <ChevronDown size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftItems((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label="Remove exercise"
                                className="w-7 h-7 rounded-full bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-rose-500 flex items-center justify-center"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] font-bold tabular-nums">
                            {/* Sets */}
                            <div className="inline-flex items-center gap-1 bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] rounded-full px-2 py-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftItem(idx, { sets: Math.max(1, item.sets - 1) })
                                }
                                className="w-5 h-5 rounded-full text-[var(--app-text-secondary,#6B7280)]"
                              >
                                −
                              </button>
                              <span className="text-[var(--app-text,#111827)] px-1">
                                {item.sets} sets
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftItem(idx, { sets: Math.min(8, item.sets + 1) })
                                }
                                className="w-5 h-5 rounded-full text-[var(--app-text-secondary,#6B7280)]"
                              >
                                +
                              </button>
                            </div>

                            {/* Reps or Seconds */}
                            <div className="inline-flex items-center gap-1 bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] rounded-full px-2 py-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftItem(idx, {
                                    value: Math.max(
                                      item.isTimed ? 10 : 1,
                                      item.value - (item.isTimed ? 5 : 1)
                                    ),
                                  })
                                }
                                className="w-5 h-5 rounded-full text-[var(--app-text-secondary,#6B7280)]"
                              >
                                −
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftItem(idx, {
                                    isTimed: !item.isTimed,
                                    value: !item.isTimed ? 30 : 10,
                                  })
                                }
                                title="Tap to toggle reps / seconds"
                                className="text-[#0D5BFF] px-1"
                              >
                                {item.value}{item.isTimed ? 's' : ' reps'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftItem(idx, {
                                    value: Math.min(
                                      item.isTimed ? 180 : 50,
                                      item.value + (item.isTimed ? 5 : 1)
                                    ),
                                  })
                                }
                                className="w-5 h-5 rounded-full text-[var(--app-text-secondary,#6B7280)]"
                              >
                                +
                              </button>
                            </div>

                            {/* Rest Pills */}
                            <div className="inline-flex items-center gap-1">
                              {REST_OPTIONS.map((sec) => (
                                <button
                                  key={sec}
                                  type="button"
                                  onClick={() => updateDraftItem(idx, { restSeconds: sec })}
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                                    item.restSeconds === sec
                                      ? 'bg-[#0D5BFF] text-white'
                                      : 'bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] text-[var(--app-text-secondary,#6B7280)]'
                                  }`}
                                >
                                  {sec}s
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-500">{errorMsg}</p>
              )}

              {/* Search + Category Filter Pills across all 51 Exercises */}
              <div className="space-y-2.5 pt-1">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--app-text-muted,#9CA3AF)]"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('v84.builderSearchPlaceholder')}
                    className="w-full h-10 rounded-full bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] pl-9 pr-4 text-xs font-semibold text-[var(--app-text,#111827)] placeholder:text-[var(--app-text-muted,#9CA3AF)] focus:border-[#0D5BFF]"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {CATEGORIES.map((cat) => {
                    const active = activeCat === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCat(cat.id)}
                        className={`shrink-0 h-8 px-3 rounded-full text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-[#EEF4FF] border-[#0D5BFF] text-[#0D5BFF]'
                            : 'bg-[var(--app-subtle,#F1F4F9)] border-transparent text-[var(--app-text-secondary,#6B7280)]'
                        }`}
                      >
                        {cat.fallback}
                      </button>
                    );
                  })}
                </div>

                {/* Live 51-Move Catalog Picker */}
                <div className="rounded-2xl border border-[var(--app-border,#E8EDF5)] divide-y divide-[var(--app-border,#E8EDF5)] overflow-hidden">
                  {filteredCatalog.map((ex) => {
                    const added = selectedIdSet.has(ex.id);
                    return (
                      <div
                        key={ex.id}
                        className="p-2.5 flex items-center gap-3 bg-[var(--app-surface,#FFFFFF)]"
                      >
                        <div className="w-[56px] h-[44px] rounded-xl overflow-hidden border border-[var(--app-border,#E8EDF5)] shrink-0">
                          <ProAthleteRigSVG
                            exerciseId={ex.id}
                            exerciseName={ex.name}
                            isPlaying={false}
                            showControls={false}
                            minimal={true}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[var(--app-text,#111827)] leading-snug truncate">
                            {ex.name}
                          </p>
                          <p className="text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)] truncate">
                            {ex.primaryCat} • {ex.isTimed ? `${ex.defaultValue}s` : `${ex.defaultValue} reps`}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleExerciseInDraft(ex)}
                          className={`h-8 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors ${
                            added
                              ? 'bg-[#0D5BFF] text-white'
                              : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] hover:bg-[#EEF4FF] hover:text-[#0D5BFF]'
                          }`}
                        >
                          {added ? (
                            <>
                              <Check size={12} strokeWidth={2.6} />
                              <span>{t('v84.builderAdded')}</span>
                            </>
                          ) : (
                            <>
                              <Plus size={12} strokeWidth={2.6} />
                              <span>{t('v84.builderAdd')}</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky Bottom CTA Row */}
            <div className="shrink-0 px-5 py-3.5 pb-[max(0.9rem,env(safe-area-inset-bottom,0px))] border-t border-[var(--app-border,#E8EDF5)] flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSaveDraft({ autoPlay: false })}
                className="h-12 px-4 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text,#111827)] font-bold text-xs shrink-0"
              >
                {t('v84.builderSaveOnly')}
              </button>
              <button
                type="button"
                onClick={() => handleSaveDraft({ autoPlay: true })}
                className="flex-1 h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform"
              >
                <Play size={15} fill="currentColor" />
                <span>{t('v84.builderSaveAndStart')}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Launches directly into the Flagship 4-Step Guided Workout Player */}
      {playingRoutine && (
        <Suspense fallback={null}>
          <GuidedWorkoutPlayerModal
            open={true}
            mode="strength"
            slowTempo={false}
            items={playerItems}
            onUpdateSet={handlePlayerUpdateSet}
            onCompleteWorkout={handlePlayerComplete}
            onClose={() => setPlayingRoutine(null)}
          />
        </Suspense>
      )}
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}

export default CustomWorkoutBuilderModal;
