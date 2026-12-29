/**
 * V6 1-Tap Biomechanical Exercise Swap Engine for all 24 Strength Exercises.
 * Every swap maps strictly to valid V5 Strength exercise IDs so swapped exercises
 * retain full dedicated 2D animations, My Gear dynamic weights, Muscle Recovery mapping,
 * 3-step form demos, and accurate Session Tonnage tracking.
 */

import {
  DEFAULT_STRENGTH_GEAR,
  STRENGTH_CYCLE_DAYS,
  STRENGTH_LEVELS,
  resolveExerciseGearWeight,
} from './strengthData';

export const STRENGTH_EXERCISE_SWAPS = {
  // Cycle Day 1 — Push + Wrists + Abs (8)
  db_floor_press: [
    { id: 'decline_pushups', reason: 'Bodyweight chest press alternative (no dumbbells needed)' },
    { id: 'db_floor_flyes', reason: 'Deeper inner/outer pec stretch with matched pair' },
  ],
  decline_pushups: [
    { id: 'db_floor_press', reason: 'Joint-friendly supine floor press with matched pair' },
    { id: 'db_floor_flyes', reason: 'Chest isolation flyes with less wrist extension' },
  ],
  db_floor_flyes: [
    { id: 'db_floor_press', reason: 'Compound mid-chest press for heavier loading' },
    { id: 'decline_pushups', reason: 'Upper-chest bodyweight pressing variation' },
  ],
  db_overhead_press: [
    { id: 'single_arm_lateral_raise', reason: 'Shoulder-friendly unilateral delt isolation' },
    { id: 'decline_pushups', reason: 'Steep upper-chest & front-delt pressing focus' },
  ],
  single_arm_lateral_raise: [
    { id: 'db_overhead_press', reason: 'Bilateral compound shoulder builder' },
    { id: 'single_arm_rear_delt_fly', reason: 'Posture-focused posterior delt isolation' },
  ],
  heavy_overhead_tricep_ext: [
    { id: 'db_floor_press', reason: 'Close-grip floor press for elbow-friendly tricep lockout' },
    { id: 'decline_pushups', reason: 'Diamond/narrow-grip bodyweight tricep builder' },
  ],
  plate_wrist_curls: [
    { id: 'double_plate_pinch_hold', reason: 'Isometric thumb & forearm iron grip alternative' },
    { id: 'db_hammer_curls', reason: 'Brachialis & wrist stabilizer strength builder' },
  ],
  lying_hanging_leg_raises: [
    { id: 'heavy_suitcase_carry', reason: 'Standing anti-tilt oblique & deep core brace' },
    { id: 'weighted_back_extension', reason: 'Posterior core & spinal erector balance' },
  ],

  // Cycle Day 2 — Pull (8)
  pullups_chinups: [
    { id: 'heavy_db_pullover', reason: 'No pull-up bar? Deep lat & serratus vertical pull' },
    { id: 'heavy_single_arm_row', reason: 'Heavy unilateral back & lat builder with 1 dumbbell' },
  ],
  heavy_single_arm_row: [
    { id: 'heavy_db_pullover', reason: 'Supine lat isolation with zero lower-back hinge' },
    { id: 'pullups_chinups', reason: 'Vertical bodyweight lat width classic' },
  ],
  heavy_db_pullover: [
    { id: 'heavy_single_arm_row', reason: 'Heavy mid-back & lat rowing thickness' },
    { id: 'pullups_chinups', reason: 'Full bodyweight vertical pulling strength' },
  ],
  heavy_db_shrugs: [
    { id: 'heavy_single_arm_row', reason: 'Full upper-back & mid-trap compound row' },
    { id: 'single_arm_rear_delt_fly', reason: 'Upper-back posture & rear delt emphasis' },
  ],
  single_arm_rear_delt_fly: [
    { id: 'heavy_single_arm_row', reason: 'Elbows-flared high row for rear delts & upper back' },
    { id: 'heavy_db_shrugs', reason: 'Heavy upper-trap & shoulder girdle stability' },
  ],
  alternating_bicep_curls: [
    { id: 'db_hammer_curls', reason: 'Neutral-grip curl for elbow comfort & forearms' },
    { id: 'pullups_chinups', reason: 'Underhand chin-up compound bicep overload' },
  ],
  db_hammer_curls: [
    { id: 'alternating_bicep_curls', reason: 'Supinated curl for peak biceps contraction' },
    { id: 'plate_wrist_curls', reason: 'Direct forearm & wrist armor isolation' },
  ],
  double_plate_pinch_hold: [
    { id: 'plate_wrist_curls', reason: 'Dynamic forearm flexor & extensor endurance' },
    { id: 'heavy_suitcase_carry', reason: 'Heavy single-hand grip + oblique march' },
  ],

  // Cycle Day 3 — Legs + Glutes + Back + Calves + Obliques (8)
  heavy_goblet_squat: [
    { id: 'heavy_sumo_squat', reason: 'Wide-stance squat for hips & inner thighs' },
    { id: 'bulgarian_split_squat', reason: 'Single-leg quad & glute intensity upgrade' },
  ],
  bulgarian_split_squat: [
    { id: 'heavy_goblet_squat', reason: 'Bilateral knee-friendly quad & glute squat' },
    { id: 'heavy_sumo_squat', reason: 'Wide-stance hip-friendly heavy squat' },
  ],
  db_rdl: [
    { id: 'heavy_weighted_glute_bridge', reason: 'Floor-based glute & hamstring drive (zero low-back fatigue)' },
    { id: 'weighted_back_extension', reason: 'Targeted posterior chain & lower-back control' },
  ],
  heavy_weighted_glute_bridge: [
    { id: 'db_rdl', reason: 'Standing hinge for maximal hamstring stretch' },
    { id: 'heavy_sumo_squat', reason: 'Deep standing glute & adductor compound lift' },
  ],
  heavy_sumo_squat: [
    { id: 'heavy_goblet_squat', reason: 'Classic shoulder-width upright quad squat' },
    { id: 'bulgarian_split_squat', reason: 'Unilateral glute & quad balance builder' },
  ],
  single_leg_weighted_calf_raise: [
    { id: 'heavy_goblet_squat', reason: 'Full lower-body compound alternative' },
    { id: 'bulgarian_split_squat', reason: 'Single-leg lower-body strength & ankle stability' },
  ],
  weighted_back_extension: [
    { id: 'heavy_weighted_glute_bridge', reason: 'Glute & posterior chain extension with heavy DB' },
    { id: 'db_rdl', reason: 'Standing hip hinge for hamstrings & erectors' },
  ],
  heavy_suitcase_carry: [
    { id: 'lying_hanging_leg_raises', reason: 'Floor/bar direct ab & hip-flexor finisher' },
    { id: 'double_plate_pinch_hold', reason: 'Dedicated timed iron grip & forearm endurance' },
  ],
};

