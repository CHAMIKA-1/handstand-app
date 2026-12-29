export type Point2D = [number, number];

export type MuscleAnchorKey =
  | 'chest'
  | 'shoulders'
  | 'leftShoulder'
  | 'rightShoulder'
  | 'traps'
  | 'triceps'
  | 'bicep'
  | 'leftBicep'
  | 'rightBicep'
  | 'forearm'
  | 'leftForearm'
  | 'rightForearm'
  | 'back'
  | 'lowerBack'
  | 'upperBack'
  | 'leftLat'
  | 'rightLat'
  | 'rearDelt'
  | 'quads'
  | 'innerThighs'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'obliques'
  | 'wrists';

export interface ProfilePoseFrame {
  head: Point2D;
  shoulder: Point2D;
  elbow: Point2D;
  hand: Point2D;
  hip: Point2D;
  knee: Point2D;
  foot: Point2D;
  backElbow?: Point2D;
  backHand?: Point2D;
  backKnee?: Point2D;
  backFoot?: Point2D;
}

export interface FrontPoseFrame {
  head: Point2D;
  leftShoulder: Point2D;
  rightShoulder: Point2D;
  leftElbow: Point2D;
  rightElbow: Point2D;
  leftHand: Point2D;
  rightHand: Point2D;
  leftHip: Point2D;
  rightHip: Point2D;
  leftKnee: Point2D;
  rightKnee: Point2D;
  leftFoot: Point2D;
  rightFoot: Point2D;
}

export type DumbbellMode =
  | 'none'
  | 'both-horizontal'
  | 'both-vertical'
  | 'front-horizontal'
  | 'front-vertical'
  | 'goblet-vertical'
  | 'overhead-vertical'
  | 'right-horizontal'
  | 'right-vertical'
  | 'center-vertical'
  | 'hip-horizontal'
  | 'plate-front'
  | 'plate-pinch-both';

export type PropWeightTier = 'heavy' | 'pair' | 'light' | 'plate' | 'bodyweight';

export interface ChairPropConfig {
  x: number;
  width: number;
  seatY: number;
  backSide: 'left' | 'right' | 'none';
}

export interface PullupBarPropConfig {
  y: number;
  grip: 'wide' | 'narrow';
}

export interface StrengthExerciseAnimationSpec {
  id: string;
  view: 'profile' | 'front';
  tempoMode: 'concentric-first' | 'eccentric-first' | 'isometric' | 'stretch' | 'alternating';
  cycleMs: number;
  phases: {
    active: string;
    peak: string;
    returnPhase: string;
  };
  targetMuscles: MuscleAnchorKey[];
  dumbbell: DumbbellMode;
  weightTier?: PropWeightTier;
  mat?: boolean;
  chair?: ChairPropConfig;
  pullupBar?: PullupBarPropConfig;
  alignmentGuide?: 'bodyLine' | 'lowBackFloor' | 'flatSpine';
  coreStabilityRing?: boolean;
  breathingOrb?: boolean;
  calfToeAnchor?: Point2D;
  motionArc?: string;
  frames: (ProfilePoseFrame | FrontPoseFrame)[];
}

