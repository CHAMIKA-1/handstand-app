/**
 * V5 Gym-Grade Full-Body 3+1 Strength System (6 Levels × 28 Days = 168 Days),
 * Customizable Home Gear resolver, and Daily Routine / Diet schedules.
 */

export const TOTAL_STRENGTH_DAYS = 168;
export const DAYS_PER_STRENGTH_LEVEL = 28;
export const CYCLES_PER_STRENGTH_LEVEL = 7;

export const DEFAULT_STRENGTH_GEAR = {
  heavy: 13,
  pair: 6.5,
  light: 5,
  plate: 2,
};

export const STANDARD_DUMBBELL_GEAR = {
  heavy: 10,
  pair: 5,
  light: 3,
  plate: 2,
};

export const BODYWEIGHT_ONLY_GEAR = {
  heavy: 0,
  pair: 0,
  light: 0,
  plate: 0,
};

export const TRAINING_SPLIT_MODES = {
  SPLIT_AM_PM: 'split_am_pm',
  COMBINED: 'combined',
};

export const EQUIPMENT_BADGE = '13 kg Heavy • 6.5 kg Pair • 5 kg Light • 2 kg Plates';
export const STRENGTH_WINDOW_LABEL = 'PM Strength • 45–60 min';

/**
 * Safely normalizes any user-configured home equipment object.
 * Explicit numeric 0 is preserved (Universal Bodyweight Mode), while null/undefined/'' falls back to default.
 */
export function normalizeStrengthGear(raw) {
  const num = (val, fallback) => {
    if (val === null || val === undefined || val === '') return fallback;
    const parsed = Number(val);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 200) return fallback;
    return Math.round(parsed * 2) / 2;
  };
  return {
    heavy: num(raw?.heavy, DEFAULT_STRENGTH_GEAR.heavy),
    pair: num(raw?.pair, DEFAULT_STRENGTH_GEAR.pair),
    light: num(raw?.light, DEFAULT_STRENGTH_GEAR.light),
    plate: num(raw?.plate, DEFAULT_STRENGTH_GEAR.plate),
  };
}

/**
 * True when all four gear slots are set to 0 kg (Universal Bodyweight Only mode).
 */
export function isBodyweightOnlyGear(gearConfig) {
  if (!gearConfig || typeof gearConfig !== 'object') return false;
  const g = normalizeStrengthGear(gearConfig);
  return g.heavy === 0 && g.pair === 0 && g.light === 0 && g.plate === 0;
}