// Build fast lookup map of all base Strength exercise templates
const ALL_STRENGTH_TEMPLATES = new Map();
for (const cycle of STRENGTH_CYCLE_DAYS) {
  for (const ex of cycle.exercises) {
    ALL_STRENGTH_TEMPLATES.set(ex.id, ex);
  }
}

export function buildHydratedSwapExercise(
  targetId,
  originalExercise,
  gearConfig = DEFAULT_STRENGTH_GEAR,
  levelNumber = 1
) {
  const tpl = ALL_STRENGTH_TEMPLATES.get(targetId);
  if (!tpl) return originalExercise;

  const levelDef = STRENGTH_LEVELS[Math.max(0, Math.min(5, (Number(levelNumber) || 1) - 1))] || STRENGTH_LEVELS[0];
  const resolvedGear = resolveExerciseGearWeight(tpl.gear, gearConfig);
  const sets = originalExercise?.sets || (tpl.isCompound ? levelDef.compoundSets : levelDef.baseSets);

  let repsLabel;
  let defaultReps;
  if (tpl.isTimed) {
    const holdSec = levelDef.holdSeconds || 30;
    repsLabel = tpl.perSide ? `${holdSec}s / side` : `${holdSec}s hold`;
    defaultReps = holdSec;
  } else if (tpl.isPullup) {
    repsLabel = levelDef.pullupRepsLabel;
    defaultReps = levelDef.pullupDefaultReps;
  } else {
    repsLabel = tpl.perSide
      ? `${levelDef.repsMin}–${levelDef.repsMax} / side`
      : `${levelDef.repsMin}–${levelDef.repsMax} reps`;
    defaultReps = levelDef.defaultReps;
  }

  return {
    ...tpl,
    sets,
    repsLabel,
    defaultReps,
    equipment: resolvedGear.badgeLabel,
    gearBadge: resolvedGear.badgeLabel,
    animGearBadge: resolvedGear.animBadge,
    unitHint: resolvedGear.unitHint,
    defaultWeightKg: resolvedGear.weightKg,
    weightMultiplier: resolvedGear.weightMultiplier,
    levelHint: originalExercise?.levelHint || null,
    swappedFromId: originalExercise?.id || null,
  };
}

export function getSwapOptionsForExercise(
  originalExerciseId,
  gearConfig = DEFAULT_STRENGTH_GEAR,
  levelNumber = 1
) {
  const list = STRENGTH_EXERCISE_SWAPS[originalExerciseId] || [];
  return list
    .map((item) => {
      const tpl = ALL_STRENGTH_TEMPLATES.get(item.id);
      if (!tpl) return null;
      const hydrated = buildHydratedSwapExercise(item.id, null, gearConfig, levelNumber);
      return {
        ...hydrated,
        swapReason: item.reason,
      };
    })
    .filter(Boolean);
}