export const STRENGTH_ANIMATIONS: Record<string, StrengthExerciseAnimationSpec> = {
  /* ==========================================================================
   * CYCLE DAY 1: PUSH + WRISTS + ABS (8 DEDICATED ANIMATIONS)
   * ======================================================================== */

  // 1. Dumbbell Floor Press
  db_floor_press: {
    id: 'db_floor_press',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Press Up',
      peak: 'Squeeze Mid-Chest',
      returnPhase: 'Tap Elbows Slowly',
    },
    targetMuscles: ['chest', 'triceps'],
    dumbbell: 'both-horizontal',
    weightTier: 'pair',
    mat: true,
    motionArc: 'M 78 106 L 78 76',
    frames: [
      {
        head: [70, 126],
        shoulder: [94, 130],
        elbow: [94, 133],
        hand: [96, 108],
        hip: [148, 131],
        knee: [180, 102],
        foot: [204, 136],
        backElbow: [101, 130],
        backHand: [103, 105],
        backKnee: [186, 101],
        backFoot: [210, 135],
      },
      {
        head: [70, 126],
        shoulder: [94, 130],
        elbow: [96, 104],
        hand: [96, 76],
        hip: [148, 131],
        knee: [180, 102],
        foot: [204, 136],
        backElbow: [103, 102],
        backHand: [103, 74],
        backKnee: [186, 101],
        backFoot: [210, 135],
      },
    ],
  },

  // 2. Decline / Feet-Elevated Push-ups
  decline_pushups: {
    id: 'decline_pushups',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3200,
    phases: {
      active: 'Lower Upper Chest',
      peak: 'Chest Hover',
      returnPhase: 'Drive to Lockout',
    },
    targetMuscles: ['chest', 'shoulders', 'triceps'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    mat: true,
    chair: { x: 44, width: 46, seatY: 100, backSide: 'none' },
    alignmentGuide: 'bodyLine',
    motionArc: 'M 222 88 L 222 118',
    frames: [
      {
        head: [208, 84],
        shoulder: [188, 92],
        elbow: [188, 114],
        hand: [188, 136],
        hip: [130, 96],
        knee: [102, 98],
        foot: [78, 99],
        backElbow: [194, 113],
        backHand: [194, 135],
        backKnee: [106, 97],
        backFoot: [82, 98],
      },
      {
        head: [210, 114],
        shoulder: [190, 120],
        elbow: [168, 110],
        hand: [188, 136],
        hip: [132, 111],
        knee: [103, 105],
        foot: [78, 99],
        backElbow: [174, 108],
        backHand: [194, 135],
        backKnee: [107, 104],
        backFoot: [82, 98],
      },
    ],
  },

  // 3. Dumbbell Floor Chest Flyes (Front-elevated wide sweeping fly arc on mat)
  db_floor_flyes: {
    id: 'db_floor_flyes',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3200,
    phases: {
      active: 'Sweep Inward',
      peak: 'Squeeze Inner Chest',
      returnPhase: 'Open Wide Slowly',
    },
    targetMuscles: ['chest', 'leftShoulder', 'rightShoulder'],
    dumbbell: 'both-vertical',
    weightTier: 'pair',
    mat: true,
    motionArc: 'M 74 114 Q 96 76 126 74',
    frames: [
      // Wide open stretch (upper arms kissing mat)
      {
        head: [140, 96],
        leftShoulder: [120, 114],
        rightShoulder: [160, 114],
        leftElbow: [94, 124],
        rightElbow: [186, 124],
        leftHand: [72, 112],
        rightHand: [208, 112],
        leftHip: [128, 131],
        rightHip: [152, 131],
        leftKnee: [118, 118],
        rightKnee: [162, 118],
        leftFoot: [116, 136],
        rightFoot: [164, 136],
      },
      // Peak hug contraction above chest
      {
        head: [140, 96],
        leftShoulder: [120, 114],
        rightShoulder: [160, 114],
        leftElbow: [118, 92],
        rightElbow: [162, 92],
        leftHand: [130, 72],
        rightHand: [150, 72],
        leftHip: [128, 131],
        rightHip: [152, 131],
        leftKnee: [118, 118],
        rightKnee: [162, 118],
        leftFoot: [116, 136],
        rightFoot: [164, 136],
      },
    ],
  },

  // 4. Dumbbell Overhead Press
  db_overhead_press: {
    id: 'db_overhead_press',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3100,
    phases: {
      active: 'Press Overhead',
      peak: 'Tall Lockout',
      returnPhase: 'Lower to Ears',
    },
    targetMuscles: ['leftShoulder', 'rightShoulder', 'triceps'],
    dumbbell: 'both-horizontal',
    weightTier: 'pair',
    motionArc: 'M 86 52 Q 86 30 104 18',
    frames: [
      {
        head: [140, 48],
        leftShoulder: [122, 66],
        rightShoulder: [158, 66],
        leftElbow: [100, 74],
        rightElbow: [180, 74],
        leftHand: [100, 52],
        rightHand: [180, 52],
        leftHip: [129, 102],
        rightHip: [151, 102],
        leftKnee: [127, 120],
        rightKnee: [153, 120],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
      {
        head: [140, 48],
        leftShoulder: [122, 64],
        rightShoulder: [158, 64],
        leftElbow: [117, 42],
        rightElbow: [163, 42],
        leftHand: [122, 18],
        rightHand: [158, 18],
        leftHip: [129, 102],
        rightHip: [151, 102],
        leftKnee: [127, 120],
        rightKnee: [153, 120],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
    ],
  },

  // 5. Strict Single-Arm Lateral Raise
  single_arm_lateral_raise: {
    id: 'single_arm_lateral_raise',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3100,
    phases: {
      active: 'Raise Strict 90°',
      peak: 'Squeeze Side Delt',
      returnPhase: 'Slow Negative',
    },
    targetMuscles: ['rightShoulder'],
    dumbbell: 'right-horizontal',
    weightTier: 'light',
    motionArc: 'M 176 102 Q 214 90 212 60',
    frames: [
      {
        head: [136, 42],
        leftShoulder: [118, 60],
        rightShoulder: [154, 60],
        leftElbow: [106, 82],
        rightElbow: [163, 83],
        leftHand: [120, 96],
        rightHand: [162, 106],
        leftHip: [125, 98],
        rightHip: [147, 98],
        leftKnee: [123, 118],
        rightKnee: [149, 118],
        leftFoot: [120, 137],
        rightFoot: [152, 137],
      },
      {
        head: [136, 42],
        leftShoulder: [118, 60],
        rightShoulder: [154, 60],
        leftElbow: [106, 82],
        rightElbow: [182, 62],
        leftHand: [120, 96],
        rightHand: [208, 59],
        leftHip: [125, 98],
        rightHip: [147, 98],
        leftKnee: [123, 118],
        rightKnee: [149, 118],
        leftFoot: [120, 137],
        rightFoot: [152, 137],
      },
    ],
  },

  // 6. Heavy Overhead Tricep Extension
  heavy_overhead_tricep_ext: {
    id: 'heavy_overhead_tricep_ext',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Extend Overhead',
      peak: 'Lockout Triceps',
      returnPhase: 'Deep Stretch Down',
    },
    targetMuscles: ['triceps'],
    dumbbell: 'overhead-vertical',
    weightTier: 'heavy',
    motionArc: 'M 108 52 Q 112 22 128 12',
    frames: [
      {
        head: [143, 48],
        shoulder: [138, 63],
        elbow: [135, 36],
        hand: [115, 57],
        hip: [137, 96],
        knee: [138, 117],
        foot: [137, 137],
        backElbow: [141, 36],
        backHand: [120, 57],
        backKnee: [143, 116],
        backFoot: [143, 136],
      },
      {
        head: [143, 48],
        shoulder: [138, 63],
        elbow: [135, 36],
        hand: [135, 11],
        hip: [137, 96],
        knee: [138, 117],
        foot: [137, 137],
        backElbow: [141, 36],
        backHand: [140, 11],
        backKnee: [143, 116],
        backFoot: [143, 136],
      },
    ],
  },

  // 7. Plate Wrist & Reverse Wrist Curls
  plate_wrist_curls: {
    id: 'plate_wrist_curls',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 2600,
    phases: {
      active: 'Curl Wrist Up',
      peak: 'Squeeze Forearm',
      returnPhase: 'Full Wrist Stretch',
    },
    targetMuscles: ['wrists', 'forearm'],
    dumbbell: 'plate-front',
    weightTier: 'plate',
    chair: { x: 82, width: 52, seatY: 98, backSide: 'left' },
    motionArc: 'M 190 104 Q 198 86 186 74',
    frames: [
      {
        head: [124, 48],
        shoulder: [122, 65],
        elbow: [142, 92],
        hand: [176, 102],
        hip: [112, 95],
        knee: [152, 96],
        foot: [154, 137],
        backElbow: [138, 91],
        backHand: [164, 96],
        backKnee: [146, 95],
        backFoot: [148, 136],
      },
      {
        head: [124, 48],
        shoulder: [122, 65],
        elbow: [142, 92],
        hand: [175, 81],
        hip: [112, 95],
        knee: [152, 96],
        foot: [154, 137],
        backElbow: [138, 91],
        backHand: [164, 96],
        backKnee: [146, 95],
        backFoot: [148, 136],
      },
    ],
  },

  // 8. Lying / Hanging Leg Raises
  lying_hanging_leg_raises: {
    id: 'lying_hanging_leg_raises',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3200,
    phases: {
      active: 'Lift Straight to 90°',
      peak: 'Squeeze Lower Abs',
      returnPhase: 'Lower With Flat Back',
    },
    targetMuscles: ['core'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    mat: true,
    alignmentGuide: 'lowBackFloor',
    motionArc: 'M 218 116 Q 210 74 156 54',
    frames: [
      {
        head: [66, 127],
        shoulder: [88, 131],
        elbow: [114, 134],
        hand: [140, 136],
        hip: [140, 131],
        knee: [179, 128],
        foot: [216, 124],
        backElbow: [116, 132],
        backHand: [142, 134],
        backKnee: [182, 126],
        backFoot: [219, 122],
      },
      {
        head: [66, 127],
        shoulder: [88, 131],
        elbow: [114, 134],
        hand: [140, 136],
        hip: [140, 130],
        knee: [140, 92],
        foot: [138, 54],
        backElbow: [116, 132],
        backHand: [142, 134],
        backKnee: [145, 92],
        backFoot: [143, 54],
      },
    ],
  },

  /* ==========================================================================
   * CYCLE DAY 2: PULL (LATS, BACK, TRAPS, REAR DELTS, BICEPS, GRIP — 8)
   * ======================================================================== */

  // 9. Pull-ups / Chin-ups
  pullups_chinups: {
    id: 'pullups_chinups',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3300,
    phases: {
      active: 'Pull Chest to Bar',
      peak: 'Squeeze Lats',
      returnPhase: 'Control to Dead Hang',
    },
    targetMuscles: ['leftLat', 'rightLat', 'upperBack', 'leftBicep', 'rightBicep'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    pullupBar: { y: 24, grip: 'wide' },
    motionArc: 'M 214 84 L 214 42',
    frames: [
      {
        head: [140, 56],
        leftShoulder: [120, 70],
        rightShoulder: [160, 70],
        leftElbow: [106, 47],
        rightElbow: [174, 47],
        leftHand: [92, 24],
        rightHand: [188, 24],
        leftHip: [130, 105],
        rightHip: [150, 105],
        leftKnee: [129, 123],
        rightKnee: [151, 123],
        leftFoot: [135, 134],
        rightFoot: [145, 134],
      },
      {
        head: [140, 16],
        leftShoulder: [119, 34],
        rightShoulder: [161, 34],
        leftElbow: [96, 52],
        rightElbow: [184, 52],
        leftHand: [92, 24],
        rightHand: [188, 24],
        leftHip: [130, 70],
        rightHip: [150, 70],
        leftKnee: [129, 92],
        rightKnee: [151, 92],
        leftFoot: [135, 108],
        rightFoot: [145, 108],
      },
    ],
  },

  // 10. Heavy Single-Arm Dumbbell Row
  heavy_single_arm_row: {
    id: 'heavy_single_arm_row',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Row to Hip Pocket',
      peak: 'Squeeze Mid-Back',
      returnPhase: 'Full Lat Stretch',
    },
    targetMuscles: ['back', 'rearDelt', 'bicep'],
    dumbbell: 'front-horizontal',
    weightTier: 'heavy',
    chair: { x: 172, width: 48, seatY: 92, backSide: 'right' },
    alignmentGuide: 'flatSpine',
    motionArc: 'M 152 114 Q 134 102 130 74',
    frames: [
      {
        head: [179, 59],
        shoulder: [160, 68],
        elbow: [158, 94],
        hand: [156, 120],
        hip: [110, 84],
        knee: [104, 112],
        foot: [96, 137],
        backElbow: [171, 80],
        backHand: [178, 92],
        backKnee: [128, 112],
        backFoot: [132, 137],
      },
      {
        head: [179, 59],
        shoulder: [160, 68],
        elbow: [128, 57],
        hand: [136, 85],
        hip: [110, 84],
        knee: [104, 112],
        foot: [96, 137],
        backElbow: [171, 80],
        backHand: [178, 92],
        backKnee: [128, 112],
        backFoot: [132, 137],
      },
    ],
  },

  // 11. Heavy Dumbbell Pullover
  heavy_db_pullover: {
    id: 'heavy_db_pullover',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3400,
    phases: {
      active: 'Arc Deep Behind Head',
      peak: 'Stretch Lats & Serratus',
      returnPhase: 'Pull Over Chest',
    },
    targetMuscles: ['back', 'chest', 'triceps'],
    dumbbell: 'overhead-vertical',
    weightTier: 'heavy',
    mat: true,
    chair: { x: 86, width: 66, seatY: 106, backSide: 'none' },
    motionArc: 'M 116 58 Q 76 64 58 98',
    frames: [
      // Start: Heavy DB locked vertically over chest
      {
        head: [82, 95],
        shoulder: [106, 100],
        elbow: [112, 76],
        hand: [116, 52],
        hip: [158, 104],
        knee: [192, 104],
        foot: [194, 137],
        backElbow: [118, 76],
        backHand: [121, 52],
        backKnee: [198, 104],
        backFoot: [200, 136],
      },
      // Peak Stretch: Deep arc behind head
      {
        head: [82, 95],
        shoulder: [106, 100],
        elbow: [80, 94],
        hand: [54, 104],
        hip: [158, 104],
        knee: [192, 104],
        foot: [194, 137],
        backElbow: [85, 92],
        backHand: [59, 102],
        backKnee: [198, 104],
        backFoot: [200, 136],
      },
    ],
  },

  // 12. Heavy Dumbbell Shrugs
  heavy_db_shrugs: {
    id: 'heavy_db_shrugs',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 2600,
    phases: {
      active: 'Shrug Straight Up',
      peak: 'Hold 2s Trap Squeeze',
      returnPhase: 'Stretch Down Fully',
    },
    targetMuscles: ['traps', 'leftShoulder', 'rightShoulder'],
    dumbbell: 'both-horizontal',
    weightTier: 'pair',
    motionArc: 'M 94 68 L 94 48',
    frames: [
      {
        head: [140, 38],
        leftShoulder: [120, 60],
        rightShoulder: [160, 60],
        leftElbow: [114, 84],
        rightElbow: [166, 84],
        leftHand: [112, 108],
        rightHand: [168, 108],
        leftHip: [129, 98],
        rightHip: [151, 98],
        leftKnee: [127, 118],
        rightKnee: [153, 118],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
      {
        head: [140, 38],
        leftShoulder: [122, 48],
        rightShoulder: [158, 48],
        leftElbow: [114, 72],
        rightElbow: [166, 72],
        leftHand: [112, 96],
        rightHand: [168, 96],
        leftHip: [129, 98],
        rightHip: [151, 98],
        leftKnee: [127, 118],
        rightKnee: [153, 118],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
    ],
  },

  // 13. Bent-Over Single-Arm Rear Delt Fly
  single_arm_rear_delt_fly: {
    id: 'single_arm_rear_delt_fly',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3100,
    phases: {
      active: 'Sweep Single Arm Wide',
      peak: 'Squeeze Rear Delt',
      returnPhase: 'Lower With Control',
    },
    targetMuscles: ['rightShoulder', 'upperBack'],
    dumbbell: 'right-horizontal',
    weightTier: 'light',
    motionArc: 'M 156 116 Q 198 104 214 70',
    frames: [
      {
        head: [136, 58],
        leftShoulder: [116, 72],
        rightShoulder: [158, 72],
        leftElbow: [114, 94],
        rightElbow: [154, 96],
        leftHand: [119, 114],
        rightHand: [148, 118],
        leftHip: [124, 94],
        rightHip: [150, 94],
        leftKnee: [120, 116],
        rightKnee: [154, 116],
        leftFoot: [118, 137],
        rightFoot: [158, 137],
      },
      {
        head: [136, 58],
        leftShoulder: [116, 72],
        rightShoulder: [158, 72],
        leftElbow: [114, 94],
        rightElbow: [186, 71],
        leftHand: [119, 114],
        rightHand: [214, 65],
        leftHip: [124, 94],
        rightHip: [150, 94],
        leftKnee: [120, 116],
        rightKnee: [154, 116],
        leftFoot: [118, 137],
        rightFoot: [158, 137],
      },
    ],
  },

  // 14. Alternating Bicep Curls (3-frame true Left/Right alternating curl!)
  alternating_bicep_curls: {
    id: 'alternating_bicep_curls',
    view: 'front',
    tempoMode: 'alternating',
    cycleMs: 3600,
    phases: {
      active: 'Curl Left Arm',
      peak: 'Squeeze & Switch',
      returnPhase: 'Curl Right Arm',
    },
    targetMuscles: ['leftBicep', 'rightBicep'],
    dumbbell: 'both-horizontal',
    weightTier: 'pair',
    motionArc: 'M 94 104 Q 84 82 104 64',
    frames: [
      // Frame 0: Left arm curled up, right arm extended
      {
        head: [140, 39],
        leftShoulder: [121, 58],
        rightShoulder: [159, 58],
        leftElbow: [115, 83],
        rightElbow: [165, 83],
        leftHand: [116, 62],
        rightHand: [168, 108],
        leftHip: [129, 96],
        rightHip: [151, 96],
        leftKnee: [127, 117],
        rightKnee: [153, 117],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
      // Frame 1: Both arms neutral at bottom transition
      {
        head: [140, 39],
        leftShoulder: [121, 58],
        rightShoulder: [159, 58],
        leftElbow: [115, 83],
        rightElbow: [165, 83],
        leftHand: [112, 108],
        rightHand: [168, 108],
        leftHip: [129, 96],
        rightHip: [151, 96],
        leftKnee: [127, 117],
        rightKnee: [153, 117],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
      // Frame 2: Right arm curled up, left arm extended
      {
        head: [140, 39],
        leftShoulder: [121, 58],
        rightShoulder: [159, 58],
        leftElbow: [115, 83],
        rightElbow: [165, 83],
        leftHand: [112, 108],
        rightHand: [164, 62],
        leftHip: [129, 96],
        rightHip: [151, 96],
        leftKnee: [127, 117],
        rightKnee: [153, 117],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
    ],
  },

  // 15. Dumbbell Hammer Curls
  db_hammer_curls: {
    id: 'db_hammer_curls',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Hammer Curl Up',
      peak: 'Squeeze Brachialis',
      returnPhase: 'Lower Cleanly',
    },
    targetMuscles: ['bicep', 'forearm'],
    dumbbell: 'both-vertical',
    weightTier: 'pair',
    motionArc: 'M 152 106 Q 170 86 160 62',
    frames: [
      {
        head: [139, 39],
        shoulder: [136, 56],
        elbow: [136, 82],
        hand: [140, 108],
        hip: [136, 94],
        knee: [137, 116],
        foot: [136, 137],
        backElbow: [143, 81],
        backHand: [158, 63],
        backKnee: [142, 115],
        backFoot: [142, 136],
      },
      {
        head: [139, 39],
        shoulder: [136, 56],
        elbow: [138, 82],
        hand: [155, 62],
        hip: [136, 94],
        knee: [137, 116],
        foot: [136, 137],
        backElbow: [142, 81],
        backHand: [146, 107],
        backKnee: [142, 115],
        backFoot: [142, 136],
      },
    ],
  },

  // 16. Double Plate Pinch Hold (Timed Isometric Iron Grip)
  double_plate_pinch_hold: {
    id: 'double_plate_pinch_hold',
    view: 'front',
    tempoMode: 'isometric',
    cycleMs: 3200,
    phases: {
      active: 'Clamp 2 Plates / Hand',
      peak: 'Iron Grip Hold',
      returnPhase: 'Stay Tall & Steady',
    },
    targetMuscles: ['leftForearm', 'rightForearm', 'wrists'],
    dumbbell: 'plate-pinch-both',
    weightTier: 'plate',
    frames: [
      {
        head: [140, 38],
        leftShoulder: [120, 58],
        rightShoulder: [160, 58],
        leftElbow: [113, 82],
        rightElbow: [167, 82],
        leftHand: [108, 106],
        rightHand: [172, 106],
        leftHip: [129, 96],
        rightHip: [151, 96],
        leftKnee: [127, 117],
        rightKnee: [153, 117],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
      {
        head: [140, 37],
        leftShoulder: [120, 57],
        rightShoulder: [160, 57],
        leftElbow: [112, 81],
        rightElbow: [168, 81],
        leftHand: [107, 105],
        rightHand: [173, 105],
        leftHip: [129, 96],
        rightHip: [151, 96],
        leftKnee: [127, 117],
        rightKnee: [153, 117],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
    ],
  },

  /* ==========================================================================
   * CYCLE DAY 3: LEGS + GLUTES + LOWER BACK + CALVES + OBLIQUES (8)
   * ======================================================================== */

  // 17. Heavy Goblet Squat
  heavy_goblet_squat: {
    id: 'heavy_goblet_squat',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3300,
    phases: {
      active: 'Squat Deep',
      peak: 'Hold Depth',
      returnPhase: 'Drive Up Tall',
    },
    targetMuscles: ['quads', 'glutes'],
    dumbbell: 'goblet-vertical',
    weightTier: 'heavy',
    motionArc: 'M 102 84 L 102 114',
    frames: [
      {
        head: [138, 38],
        shoulder: [135, 55],
        elbow: [142, 74],
        hand: [152, 65],
        hip: [133, 92],
        knee: [135, 115],
        foot: [134, 137],
        backElbow: [147, 73],
        backHand: [154, 65],
        backKnee: [140, 114],
        backFoot: [140, 136],
      },
      {
        head: [136, 68],
        shoulder: [129, 84],
        elbow: [140, 100],
        hand: [150, 90],
        hip: [108, 114],
        knee: [149, 109],
        foot: [134, 137],
        backElbow: [145, 99],
        backHand: [152, 90],
        backKnee: [154, 108],
        backFoot: [140, 136],
      },
    ],
  },

  // 18. Bulgarian Split Squat
  bulgarian_split_squat: {
    id: 'bulgarian_split_squat',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3300,
    phases: {
      active: 'Drop Back Knee',
      peak: 'Deep Split Pause',
      returnPhase: 'Drive Front Heel',
    },
    targetMuscles: ['quads', 'glutes'],
    dumbbell: 'both-horizontal',
    weightTier: 'pair',
    chair: { x: 54, width: 48, seatY: 100, backSide: 'left' },
    motionArc: 'M 192 80 L 192 108',
    frames: [
      {
        head: [147, 40],
        shoulder: [142, 56],
        elbow: [142, 79],
        hand: [144, 102],
        hip: [138, 92],
        knee: [164, 114],
        foot: [174, 137],
        backElbow: [148, 78],
        backHand: [150, 101],
        backKnee: [115, 110],
        backFoot: [96, 100],
      },
      {
        head: [149, 60],
        shoulder: [144, 76],
        elbow: [144, 99],
        hand: [146, 122],
        hip: [136, 112],
        knee: [173, 113],
        foot: [174, 137],
        backElbow: [150, 98],
        backHand: [152, 121],
        backKnee: [116, 132],
        backFoot: [96, 100],
      },
    ],
  },

  // 19. Romanian Deadlift (RDL)
  db_rdl: {
    id: 'db_rdl',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3400,
    phases: {
      active: 'Hinge Hips Back',
      peak: 'Hamstring Stretch',
      returnPhase: 'Snap Hips Tall',
    },
    targetMuscles: ['hamstrings', 'glutes'],
    dumbbell: 'both-horizontal',
    weightTier: 'pair',
    alignmentGuide: 'flatSpine',
    motionArc: 'M 122 92 L 96 92',
    frames: [
      {
        head: [143, 38],
        shoulder: [140, 55],
        elbow: [142, 78],
        hand: [144, 101],
        hip: [138, 92],
        knee: [140, 115],
        foot: [140, 137],
        backElbow: [148, 77],
        backHand: [150, 100],
        backKnee: [145, 114],
        backFoot: [146, 136],
      },
      {
        head: [188, 67],
        shoulder: [168, 76],
        elbow: [163, 98],
        hand: [158, 121],
        hip: [114, 93],
        knee: [134, 117],
        foot: [140, 137],
        backElbow: [169, 97],
        backHand: [164, 120],
        backKnee: [139, 116],
        backFoot: [146, 136],
      },
    ],
  },

  // 20. Heavy Weighted Glute Bridge
  heavy_weighted_glute_bridge: {
    id: 'heavy_weighted_glute_bridge',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Drive Hips Up',
      peak: '1s Glute Lockout',
      returnPhase: 'Lower Slowly',
    },
    targetMuscles: ['glutes', 'hamstrings'],
    dumbbell: 'hip-horizontal',
    weightTier: 'heavy',
    mat: true,
    motionArc: 'M 142 126 L 142 94',
    frames: [
      {
        head: [66, 126],
        shoulder: [92, 131],
        elbow: [116, 130],
        hand: [142, 126],
        hip: [142, 131],
        knee: [178, 98],
        foot: [200, 136],
        backElbow: [120, 128],
        backHand: [145, 124],
        backKnee: [184, 97],
        backFoot: [206, 135],
      },
      {
        head: [66, 126],
        shoulder: [92, 131],
        elbow: [116, 118],
        hand: [142, 98],
        hip: [142, 102],
        knee: [180, 96],
        foot: [200, 136],
        backElbow: [120, 116],
        backHand: [145, 96],
        backKnee: [186, 95],
        backFoot: [206, 135],
      },
    ],
  },

  // 21. Heavy Sumo Squat (Wide Stance Front View)
  heavy_sumo_squat: {
    id: 'heavy_sumo_squat',
    view: 'front',
    tempoMode: 'eccentric-first',
    cycleMs: 3300,
    phases: {
      active: 'Sink Wide & Deep',
      peak: 'Stretch Adductors',
      returnPhase: 'Drive Tall & Squeeze',
    },
    targetMuscles: ['innerThighs', 'quads', 'glutes'],
    dumbbell: 'center-vertical',
    weightTier: 'heavy',
    motionArc: 'M 206 82 L 206 112',
    frames: [
      {
        head: [140, 38],
        leftShoulder: [122, 56],
        rightShoulder: [158, 56],
        leftElbow: [124, 78],
        rightElbow: [156, 78],
        leftHand: [134, 98],
        rightHand: [146, 98],
        leftHip: [128, 92],
        rightHip: [152, 92],
        leftKnee: [108, 114],
        rightKnee: [172, 114],
        leftFoot: [96, 137],
        rightFoot: [184, 137],
      },
      {
        head: [140, 62],
        leftShoulder: [122, 80],
        rightShoulder: [158, 80],
        leftElbow: [124, 100],
        rightElbow: [156, 100],
        leftHand: [134, 118],
        rightHand: [146, 118],
        leftHip: [126, 112],
        rightHip: [154, 112],
        leftKnee: [96, 113],
        rightKnee: [184, 113],
        leftFoot: [96, 137],
        rightFoot: [184, 137],
      },
    ],
  },

  // 22. Heavy Single-Leg Calf Raise
  single_leg_weighted_calf_raise: {
    id: 'single_leg_weighted_calf_raise',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 2800,
    phases: {
      active: 'Rise Onto Toes',
      peak: '1s Calf Squeeze',
      returnPhase: 'Lower Slowly',
    },
    targetMuscles: ['calves'],
    dumbbell: 'front-horizontal',
    weightTier: 'heavy',
    calfToeAnchor: [145, 137],
    motionArc: 'M 172 126 L 172 104',
    frames: [
      {
        head: [142, 42],
        shoulder: [140, 58],
        elbow: [140, 81],
        hand: [142, 104],
        hip: [138, 94],
        knee: [140, 116],
        foot: [140, 137],
        backElbow: [146, 79],
        backHand: [154, 92],
        backKnee: [126, 114],
        backFoot: [112, 120],
      },
      {
        head: [142, 30],
        shoulder: [140, 46],
        elbow: [140, 69],
        hand: [142, 92],
        hip: [138, 82],
        knee: [140, 104],
        foot: [140, 126],
        backElbow: [146, 67],
        backHand: [154, 80],
        backKnee: [126, 102],
        backFoot: [112, 108],
      },
    ],
  },

  // 23. Back Extensions / Weighted Superman
  weighted_back_extension: {
    id: 'weighted_back_extension',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3100,
    phases: {
      active: 'Lift Chest & Legs',
      peak: 'Squeeze Lower Back',
      returnPhase: 'Lower Smoothly',
    },
    targetMuscles: ['lowerBack', 'glutes'],
    dumbbell: 'plate-front',
    weightTier: 'plate',
    mat: true,
    motionArc: 'M 218 124 Q 214 102 198 92',
    frames: [
      {
        head: [194, 127],
        shoulder: [172, 131],
        elbow: [196, 131],
        hand: [216, 131],
        hip: [128, 133],
        knee: [92, 133],
        foot: [58, 134],
        backElbow: [198, 129],
        backHand: [218, 129],
        backKnee: [95, 132],
        backFoot: [61, 133],
      },
      {
        head: [194, 106],
        shoulder: [170, 114],
        elbow: [196, 106],
        hand: [216, 98],
        hip: [128, 132],
        knee: [92, 124],
        foot: [56, 114],
        backElbow: [198, 104],
        backHand: [218, 96],
        backKnee: [95, 122],
        backFoot: [60, 112],
      },
    ],
  },

  // 24. Heavy Suitcase Carry / March (Front Asymmetric Anti-Tilt March)
  heavy_suitcase_carry: {
    id: 'heavy_suitcase_carry',
    view: 'front',
    tempoMode: 'alternating',
    cycleMs: 2800,
    phases: {
      active: 'March Tall — Left',
      peak: 'Brace Obliques',
      returnPhase: 'March Tall — Right',
    },
    targetMuscles: ['obliques', 'rightForearm'],
    dumbbell: 'right-horizontal',
    weightTier: 'heavy',
    coreStabilityRing: true,
    frames: [
      // Left knee lifted, shoulders dead level
      {
        head: [138, 38],
        leftShoulder: [119, 58],
        rightShoulder: [157, 58],
        leftElbow: [106, 78],
        rightElbow: [164, 82],
        leftHand: [98, 92],
        rightHand: [168, 107],
        leftHip: [127, 96],
        rightHip: [149, 96],
        leftKnee: [121, 106],
        rightKnee: [151, 117],
        leftFoot: [122, 122],
        rightFoot: [153, 137],
      },
      // Mid-stance neutral
      {
        head: [138, 38],
        leftShoulder: [119, 58],
        rightShoulder: [157, 58],
        leftElbow: [108, 80],
        rightElbow: [164, 82],
        leftHand: [102, 96],
        rightHand: [168, 107],
        leftHip: [127, 96],
        rightHip: [149, 96],
        leftKnee: [125, 117],
        rightKnee: [151, 117],
        leftFoot: [123, 137],
        rightFoot: [153, 137],
      },
      // Right knee lifted, shoulders dead level
      {
        head: [138, 38],
        leftShoulder: [119, 58],
        rightShoulder: [157, 58],
        leftElbow: [106, 78],
        rightElbow: [164, 82],
        leftHand: [98, 92],
        rightHand: [168, 107],
        leftHip: [127, 96],
        rightHip: [149, 96],
        leftKnee: [125, 117],
        rightKnee: [154, 106],
        leftFoot: [123, 137],
        rightFoot: [154, 122],
      },
    ],
  },

  /* ==========================================================================
   * CYCLE DAY 4: ACTIVE RECOVERY & MOBILITY (4 DEDICATED ANIMATIONS)
   * ======================================================================== */

  // 25. Thoracic & Shoulder Openers (Kneeling Puppy / Overhead Reach Stretch)
  thoracic_shoulder_opener: {
    id: 'thoracic_shoulder_opener',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 4400,
    phases: {
      active: 'Melt Chest Down',
      peak: 'Open Shoulders',
      returnPhase: 'Breathe & Lift Softly',
    },
    targetMuscles: ['shoulders', 'back'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    mat: true,
    motionArc: 'M 156 84 L 156 114',
    frames: [
      {
        head: [176, 86],
        shoulder: [158, 94],
        elbow: [186, 114],
        hand: [212, 135],
        hip: [106, 94],
        knee: [104, 135],
        foot: [70, 136],
        backElbow: [190, 113],
        backHand: [216, 134],
        backKnee: [110, 134],
        backFoot: [76, 135],
      },
      {
        head: [178, 118],
        shoulder: [158, 122],
        elbow: [188, 130],
        hand: [216, 136],
        hip: [106, 92],
        knee: [104, 135],
        foot: [70, 136],
        backElbow: [192, 129],
        backHand: [220, 135],
        backKnee: [110, 134],
        backFoot: [76, 135],
      },
    ],
  },

  // 26. Wrist Decompression Flow (Kneeling Tabletop Forward/Back Rock)
  wrist_decompression_flow: {
    id: 'wrist_decompression_flow',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3600,
    phases: {
      active: 'Lean Gently Over Wrists',
      peak: 'Decompress Tendons',
      returnPhase: 'Rock Back Softly',
    },
    targetMuscles: ['wrists', 'forearm'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    mat: true,
    motionArc: 'M 158 72 L 194 72',
    frames: [
      {
        head: [180, 74],
        shoulder: [160, 86],
        elbow: [166, 112],
        hand: [174, 136],
        hip: [104, 92],
        knee: [108, 135],
        foot: [74, 136],
        backElbow: [172, 111],
        backHand: [180, 135],
        backKnee: [114, 134],
        backFoot: [80, 135],
      },
      {
        head: [204, 72],
        shoulder: [186, 84],
        elbow: [180, 111],
        hand: [174, 136],
        hip: [126, 88],
        knee: [108, 135],
        foot: [74, 136],
        backElbow: [186, 110],
        backHand: [180, 135],
        backKnee: [114, 134],
        backFoot: [80, 135],
      },
    ],
  },

  // 27. Hip & Hamstring Mobility Flow (3-Frame Lunge -> Half-Split -> Tall Reach)
  hip_hamstring_mobility: {
    id: 'hip_hamstring_mobility',
    view: 'profile',
    tempoMode: 'stretch',
    cycleMs: 6000,
    phases: {
      active: 'Deep Hip Flexor Lunge',
      peak: 'Half-Split Hamstring Fold',
      returnPhase: 'Smooth Reset',
    },
    targetMuscles: ['hamstrings', 'glutes', 'quads'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    mat: true,
    frames: [
      // Frame 0: Deep kneeling hip flexor lunge
      {
        head: [152, 54],
        shoulder: [148, 70],
        elbow: [144, 52],
        hand: [144, 32],
        hip: [146, 108],
        knee: [182, 112],
        foot: [188, 136],
        backElbow: [150, 52],
        backHand: [150, 32],
        backKnee: [108, 135],
        backFoot: [78, 136],
      },
      // Frame 1: Half-split straight-leg hamstring fold
      {
        head: [162, 92],
        shoulder: [144, 96],
        elbow: [162, 116],
        hand: [176, 134],
        hip: [106, 108],
        knee: [150, 122],
        foot: [192, 136],
        backElbow: [166, 115],
        backHand: [180, 133],
        backKnee: [104, 135],
        backFoot: [74, 136],
      },
      // Frame 2: Neutral kneeling recovery reset
      {
        head: [144, 56],
        shoulder: [140, 72],
        elbow: [146, 94],
        hand: [156, 112],
        hip: [134, 106],
        knee: [172, 112],
        foot: [180, 136],
        backElbow: [150, 93],
        backHand: [160, 111],
        backKnee: [106, 135],
        backFoot: [76, 136],
      },
    ],
  },

  // 28. 4-4-4-4 Box Breathing Recovery (Calm Seated Athlete + Concentric Neon Breathing Orb)
  recovery_box_breathing: {
    id: 'recovery_box_breathing',
    view: 'front',
    tempoMode: 'isometric',
    cycleMs: 6400,
    phases: {
      active: 'Inhale 4s',
      peak: 'Hold 4s — Calm CNS',
      returnPhase: 'Exhale 4s Slowly',
    },
    targetMuscles: ['core', 'leftShoulder', 'rightShoulder'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    mat: true,
    breathingOrb: true,
    frames: [
      {
        head: [140, 56],
        leftShoulder: [122, 74],
        rightShoulder: [158, 74],
        leftElbow: [110, 98],
        rightElbow: [170, 98],
        leftHand: [104, 118],
        rightHand: [176, 118],
        leftHip: [128, 114],
        rightHip: [152, 114],
        leftKnee: [104, 128],
        rightKnee: [176, 128],
        leftFoot: [132, 134],
        rightFoot: [148, 134],
      },
      {
        head: [140, 53],
        leftShoulder: [120, 71],
        rightShoulder: [160, 71],
        leftElbow: [109, 97],
        rightElbow: [171, 97],
        leftHand: [104, 118],
        rightHand: [176, 118],
        leftHip: [128, 114],
        rightHip: [152, 114],
        leftKnee: [104, 128],
        rightKnee: [176, 128],
        leftFoot: [132, 134],
        rightFoot: [148, 134],
      },
    ],
  },

  /* ==========================================================================
   * LEGACY / EXPRESS COMPATIBILITY SPEC
   * ======================================================================== */
  plank: {
    id: 'plank',
    view: 'profile',
    tempoMode: 'isometric',
    cycleMs: 3600,
    phases: {
      active: 'Brace Core',
      peak: 'Hold Steady',
      returnPhase: 'Steady Breath',
    },
    targetMuscles: ['core', 'shoulders'],
    dumbbell: 'none',
    weightTier: 'bodyweight',
    mat: true,
    alignmentGuide: 'bodyLine',
    coreStabilityRing: true,
    frames: [
      {
        head: [204, 105],
        shoulder: [183, 110],
        elbow: [182, 135],
        hand: [206, 136],
        hip: [124, 117],
        knee: [94, 126],
        foot: [64, 136],
        backElbow: [188, 134],
        backHand: [212, 135],
        backKnee: [98, 125],
        backFoot: [68, 135],
      },
      {
        head: [204, 103.5],
        shoulder: [183, 108.5],
        elbow: [182, 135],
        hand: [206, 136],
        hip: [124, 115.5],
        knee: [94, 125.5],
        foot: [64, 136],
        backElbow: [188, 134],
        backHand: [212, 135],
        backKnee: [98, 124.5],
        backFoot: [68, 135],
      },
    ],
  },
};

/**
 * Backward-compatible alias lookup so V1–V4 exercise IDs (e.g., ExpressWorkoutModal)
 * seamlessly resolve to their upgraded V5 dedicated animations.
 */
export const LEGACY_STRENGTH_ANIMATION_ALIASES: Record<string, string> = {
  'push-ups': 'decline_pushups',
  'db-floor-press': 'db_floor_press',
  'db-shoulder-press': 'db_overhead_press',
  'db-lateral-raises': 'single_arm_lateral_raise',
  'chair-dips': 'heavy_overhead_tricep_ext',
  'overhead-db-tricep-ext': 'heavy_overhead_tricep_ext',
  'pull-ups': 'pullups_chinups',
  'chin-ups': 'pullups_chinups',
  'one-arm-db-row': 'heavy_single_arm_row',
  'db-rear-delt-fly': 'single_arm_rear_delt_fly',
  'db-bicep-curls': 'alternating_bicep_curls',
  'db-hammer-curls': 'db_hammer_curls',
  'db-goblet-squats': 'heavy_goblet_squat',
  'bulgarian-split-squats': 'bulgarian_split_squat',
  'db-rdl': 'db_rdl',
  'single-leg-calf-raises': 'single_leg_weighted_calf_raise',
  'leg-raises': 'lying_hanging_leg_raises',
  'rest-stretching': 'hip_hamstring_mobility',
};

export function resolveStrengthAnimationSpec(exerciseId: string): StrengthExerciseAnimationSpec {
  if (STRENGTH_ANIMATIONS[exerciseId]) {
    return STRENGTH_ANIMATIONS[exerciseId];
  }
  const alias = LEGACY_STRENGTH_ANIMATION_ALIASES[exerciseId];
  if (alias && STRENGTH_ANIMATIONS[alias]) {
    return STRENGTH_ANIMATIONS[alias];
  }
  return STRENGTH_ANIMATIONS.db_floor_press;
}