export function formatKg(val) {
  const n = Number(val) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

/**
 * Resolves live display badge, default input weight, and tonnage multiplier
 * for any exercise gear slot against the user's My Gear configuration.
 */
export function resolveExerciseGearWeight(gearType = 'bodyweight', gearConfig = DEFAULT_STRENGTH_GEAR) {
  const gear = normalizeStrengthGear(gearConfig);
  const bwFallback = (slot) => ({
    gearType: slot,
    weightKg: 0,
    weightMultiplier: 1,
    totalLoadKg: 0,
    badgeLabel: 'Bodyweight Mode',
    animBadge: 'Bodyweight',
    unitHint: 'BW / +kg',
    isBodyweightFallback: true,
  });

  switch (gearType) {
    case 'heavy':
      if (gear.heavy <= 0) return bwFallback('heavy');
      return {
        gearType: 'heavy',
        weightKg: gear.heavy,
        weightMultiplier: 1,
        totalLoadKg: gear.heavy,
        badgeLabel: `${formatKg(gear.heavy)} kg`,
        animBadge: `${formatKg(gear.heavy)} kg Heavy`,
        unitHint: 'Heavy DB',
        isBodyweightFallback: false,
      };
    case 'pair':
      if (gear.pair <= 0) return bwFallback('pair');
      return {
        gearType: 'pair',
        weightKg: gear.pair,
        weightMultiplier: 2,
        totalLoadKg: gear.pair * 2,
        badgeLabel: `${formatKg(gear.pair)} kg × 2`,
        animBadge: `${formatKg(gear.pair)} kg × 2`,
        unitHint: 'kg / hand',
        isBodyweightFallback: false,
      };
    case 'light':
      if (gear.light <= 0) return bwFallback('light');
      return {
        gearType: 'light',
        weightKg: gear.light,
        weightMultiplier: 1,
        totalLoadKg: gear.light,
        badgeLabel: `${formatKg(gear.light)} kg`,
        animBadge: `${formatKg(gear.light)} kg Light`,
        unitHint: 'Light DB',
        isBodyweightFallback: false,
      };
    case 'plate':
      if (gear.plate <= 0) return bwFallback('plate');
      return {
        gearType: 'plate',
        weightKg: gear.plate,
        weightMultiplier: 1,
        totalLoadKg: gear.plate,
        badgeLabel: `${formatKg(gear.plate)} kg plate`,
        animBadge: `${formatKg(gear.plate)} kg Plate`,
        unitHint: 'Plate kg',
        isBodyweightFallback: false,
      };
    case 'plate_double':
      if (gear.plate <= 0) return bwFallback('plate_double');
      return {
        gearType: 'plate_double',
        weightKg: gear.plate * 2,
        weightMultiplier: 2,
        totalLoadKg: gear.plate * 4,
        badgeLabel: `${formatKg(gear.plate)} kg × 2 plates`,
        animBadge: `${formatKg(gear.plate)} kg × 2`,
        unitHint: 'kg / hand',
        isBodyweightFallback: false,
      };
    default:
      return {
        gearType: 'bodyweight',
        weightKg: 0,
        weightMultiplier: 1,
        totalLoadKg: 0,
        badgeLabel: 'Bodyweight',
        animBadge: 'Bodyweight',
        unitHint: 'BW / +kg',
        isBodyweightFallback: false,
      };
  }
}

/**
 * 6 Progressive Strength Levels (28 Days Each = 7 Four-Day Cycles = 168 Days Total)
 */
export const STRENGTH_LEVELS = [
  {
    level: 1,
    name: 'Iron Foundation',
    nameKey: 'strength.level1.name',
    subtitle: 'Clean full-ROM mechanics & connective tissue base',
    startDay: 1,
    endDay: 28,
    baseSets: 3,
    compoundSets: 3,
    repsMin: 10,
    repsMax: 12,
    defaultReps: 10,
    pullupRepsLabel: '6–10 reps',
    pullupDefaultReps: 8,
    holdSeconds: 30,
    restSeconds: 75,
    tempoBadge: null,
    intensityBadge: 'Full-ROM Focus',
    intensityCue: 'Master crisp full range of motion and controlled lowering on every rep.',
    accentHex: '#F97316',
    secondaryHex: '#F59E0B',
  },
  {
    level: 2,
    name: 'Hypertrophy Volume',
    nameKey: 'strength.level2.name',
    subtitle: 'Higher working volume & peak contraction squeeze',
    startDay: 29,
    endDay: 56,
    baseSets: 4,
    compoundSets: 4,
    repsMin: 10,
    repsMax: 14,
    defaultReps: 12,
    pullupRepsLabel: '8–12 reps',
    pullupDefaultReps: 10,
    holdSeconds: 35,
    restSeconds: 75,
    tempoBadge: null,
    intensityBadge: 'Peak Squeeze',
    intensityCue: 'Hold a strict 1-second muscle squeeze at the top of every rep.',
    accentHex: '#06B6D4',
    secondaryHex: '#38BDF8',
  },
  {
    level: 3,
    name: 'Slow Tempo & Control',
    nameKey: 'strength.level3.name',
    subtitle: '3-1-1 slow eccentric time-under-tension mastery',
    startDay: 57,
    endDay: 84,
    baseSets: 4,
    compoundSets: 4,
    repsMin: 10,
    repsMax: 12,
    defaultReps: 10,
    pullupRepsLabel: '6–10 slow reps',
    pullupDefaultReps: 8,
    holdSeconds: 35,
    restSeconds: 75,
    tempoBadge: '3-1-1 Tempo (3s lower, 1s pause)',
    intensityBadge: '3-1-1 Eccentric',
    intensityCue: 'Lower slowly for 3 full seconds, pause 1s at stretch, then drive smoothly.',
    accentHex: '#8B5CF6',
    secondaryHex: '#EC4899',
  },
  {
    level: 4,
    name: 'Unilateral Power',
    nameKey: 'strength.level4.name',
    subtitle: 'Pause reps, deficit depth & unilateral balance strength',
    startDay: 85,
    endDay: 112,
    baseSets: 4,
    compoundSets: 4,
    repsMin: 12,
    repsMax: 15,
    defaultReps: 12,
    pullupRepsLabel: '8–12 pause reps',
    pullupDefaultReps: 10,
    holdSeconds: 40,
    restSeconds: 65,
    tempoBadge: '2s Bottom Pause',
    intensityBadge: 'Unilateral & Pause',
    intensityCue: 'Add 2s dead-stop pauses on push-ups/pull-ups and deeper deficit split squats.',
    accentHex: '#10B981',
    secondaryHex: '#06B6D4',
  },
  {
    level: 5,
    name: 'Metabolic Supersets & Drop-Sets',
    nameKey: 'strength.level5.name',
    subtitle: 'Antagonist pairings & Heavy → Pair → Light finishers',
    startDay: 113,
    endDay: 140,
    baseSets: 4,
    compoundSets: 4,
    repsMin: 12,
    repsMax: 15,
    defaultReps: 14,
    pullupRepsLabel: '10–14 reps',
    pullupDefaultReps: 12,
    holdSeconds: 40,
    restSeconds: 60,
    tempoBadge: '60s Short Rest',
    intensityBadge: 'Superset / Drop-Set',
    intensityCue: 'Pair #1+#2 or finish final set with a Heavy → Pair → Light mechanical drop-set.',
    accentHex: '#EC4899',
    secondaryHex: '#F97316',
  },
  {
    level: 6,
    name: 'Gravity Athlete Peak',
    nameKey: 'strength.level6.name',
    subtitle: 'Explosive concentric, controlled negative & 45s iron grip',
    startDay: 141,
    endDay: 168,
    baseSets: 4,
    compoundSets: 5,
    repsMin: 12,
    repsMax: 16,
    defaultReps: 15,
    pullupRepsLabel: '10–15 explosive reps',
    pullupDefaultReps: 12,
    holdSeconds: 45,
    restSeconds: 60,
    tempoBadge: 'Explosive + 3s Neg',
    intensityBadge: 'Peak Athlete • 45s Holds',
    intensityCue: 'Explode cleanly on the lift, control the 3s negative, and push 45s iron grip holds.',
    accentHex: '#FACC15',
    secondaryHex: '#39FF14',
  },
];

export function getLevelForStrengthDay(dayNumber = 1) {
  const safeDay = Math.max(1, Math.min(TOTAL_STRENGTH_DAYS, Number(dayNumber) || 1));
  const idx = Math.floor((safeDay - 1) / DAYS_PER_STRENGTH_LEVEL);
  return STRENGTH_LEVELS[idx] || STRENGTH_LEVELS[0];
}

export function getCycleDayForStrengthDay(dayNumber = 1) {
  const safeDay = Math.max(1, Math.min(TOTAL_STRENGTH_DAYS, Number(dayNumber) || 1));
  return ((safeDay - 1) % 4) + 1;
}

/**
 * Exact Gym-Grade 3-Days-On, 1-Day-Rest Anatomical Split (24 Targeted Exercises + 4 Recovery Drills)
 */
export const STRENGTH_CYCLE_DAYS = [
  {
    day: 1,
    shortLabel: 'D1',
    name: 'Push',
    subtitle: 'Chest, Delts, Triceps, Wrists & Abs',
    dayTitle: 'Push — Chest, Delts, Triceps, Wrists & Abs',
    isRestDay: false,
    accent: 'amber',
    exercises: [
      {
        id: 'db_floor_press',
        name: 'Dumbbell Floor Press',
        gear: 'pair',
        isCompound: true,
        isTimed: false,
        muscles: 'Mid Chest • Triceps • Front Delts',
        shortCue: 'Retract blades, softly kiss elbows to floor, press straight over mid-chest.',
        cues: [
          'Lie supine with knees bent, feet planted, and shoulder blades tucked firmly down.',
          'Lower elbows at ~45° until triceps lightly touch the floor—pause cleanly, zero bounce.',
          'Press matched dumbbells smoothly to lockout over mid-chest without flaring ribs.',
        ],
      },
      {
        id: 'decline_pushups',
        name: 'Decline / Feet-Elevated Push-ups',
        gear: 'bodyweight',
        isCompound: true,
        isTimed: false,
        muscles: 'Upper Chest • Front Delts • Core',
        shortCue: 'Elevate feet on bench/chair, keep rigid hollow plank, lower chest between hands.',
        cues: [
          'Place toes securely on a sturdy bench or chair and lock ribs + glutes into one line.',
          'Track elbows ~45° from torso as you lower upper chest smoothly toward the floor.',
          'Drive firmly through palms to full protraction lockout without sagging hips.',
        ],
      },
      {
        id: 'db_floor_flyes',
        name: 'Dumbbell Floor Chest Flyes',
        gear: 'pair',
        isCompound: false,
        isTimed: false,
        muscles: 'Inner & Outer Chest',
        shortCue: 'Keep a soft 15° elbow bend, open wide until upper arms kiss floor, hug inward.',
        cues: [
          'Hold dumbbells directly over chest with palms facing each other and slight elbow bend.',
          'Arc arms out wide with control until backs of upper arms touch the floor safely.',
          'Squeeze inner pecs hard as you sweep both dumbbells back together at the top.',
        ],
      },
      {
        id: 'db_overhead_press',
        name: 'Dumbbell Overhead Press',
        gear: 'pair',
        isCompound: true,
        isTimed: false,
        muscles: 'Front & Side Delts • Triceps',
        shortCue: 'Brace ribs down, press vertical from ear height until biceps frame your ears.',
        cues: [
          'Start dumbbells at ear level with forearms stacked vertically under wrists.',
          'Brace abs and glutes tightly so lower back stays neutral—zero rib flare.',
          'Press straight overhead to clean handstand-line lockout, then lower with control.',
        ],
      },
      {
        id: 'single_arm_lateral_raise',
        name: 'Strict Single-Arm Lateral Raise',
        gear: 'light',
        isCompound: false,
        isTimed: false,
        muscles: 'Side Delts (Lateral Deltoids)',
        shortCue: 'Lead with elbow to shoulder height, zero body swing; complete both arms each set.',
        perSide: true,
        cues: [
          'Stand tall with light dumbbell in one hand and slight 15° elbow bend—zero torso sway.',
          'Sweep arm out slightly forward of torso (scapular plane) to 90° shoulder height.',
          'Pause 1 second at top without shrugging your trap, then lower slowly for 2–3s.',
        ],
      },
      {
        id: 'heavy_overhead_tricep_ext',
        name: 'Heavy Overhead Tricep Extension',
        gear: 'heavy',
        isCompound: false,
        isTimed: false,
        muscles: 'Triceps Long Head',
        shortCue: 'Cup heavy dumbbell with both hands, pin elbows beside ears, full stretch & lockout.',
        cues: [
          'Cup top plate of your heavy dumbbell securely overhead with both hands and braced core.',
          'Lock upper arms vertical beside your ears—hinge strictly at the elbow joints.',
          'Lower deep behind head for a full long-head stretch, then extend cleanly overhead.',
        ],
      },
      {
        id: 'plate_wrist_curls',
        name: 'Plate Wrist & Reverse Wrist Curls',
        gear: 'plate',
        isCompound: false,
        isTimed: false,
        muscles: 'Wrist Armor • Forearm Flexors & Extensors',
        shortCue: 'Brace forearm on thigh/bench; curl plate up & down cleanly, then flip palm down.',
        cues: [
          'Rest forearm flat on your thigh or bench with wrist extending cleanly past the edge.',
          'Curl plate through full flexion (palm up) and full extension (palm down) slowly.',
          'Builds bulletproof wrist tendons essential for freestanding handstand balance.',
        ],
      },
      {
        id: 'lying_hanging_leg_raises',
        name: 'Lying / Hanging Leg Raises',
        gear: 'bodyweight',
        isCompound: false,
        isTimed: false,
        muscles: 'Upper & Lower Abs • Hip Flexors',
        shortCue: 'Press lower back flat into floor (or hang cleanly), lift straight legs to 90°.',
        cues: [
          'Tuck pelvis posteriorly so your lower back stays glued flat to the mat throughout.',
          'Lift straight legs smoothly to 90° (or toes-to-bar if hanging) without swinging.',
          'Lower legs under strict control and stop just before your low back arches.',
        ],
      },
    ],
  },
  {
    day: 2,
    shortLabel: 'D2',
    name: 'Pull',
    subtitle: 'Lats, Mid-Back, Traps, Rear Delts, Biceps & Grip',
    dayTitle: 'Pull — Lats, Mid-Back, Traps, Rear Delts, Biceps & Grip',
    isRestDay: false,
    accent: 'cyan',
    exercises: [
      {
        id: 'pullups_chinups',
        name: 'Pull-ups / Chin-ups',
        gear: 'bodyweight',
        isCompound: true,
        isPullup: true,
        isTimed: false,
        muscles: 'Lats Width • Upper Back • Biceps',
        shortCue: 'Depress shoulder blades first, drive elbows to ribs, lower to full dead hang.',
        cues: [
          'Start from an active dead hang and pull shoulder blades down before bending elbows.',
          'Drive elbows sharply toward your ribs until upper chest/chin clears the bar cleanly.',
          'Lower slowly over 2–3 seconds to full extension—rotate overhand & underhand grips.',
        ],
      },
      {
        id: 'heavy_single_arm_row',
        name: 'Heavy Single-Arm Dumbbell Row',
        gear: 'heavy',
        isCompound: true,
        isTimed: false,
        perSide: true,
        muscles: 'Mid-Back Thickness • Lats • Rhomboids',
        shortCue: 'Flat spine braced on chair/bench, row heavy DB toward hip pocket, squeeze lat.',
        cues: [
          'Hinge forward with a rigid flat back and brace your free hand firmly on a chair/bench.',
          'Row the heavy dumbbell back toward your hip pocket—think elbow back, not hand up.',
          'Squeeze your shoulder blade hard at the top, then stretch lat fully at the bottom.',
        ],
      },
      {
        id: 'heavy_db_pullover',
        name: 'Heavy Dumbbell Pullover',
        gear: 'heavy',
        isCompound: true,
        isTimed: false,
        muscles: 'Lats • Serratus Anterior • Ribcage Mobility',
        shortCue: 'Soft elbows, arc heavy DB deep behind head with ribs tucked, pull over chest.',
        cues: [
          'Lie supine (upper back on bench or floor) cupping your heavy dumbbell above chest.',
          'Keep arms nearly straight (soft elbow unlock) and arc dumbbell smoothly behind head.',
          'Feel a deep lat & serratus stretch without flaring low back, then pull smoothly back up.',
        ],
      },
      {
        id: 'heavy_db_shrugs',
        name: 'Heavy Dumbbell Shrugs',
        gear: 'pair',
        isCompound: false,
        isTimed: false,
        muscles: 'Upper Traps • Neck Stability',
        shortCue: 'Pull shoulders straight up toward ears (no rolling), hold 1–2s squeeze at top.',
        cues: [
          'Stand tall holding dumbbells (or swap to heavy single-arm shrugs) with arms straight.',
          'Elevate shoulders straight toward ears—never roll them forward or backward.',
          'Hold peak trap contraction for 1–2 seconds, then lower fully to stretch upper back.',
        ],
      },
      {
        id: 'single_arm_rear_delt_fly',
        name: 'Bent-Over Single-Arm Rear Delt Fly',
        gear: 'light',
        isCompound: false,
        isTimed: false,
        perSide: true,
        muscles: 'Rear Deltoids • Posture Stabilizers',
        shortCue: 'Hinge flat, brace free hand, sweep light DB out wide in high arc without swinging.',
        cues: [
          'Hinge torso nearly parallel to floor and brace your non-working hand on chair/knee.',
          'Sweep light dumbbell wide to the side with a soft elbow bend—lead with pinky/rear delt.',
          'Pause briefly at horizontal height, then lower slowly under pure rear-delt tension.',
        ],
      },
      {
        id: 'alternating_bicep_curls',
        name: 'Alternating Bicep Curls',
        gear: 'pair',
        isCompound: false,
        isTimed: false,
        muscles: 'Biceps Peak • Supinators',
        shortCue: 'Pin elbows by ribs, supinate pinky up at peak contraction, zero torso sway.',
        cues: [
          'Stand tall with elbows quietly tucked beside ribs—avoid swinging hips forward.',
          'Curl one dumbbell up while rotating palm upward (supination) for maximal biceps peak.',
          'Lower under full control before curling the opposite arm smoothly.',
        ],
      },
      {
        id: 'db_hammer_curls',
        name: 'Dumbbell Hammer Curls',
        gear: 'pair',
        isCompound: false,
        isTimed: false,
        muscles: 'Brachialis • Forearms • Elbow Armor',
        shortCue: 'Keep thumbs pointing straight up (neutral grip) and squeeze forearms at top.',
        cues: [
          'Hold both dumbbells in a strict neutral grip (thumbs up) throughout every inch.',
          'Keep upper arms locked vertically at your sides and curl cleanly toward front delts.',
          'Lower slowly to fortify brachialis thickness and elbow tendon resilience.',
        ],
      },
      {
        id: 'double_plate_pinch_hold',
        name: 'Double Plate Pinch Hold',
        gear: 'plate_double',
        isCompound: false,
        isTimed: true,
        holdPresets: [30, 40, 45],
        muscles: 'Iron Grip • Thumb & Finger Flexors',
        shortCue: 'Pinch 2 smooth plates together per hand with straight fingers and hold 30–45s.',
        cues: [
          'Stack two plates smooth-side out in each hand and clamp hard with thumb & fingertips.',
          'Stand tall with shoulders packed down and hold steady without letting plates slip.',
          'Builds crushing finger-pad grip strength that transfers straight to handstand saves.',
        ],
      },
    ],
  },
  {
    day: 3,
    shortLabel: 'D3',
    name: 'Legs',
    subtitle: 'Quads, Glutes, Hamstrings, Lower Back, Calves & Obliques',
    dayTitle: 'Legs — Quads, Glutes, Back, Calves & Obliques',
    isRestDay: false,
    accent: 'violet',
    exercises: [
      {
        id: 'heavy_goblet_squat',
        name: 'Heavy Goblet Squat',
        gear: 'heavy',
        isCompound: true,
        isTimed: false,
        muscles: 'Quads • Glutes • Upright Core',
        shortCue: 'Hug heavy DB tight against chest, sit deep between heels, drive through mid-foot.',
        cues: [
          'Hold your heavy dumbbell vertically tight against your upper chest with elbows tucked.',
          'Sit hips deep between your heels while keeping torso upright and knees over toes.',
          'Drive forcefully through mid-foot and heels to tall glute lockout.',
        ],
      },
      {
        id: 'bulgarian_split_squat',
        name: 'Bulgarian Split Squat',
        gear: 'pair',
        isCompound: true,
        isTimed: false,
        perSide: true,
        muscles: 'Unilateral Quads & Glutes • Hip Stability',
        shortCue: 'Rear laces on chair/bench, drop back knee vertically, drive up through front heel.',
        cues: [
          'Rest rear foot laces lightly on a chair behind you with matched dumbbells at sides.',
          'Drop back knee vertically toward the floor while keeping front knee tracking toes.',
          'Drive cleanly through your front heel—complete full reps on both legs per set.',
        ],
      },
      {
        id: 'db_rdl',
        name: 'Romanian Deadlift (RDL)',
        gear: 'pair',
        isCompound: true,
        isTimed: false,
        muscles: 'Hamstrings • Glutes • Posterior Chain',
        shortCue: 'Soft knees, push hips far back with locked flat spine, snap hips forward.',
        cues: [
          'Unlock knees ~15° and slide dumbbells closely down your thighs and upper shins.',
          'Push hips straight backward with a rock-solid flat spine until deep hamstring stretch.',
          'Drive hips forward powerfully by squeezing glutes—never round your lower back.',
        ],
      },
      {
        id: 'heavy_weighted_glute_bridge',
        name: 'Heavy Weighted Glute Bridge',
        gear: 'heavy',
        isCompound: true,
        isTimed: false,
        muscles: 'Glutes • Hamstrings • Pelvic Control',
        shortCue: 'Balance heavy DB across hips, drive heels down, pause 1s at full glute lockout.',
        cues: [
          'Lie supine with knees bent, heels under knees, and heavy dumbbell secured over hips.',
          'Drive through heels to lift hips until knees, pelvis, and shoulders form a crisp line.',
          'Squeeze glutes hard for 1 second at top without hyperextending your lower back.',
        ],
      },
      {
        id: 'heavy_sumo_squat',
        name: 'Heavy Sumo Squat',
        gear: 'heavy',
        isCompound: false,
        isTimed: false,
        muscles: 'Inner Thighs (Adductors) • Glutes • Quads',
        shortCue: 'Wide stance toes out 35–45°, heavy DB centered between legs, squat deep & tall.',
        cues: [
          'Take a wide stance with toes angled out 35–45° and hold heavy dumbbell vertically.',
          'Push knees outward in line with toes as you sink hips straight down vertically.',
          'Squeeze inner thighs and glutes powerfully as you stand back to full extension.',
        ],
      },
      {
        id: 'single_leg_weighted_calf_raise',
        name: 'Heavy Single-Leg Calf Raise',
        gear: 'heavy',
        isCompound: false,
        isTimed: false,
        perSide: true,
        muscles: 'Calves (Gastrocnemius & Soleus)',
        shortCue: 'Balance on 1 foot holding heavy DB, rise high onto toes, pause 1s, lower slowly.',
        cues: [
          'Hold heavy dumbbell in same-side hand and lightly steady your balance with free hand.',
          'Drive high onto the ball of your foot and hold peak calf squeeze for 1 full second.',
          'Lower slowly over 2–3 seconds to full ankle stretch—no fast bouncing.',
        ],
      },
      {
        id: 'weighted_back_extension',
        name: 'Back Extensions / Weighted Superman',
        gear: 'plate',
        isCompound: false,
        isTimed: false,
        muscles: 'Lower Back (Erectors) • Glutes • Mid-Back',
        shortCue: 'Lie prone holding light plate (or BW), lift chest & legs cleanly with 1s squeeze.',
        cues: [
          'Lie face-down on mat holding a light plate behind head or extended lightly forward.',
          'Engage glutes and spinal erectors to lift chest and thighs smoothly off the floor.',
          'Hold 1 second with neutral neck (eyes down), then lower gently without jerking.',
        ],
      },
      {
        id: 'heavy_suitcase_carry',
        name: 'Heavy Suitcase Carry / March',
        gear: 'heavy',
        isCompound: false,
        isTimed: true,
        perSide: true,
        holdPresets: [30, 40, 45],
        muscles: 'Obliques • Deep Core • Iron Grip',
        shortCue: 'Hold heavy DB in 1 hand, march tall with level shoulders—zero leaning sideways.',
        cues: [
          'Grip heavy dumbbell in one hand at your side while keeping ribcage and shoulders dead level.',
          'March slowly in place (or walk) for 30–45s per side, bracing obliques against side tilt.',
          'Switch hands cleanly to forge anti-lateral-flexion core stability and iron grip.',
        ],
      },
    ],
  },
  {
    day: 4,
    shortLabel: 'D4',
    name: 'Active Recovery',
    subtitle: 'Mobility, Wrist Decompression & Box Breathing',
    dayTitle: 'Active Recovery — Mobility & Nervous System Reset',
    isRestDay: true,
    accent: 'emerald',
    exercises: [
      {
        id: 'thoracic_shoulder_opener',
        name: 'Thoracic & Shoulder Openers',
        gear: 'bodyweight',
        isCompound: false,
        isTimed: true,
        fixedSets: 2,
        fixedDurationSec: 45,
        holdPresets: [45, 60],
        muscles: 'Thoracic Spine • Overhead Shoulders • Lats',
        shortCue: 'Kneel in puppy pose / elevated bench opener; melt chest softly with slow exhales.',
        cues: [
          'Reach arms long overhead on floor or bench edge with hips stacked over knees.',
          'Exhale slowly to sink chest and open tight lats for a straighter handstand line.',
          'Keep stretch gentle (4/10 intensity)—zero pinching in front of shoulders.',
        ],
      },
      {
        id: 'wrist_decompression_flow',
        name: 'Wrist Decompression Flow',
        gear: 'bodyweight',
        isCompound: false,
        isTimed: true,
        fixedSets: 2,
        fixedDurationSec: 45,
        holdPresets: [45, 60],
        muscles: 'Wrist Joint • Forearm Tendons • Fingers',
        shortCue: 'Gentle tabletop palm-down & back-of-hand stretches plus slow wrist circles.',
        cues: [
          'Move softly through palm-down leans, fingers-back stretches, and light fist rolls.',
          'Flushes fresh blood flow into handstand & dumbbell grip tendons without overload.',
          'Stop immediately if any sharp joint pinch occurs; keep movements fluid and relaxed.',
        ],
      },
      {
        id: 'hip_hamstring_mobility',
        name: 'Hip & Hamstring Mobility Flow',
        gear: 'bodyweight',
        isCompound: false,
        isTimed: true,
        fixedSets: 2,
        fixedDurationSec: 45,
        holdPresets: [45, 60],
        muscles: 'Hip Flexors • Hamstrings • Lower Back',
        shortCue: 'Flow smoothly between deep kneeling lunge and straight-leg hamstring fold.',
        cues: [
          'Step into a deep kneeling lunge, tucking tailbone gently to open front hip flexors.',
          'Shift hips back into a half-split with flat spine to decompress hamstrings.',
          'Alternate smoothly between sides to prime clean pike compression and deep squats.',
        ],
      },
      {
        id: 'recovery_box_breathing',
        name: '4-4-4-4 Box Breathing Recovery',
        gear: 'bodyweight',
        isCompound: false,
        isTimed: true,
        fixedSets: 1,
        fixedDurationSec: 180,
        holdPresets: [180],
        launchBreathing: true,
        muscles: 'CNS Recovery • Heart-Rate Variability • Focus',
        shortCue: '3 minutes of calm 4s inhale • 4s hold • 4s exhale • 4s hold.',
        cues: [
          'Sit comfortably with tall relaxed shoulders and breathe strictly through your nose.',
          'Follow 4 seconds inhale, 4 seconds hold, 4 seconds exhale, 4 seconds hold.',
          'Tap the 1-tap visualizer below to shift your nervous system into deep recovery.',
        ],
      },
    ],
  },
];

/**
 * Backward-compatible cycle day config lookup (Cycle Day 1..4).
 */
export function getCycleDayConfig(cycleDayNumber, gearConfig = DEFAULT_STRENGTH_GEAR) {
  const num = Number(cycleDayNumber);
  const raw = STRENGTH_CYCLE_DAYS.find((d) => d.day === num) || STRENGTH_CYCLE_DAYS[0];
  return hydrateCycleDay(raw, STRENGTH_LEVELS[0], gearConfig, num);
}

/**
 * Hydrates a specific Program Day (1..168) with its Level 1–6 parameters,
 * Cycle Day 1–4 exercises, and the user's live My Gear weights.
 */
function hydrateCycleDay(cycleDef, levelDef, gearConfig, programDay) {
  const gear = normalizeStrengthGear(gearConfig);
  const dayInLevel = ((Math.max(1, programDay) - 1) % DAYS_PER_STRENGTH_LEVEL) + 1;
  const cycleInLevel = Math.floor((dayInLevel - 1) / 4) + 1;

  const exercises = cycleDef.exercises.map((ex, idx) => {
    const resolvedGear = resolveExerciseGearWeight(ex.gear, gear);

    // Recovery day drills keep exact prescribed duration & sets
    if (cycleDef.isRestDay) {
      const sets = ex.fixedSets || 2;
      const durationSec = ex.fixedDurationSec || 45;
      const repsLabel = durationSec >= 60 ? `${Math.round(durationSec / 60)} min` : `${durationSec}s`;
      return {
        ...ex,
        sets,
        repsLabel,
        defaultReps: durationSec,
        equipment: resolvedGear.badgeLabel,
        gearBadge: resolvedGear.badgeLabel,
        animGearBadge: resolvedGear.animBadge,
        unitHint: resolvedGear.unitHint,
        defaultWeightKg: 0,
        weightMultiplier: 1,
        levelHint: null,
      };
    }

    // Strength training days (Push / Pull / Legs) scale cleanly across Levels 1–6
    const sets = ex.isCompound ? levelDef.compoundSets : levelDef.baseSets;

    let repsLabel;
    let defaultReps;
    if (ex.isTimed) {
      const holdSec = levelDef.holdSeconds || 30;
      repsLabel = ex.perSide ? `${holdSec}s / side` : `${holdSec}s hold`;
      defaultReps = holdSec;
    } else if (ex.isPullup) {
      repsLabel = levelDef.pullupRepsLabel;
      defaultReps = levelDef.pullupDefaultReps;
    } else {
      repsLabel = ex.perSide
        ? `${levelDef.repsMin}–${levelDef.repsMax} / side`
        : `${levelDef.repsMin}–${levelDef.repsMax} reps`;
      defaultReps = levelDef.defaultReps;
    }

    // Level-specific progressive technique hint
    let levelHint = null;
    if (levelDef.level === 3 && !ex.isTimed) {
      levelHint = 'Tempo 3-1-1: 3s lower • 1s pause • smooth drive';
    } else if (levelDef.level === 4) {
      if (ex.id === 'decline_pushups' || ex.id === 'pullups_chinups') {
        levelHint = 'Pause 2s at peak difficulty each rep';
      } else if (ex.id === 'bulgarian_split_squat' || ex.perSide) {
        levelHint = 'Unilateral focus: deep ROM & zero momentum';
      }
    } else if (levelDef.level === 5) {
      if (idx === 0 || idx === 1) {
        levelHint = 'Superset Pair A (#1 + #2) • 60s rest';
      } else if (ex.gear === 'heavy') {
        levelHint = 'Final set drop-set: Heavy → Pair → Light';
      }
    } else if (levelDef.level === 6) {
      levelHint = ex.isTimed
        ? 'Peak 45s iron-grip endurance hold'
        : 'Explosive lift + strict 3s controlled negative';
    }

    return {
      ...ex,
      sets,
      repsLabel,
      defaultReps,
      equipment: resolvedGear.badgeLabel,
      gearBadge: resolvedGear.badgeLabel,
      animGearBadge: resolvedGear.animBadge,
      unitHint: resolvedGear.unitHint,
      defaultWeightKg: resolvedGear.weightKg,
      weightMultiplier: resolvedGear.weightMultiplier,
      levelHint,
    };
  });

  return {
    ...cycleDef,
    programDay: Math.max(1, Math.min(TOTAL_STRENGTH_DAYS, Number(programDay) || 1)),
    cycleDay: cycleDef.day,
    level: levelDef.level,
    levelName: levelDef.name,
    levelSubtitle: levelDef.subtitle,
    cycleInLevel,
    dayInLevel,
    restSeconds: cycleDef.isRestDay ? 30 : levelDef.restSeconds,
    tempoBadge: cycleDef.isRestDay ? null : levelDef.tempoBadge,
    intensityBadge: cycleDef.isRestDay ? 'Recovery & Mobility' : levelDef.intensityBadge,
    intensityCue: cycleDef.isRestDay
      ? 'Gentle mobility and nasal breathing to restore wrists, joints, and CNS.'
      : levelDef.intensityCue,
    dayTitle: `Level ${levelDef.level} • Day ${programDay} — ${cycleDef.name}`,
    shortDayTitle: `L${levelDef.level} • D${programDay} ${cycleDef.name}`,
    exercises,
  };
}

export function getStrengthDayPlan(programDay = 1, gearConfig = DEFAULT_STRENGTH_GEAR) {
  const safeDay = Math.max(1, Math.min(TOTAL_STRENGTH_DAYS, Number(programDay) || 1));
  const levelDef = getLevelForStrengthDay(safeDay);
  const cycleDayNum = getCycleDayForStrengthDay(safeDay);
  const cycleDef =
    STRENGTH_CYCLE_DAYS.find((d) => d.day === cycleDayNum) || STRENGTH_CYCLE_DAYS[0];
  return hydrateCycleDay(cycleDef, levelDef, gearConfig, safeDay);
}

export function getNextCycleDay(currentDay) {
  const num = Number(currentDay) || 1;
  return num >= 4 ? 1 : num + 1;
}

/**
 * Daily Routine & Diet Schedule definitions (Weekday vs Weekend).
 * `startMin` and `endMin` are minutes since midnight (local time) for live NOW / UP NEXT highlight.
 */
export const WEEKDAY_ROUTINE_ITEMS = [
  {
    id: 'morning-meditation',
    timeLabel: '05:15 AM',
    startMin: 5 * 60 + 15,
    endMin: 5 * 60 + 30,
    title: 'Morning Meditation',
    subtitle: '5 mins calm breath & focus',
    category: 'mind',
    timers: [{ id: 'med-am', label: '5m Meditation', seconds: 5 * 60, tone: 'calm' }],
  },
  {
    id: 'morning-pt',
    timeLabel: '05:30 AM',
    startMin: 5 * 60 + 30,
    endMin: 6 * 60 + 50,
    title: 'Morning P.T.',
    subtitle: 'Weekday physical training session',
    category: 'training',
    weekdayOnly: true,
  },
  {
    id: 'handstand-drills',
    timeLabel: '06:50 AM',
    startMin: 6 * 60 + 50,
    endMin: 7 * 60 + 30,
    title: 'Short Exercise / Handstand Drills',
    subtitle: 'Skill work, line drills & wrist prep',
    category: 'handstand',
    actionLink: { to: '/', label: 'Open Handstand →' },
  },
  {
    id: 'breakfast-oats-egg-1',
    timeLabel: '07:30 AM',
    startMin: 7 * 60 + 30,
    endMin: 7 * 60 + 45,
    title: 'Oats Meal 1 & Boiled Egg 1',
    subtitle: 'Oats + Anchor + Dates • Breakfast',
    category: 'diet',
  },
  {
    id: 'morning-face-exercise',
    timeLabel: '07:45 AM',
    startMin: 7 * 60 + 45,
    endMin: 8 * 60 + 15,
    title: 'Morning Face Exercise',
    subtitle: '6 mins jaw, neck & facial tone routine',
    category: 'habit',
    timers: [{ id: 'face-am', label: '6m Face Routine', seconds: 6 * 60, tone: 'standard' }],
  },
  {
    id: 'lunch-egg-2',
    timeLabel: '12:30 PM',
    startMin: 12 * 60 + 30,
    endMin: 13 * 60 + 30,
    title: 'Boiled Egg 2 (Lunch)',
    subtitle: 'Mid-day protein boost with lunch',
    category: 'diet',
  },
  {
    id: 'main-strength-workout',
    timeLabel: '05:00 PM – 06:30 PM',
    startMin: 17 * 60,
    endMin: 18 * 60 + 30,
    title: 'Main Strength Workout (Days 1–168)',
    subtitle: 'Auto-checks when today’s Strength session is completed',
    category: 'strength',
    isStrengthSession: true,
  },
  {
    id: 'dinner-egg-3',
    timeLabel: '07:00 PM',
    startMin: 19 * 60,
    endMin: 20 * 60,
    title: 'Boiled Egg 3 (Dinner)',
    subtitle: 'Post-workout dinner protein',
    category: 'diet',
  },
  {
    id: 'night-oats-meal-2',
    timeLabel: '10:00 PM',
    startMin: 22 * 60,
    endMin: 22 * 60 + 30,
    title: 'Oats Meal 2',
    subtitle: 'Oats + Anchor + Dates • Bulk surplus fuel',
    category: 'diet',
  },
  {
    id: 'night-face-meditation',
    timeLabel: '10:30 PM',
    startMin: 22 * 60 + 30,
    endMin: 23 * 60,
    title: 'Night Face Exercise & Night Meditation',
    subtitle: '6 mins face exercise + 5 mins calm meditation',
    category: 'mind',
    timers: [
      { id: 'face-pm', label: '6m Face Ex.', seconds: 6 * 60, tone: 'standard' },
      { id: 'med-pm', label: '5m Meditation', seconds: 5 * 60, tone: 'calm' },
    ],
  },
  {
    id: 'sleep-target',
    timeLabel: '11:00 PM',
    startMin: 23 * 60,
    endMin: 24 * 60,
    title: 'Sleep Target',
    subtitle: 'Deep recovery for muscle hypertrophy & CNS',
    category: 'recovery',
  },
];

export const WEEKEND_ROUTINE_ITEMS = [
  {
    id: 'morning-meditation',
    timeLabel: '08:00 AM',
    startMin: 8 * 60,
    endMin: 8 * 60 + 15,
    title: 'Morning Meditation',
    subtitle: '5 mins calm breath & focus (Weekend 8:00 AM wake)',
    category: 'mind',
    timers: [{ id: 'med-am', label: '5m Meditation', seconds: 5 * 60, tone: 'calm' }],
  },
  {
    id: 'morning-face-exercise',
    timeLabel: '08:15 AM',
    startMin: 8 * 60 + 15,
    endMin: 8 * 60 + 30,
    title: 'Morning Face Exercise',
    subtitle: '6 mins jaw, neck & facial tone routine',
    category: 'habit',
    timers: [{ id: 'face-am', label: '6m Face Routine', seconds: 6 * 60, tone: 'standard' }],
  },
  {
    id: 'handstand-drills',
    timeLabel: '08:30 AM',
    startMin: 8 * 60 + 30,
    endMin: 9 * 60,
    title: 'Short Exercise / Handstand Drills',
    subtitle: 'Skill work, line drills & wrist prep',
    category: 'handstand',
    actionLink: { to: '/', label: 'Open Handstand →' },
  },
  {
    id: 'breakfast-oats-egg-1',
    timeLabel: '09:00 AM',
    startMin: 9 * 60,
    endMin: 9 * 60 + 45,
    title: 'Oats Meal 1 & Boiled Egg 1',
    subtitle: 'Oats + Anchor + Dates • Breakfast',
    category: 'diet',
  },
  ...WEEKDAY_ROUTINE_ITEMS.slice(5),
];

export function isWeekendDate(date = new Date()) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function getRoutineScheduleForDate(date = new Date()) {
  const weekend = isWeekendDate(date);
  return {
    isWeekend: weekend,
    items: weekend ? WEEKEND_ROUTINE_ITEMS : WEEKDAY_ROUTINE_ITEMS,
  };
}

export function parseTime24(time24 = '09:00') {
  const [hRaw, mRaw] = String(time24 || '09:00').split(':').map(Number);
  const hours = Number.isFinite(hRaw) ? Math.max(0, Math.min(23, hRaw)) : 9;
  const minutes = Number.isFinite(mRaw) ? Math.max(0, Math.min(59, mRaw)) : 0;
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const timeLabel = `${String(h12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
  const startMin = hours * 60 + minutes;
  const endMin = Math.min(24 * 60, startMin + 30);
  return { timeLabel, startMin, endMin };
}

export function getCustomizedRoutineForDate(date = new Date(), prefs = null) {
  const base = getRoutineScheduleForDate(date);
  const hiddenSet = new Set(Array.isArray(prefs?.hiddenIds) ? prefs.hiddenIds : []);
  const customList = Array.isArray(prefs?.customItems) ? prefs.customItems : [];

  const visibleDefaults = base.items.filter((item) => !hiddenSet.has(item.id));
  const normalizedCustom = customList.map((c) => {
    const parsed = parseTime24(c.time24);
    return {
      id: c.id,
      time24: c.time24 || '09:00',
      timeLabel: c.timeLabel || parsed.timeLabel,
      startMin: Number.isFinite(c.startMin) ? c.startMin : parsed.startMin,
      endMin: Number.isFinite(c.endMin) ? c.endMin : parsed.endMin,
      title: c.title || 'Custom Habit',
      subtitle: c.subtitle || 'Personal daily habit',
      category: c.category || 'habit',
      isCustom: true,
    };
  });

  const merged = [...visibleDefaults, ...normalizedCustom].sort(
    (a, b) => a.startMin - b.startMin
  );

  return {
    isWeekend: base.isWeekend,
    defaultItems: base.items,
    items: merged,
  };
}
