export type Point2D = [number, number];

export type MuscleAnchorKey =
  | 'chest'
  | 'shoulders'
  | 'leftShoulder'
  | 'rightShoulder'
  | 'triceps'
  | 'bicep'
  | 'leftBicep'
  | 'rightBicep'
  | 'forearm'
  | 'back'
  | 'upperBack'
  | 'leftLat'
  | 'rightLat'
  | 'rearDelt'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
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
  | 'overhead-vertical';

export interface ChairPropConfig {
  x: number;
  width: number;
  seatY: number;
  backSide: 'left' | 'right';
}

export interface PullupBarPropConfig {
  y: number;
  grip: 'wide' | 'narrow';
}

export interface StrengthExerciseAnimationSpec {
  id: string;
  view: 'profile' | 'front';
  tempoMode: 'concentric-first' | 'eccentric-first' | 'isometric' | 'stretch';
  cycleMs: number;
  phases: {
    active: string;
    peak: string;
    returnPhase: string;
  };
  targetMuscles: MuscleAnchorKey[];
  dumbbell: DumbbellMode;
  mat?: boolean;
  chair?: ChairPropConfig;
  pullupBar?: PullupBarPropConfig;
  alignmentGuide?: 'bodyLine' | 'lowBackFloor' | 'flatSpine';
  coreStabilityRing?: boolean;
  calfToeAnchor?: Point2D;
  motionArc?: string;
  frames: (ProfilePoseFrame | FrontPoseFrame)[];
}

export const STRENGTH_ANIMATIONS: Record<string, StrengthExerciseAnimationSpec> = {
  /* ===================== DAY 1: PUSH ===================== */
  'push-ups': {
    id: 'push-ups',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3200,
    phases: {
      active: 'Control Down',
      peak: 'Chest Hover',
      returnPhase: 'Push Up',
    },
    targetMuscles: ['chest', 'shoulders', 'triceps'],
    dumbbell: 'none',
    mat: true,
    alignmentGuide: 'bodyLine',
    motionArc: 'M 218 92 L 218 118',
    frames: [
      {
        head: [204, 83],
        shoulder: [184, 90],
        elbow: [184, 113],
        hand: [184, 136],
        hip: [124, 111],
        knee: [94, 123],
        foot: [64, 136],
        backElbow: [190, 111],
        backHand: [190, 135],
        backKnee: [98, 122],
        backFoot: [68, 135],
      },
      {
        head: [208, 114],
        shoulder: [186, 120],
        elbow: [164, 110],
        hand: [184, 136],
        hip: [125, 127],
        knee: [95, 131],
        foot: [64, 136],
        backElbow: [170, 108],
        backHand: [190, 135],
        backKnee: [99, 130],
        backFoot: [68, 135],
      },
    ],
  },

  'db-floor-press': {
    id: 'db-floor-press',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Press Up',
      peak: 'Squeeze Chest',
      returnPhase: 'Control Down',
    },
    targetMuscles: ['chest', 'triceps'],
    dumbbell: 'both-horizontal',
    mat: true,
    motionArc: 'M 78 106 L 78 78',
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
        hand: [96, 78],
        hip: [148, 131],
        knee: [180, 102],
        foot: [204, 136],
        backElbow: [103, 102],
        backHand: [103, 76],
        backKnee: [186, 101],
        backFoot: [210, 135],
      },
    ],
  },

  'db-shoulder-press': {
    id: 'db-shoulder-press',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3100,
    phases: {
      active: 'Press Overhead',
      peak: 'Lockout Squeeze',
      returnPhase: 'Control Down',
    },
    targetMuscles: ['leftShoulder', 'rightShoulder', 'triceps'],
    dumbbell: 'both-horizontal',
    motionArc: 'M 86 52 Q 86 30 104 20',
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
        leftHand: [122, 20],
        rightHand: [158, 20],
        leftHip: [129, 102],
        rightHip: [151, 102],
        leftKnee: [127, 120],
        rightKnee: [153, 120],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
    ],
  },

  'db-lateral-raises': {
    id: 'db-lateral-raises',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3200,
    phases: {
      active: 'Raise to 90°',
      peak: 'Squeeze Delts',
      returnPhase: 'Control Down',
    },
    targetMuscles: ['leftShoulder', 'rightShoulder'],
    dumbbell: 'both-horizontal',
    motionArc: 'M 72 96 Q 62 76 70 58',
    frames: [
      {
        head: [140, 42],
        leftShoulder: [122, 60],
        rightShoulder: [158, 60],
        leftElbow: [113, 83],
        rightElbow: [167, 83],
        leftHand: [115, 105],
        rightHand: [165, 105],
        leftHip: [129, 98],
        rightHip: [151, 98],
        leftKnee: [127, 118],
        rightKnee: [153, 118],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
      {
        head: [140, 42],
        leftShoulder: [122, 60],
        rightShoulder: [158, 60],
        leftElbow: [96, 62],
        rightElbow: [184, 62],
        leftHand: [71, 59],
        rightHand: [209, 59],
        leftHip: [129, 98],
        rightHip: [151, 98],
        leftKnee: [127, 118],
        rightKnee: [153, 118],
        leftFoot: [124, 137],
        rightFoot: [156, 137],
      },
    ],
  },

  'chair-dips': {
    id: 'chair-dips',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3100,
    phases: {
      active: 'Lower to 90°',
      peak: 'Hold Depth',
      returnPhase: 'Press Up',
    },
    targetMuscles: ['triceps', 'shoulders'],
    dumbbell: 'none',
    chair: { x: 56, width: 52, seatY: 92, backSide: 'left' },
    motionArc: 'M 152 94 L 152 118',
    frames: [
      {
        head: [126, 48],
        shoulder: [122, 64],
        elbow: [113, 79],
        hand: [106, 92],
        hip: [134, 102],
        knee: [168, 118],
        foot: [204, 137],
        backElbow: [109, 78],
        backHand: [102, 92],
        backKnee: [173, 117],
        backFoot: [209, 136],
      },
      {
        head: [130, 68],
        shoulder: [126, 84],
        elbow: [100, 80],
        hand: [106, 92],
        hip: [138, 121],
        knee: [171, 126],
        foot: [204, 137],
        backElbow: [96, 79],
        backHand: [102, 92],
        backKnee: [176, 125],
        backFoot: [209, 136],
      },
    ],
  },

  'overhead-db-tricep-ext': {
    id: 'overhead-db-tricep-ext',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Extend Up',
      peak: 'Squeeze Triceps',
      returnPhase: 'Hinge Down',
    },
    targetMuscles: ['triceps'],
    dumbbell: 'overhead-vertical',
    motionArc: 'M 108 50 Q 112 22 126 14',
    frames: [
      {
        head: [143, 48],
        shoulder: [138, 63],
        elbow: [135, 36],
        hand: [116, 56],
        hip: [137, 96],
        knee: [138, 117],
        foot: [137, 137],
        backElbow: [141, 36],
        backHand: [121, 56],
        backKnee: [143, 116],
        backFoot: [143, 136],
      },
      {
        head: [143, 48],
        shoulder: [138, 63],
        elbow: [135, 36],
        hand: [135, 13],
        hip: [137, 96],
        knee: [138, 117],
        foot: [137, 137],
        backElbow: [141, 36],
        backHand: [140, 13],
        backKnee: [143, 116],
        backFoot: [143, 136],
      },
    ],
  },

  /* ===================== DAY 2: PULL ===================== */
  'pull-ups': {
    id: 'pull-ups',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3300,
    phases: {
      active: 'Pull Chest Up',
      peak: 'Squeeze Lats',
      returnPhase: 'Control Down',
    },
    targetMuscles: ['leftLat', 'rightLat', 'upperBack'],
    dumbbell: 'none',
    pullupBar: { y: 24, grip: 'wide' },
    motionArc: 'M 214 82 L 214 44',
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
        head: [140, 17],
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

  'chin-ups': {
    id: 'chin-ups',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3200,
    phases: {
      active: 'Pull Chin Over',
      peak: 'Squeeze Biceps',
      returnPhase: 'Control Down',
    },
    targetMuscles: ['leftBicep', 'rightBicep', 'leftLat', 'rightLat'],
    dumbbell: 'none',
    pullupBar: { y: 24, grip: 'narrow' },
    motionArc: 'M 206 82 L 206 42',
    frames: [
      {
        head: [140, 56],
        leftShoulder: [122, 70],
        rightShoulder: [158, 70],
        leftElbow: [120, 47],
        rightElbow: [160, 47],
        leftHand: [120, 24],
        rightHand: [160, 24],
        leftHip: [130, 105],
        rightHip: [150, 105],
        leftKnee: [130, 123],
        rightKnee: [150, 123],
        leftFoot: [135, 134],
        rightFoot: [145, 134],
      },
      {
        head: [140, 14],
        leftShoulder: [122, 32],
        rightShoulder: [158, 32],
        leftElbow: [112, 54],
        rightElbow: [168, 54],
        leftHand: [120, 24],
        rightHand: [160, 24],
        leftHip: [130, 68],
        rightHip: [150, 68],
        leftKnee: [130, 90],
        rightKnee: [150, 90],
        leftFoot: [135, 106],
        rightFoot: [145, 106],
      },
    ],
  },

  'one-arm-db-row': {
    id: 'one-arm-db-row',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Row to Hip',
      peak: 'Squeeze Lat',
      returnPhase: 'Stretch Down',
    },
    targetMuscles: ['back', 'rearDelt', 'bicep'],
    dumbbell: 'front-horizontal',
    chair: { x: 172, width: 48, seatY: 92, backSide: 'right' },
    alignmentGuide: 'flatSpine',
    motionArc: 'M 152 114 Q 134 102 132 76',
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
        elbow: [130, 58],
        hand: [137, 86],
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

  'db-rear-delt-fly': {
    id: 'db-rear-delt-fly',
    view: 'front',
    tempoMode: 'concentric-first',
    cycleMs: 3100,
    phases: {
      active: 'Sweep Wide',
      peak: 'Squeeze Blades',
      returnPhase: 'Control Down',
    },
    targetMuscles: ['leftShoulder', 'rightShoulder', 'upperBack'],
    dumbbell: 'both-horizontal',
    motionArc: 'M 116 112 Q 74 102 66 70',
    frames: [
      {
        head: [140, 58],
        leftShoulder: [118, 72],
        rightShoulder: [162, 72],
        leftElbow: [125, 95],
        rightElbow: [155, 95],
        leftHand: [130, 116],
        rightHand: [150, 116],
        leftHip: [127, 94],
        rightHip: [153, 94],
        leftKnee: [123, 116],
        rightKnee: [157, 116],
        leftFoot: [120, 137],
        rightFoot: [160, 137],
      },
      {
        head: [140, 58],
        leftShoulder: [118, 72],
        rightShoulder: [162, 72],
        leftElbow: [92, 72],
        rightElbow: [188, 72],
        leftHand: [66, 67],
        rightHand: [214, 67],
        leftHip: [127, 94],
        rightHip: [153, 94],
        leftKnee: [123, 116],
        rightKnee: [157, 116],
        leftFoot: [120, 137],
        rightFoot: [160, 137],
      },
    ],
  },

  'db-bicep-curls': {
    id: 'db-bicep-curls',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Curl Up',
      peak: 'Squeeze Biceps',
      returnPhase: 'Lower Slowly',
    },
    targetMuscles: ['bicep'],
    dumbbell: 'both-horizontal',
    motionArc: 'M 152 106 Q 170 86 158 64',
    frames: [
      {
        head: [139, 39],
        shoulder: [136, 56],
        elbow: [136, 82],
        hand: [140, 108],
        hip: [136, 94],
        knee: [137, 116],
        foot: [136, 137],
        backElbow: [142, 81],
        backHand: [146, 107],
        backKnee: [142, 115],
        backFoot: [142, 136],
      },
      {
        head: [139, 39],
        shoulder: [136, 56],
        elbow: [138, 82],
        hand: [154, 62],
        hip: [136, 94],
        knee: [137, 116],
        foot: [136, 137],
        backElbow: [144, 81],
        backHand: [158, 62],
        backKnee: [142, 115],
        backFoot: [142, 136],
      },
    ],
  },

  'db-hammer-curls': {
    id: 'db-hammer-curls',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3000,
    phases: {
      active: 'Hammer Curl',
      peak: 'Forearm Squeeze',
      returnPhase: 'Control Switch',
    },
    targetMuscles: ['bicep', 'forearm'],
    dumbbell: 'both-vertical',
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

  /* ===================== DAY 3: LEGS & CORE ===================== */
  'db-goblet-squats': {
    id: 'db-goblet-squats',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3300,
    phases: {
      active: 'Squat Deep',
      peak: 'Hold Depth',
      returnPhase: 'Drive Up',
    },
    targetMuscles: ['quads', 'glutes'],
    dumbbell: 'goblet-vertical',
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

  'bulgarian-split-squats': {
    id: 'bulgarian-split-squats',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3300,
    phases: {
      active: 'Drop Knee Down',
      peak: 'Bottom Pause',
      returnPhase: 'Drive Through Heel',
    },
    targetMuscles: ['quads', 'glutes'],
    dumbbell: 'both-horizontal',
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

  'db-rdl': {
    id: 'db-rdl',
    view: 'profile',
    tempoMode: 'eccentric-first',
    cycleMs: 3400,
    phases: {
      active: 'Hinge Hips Back',
      peak: 'Hamstring Stretch',
      returnPhase: 'Snap Hips Up',
    },
    targetMuscles: ['hamstrings', 'glutes'],
    dumbbell: 'both-horizontal',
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

  'single-leg-calf-raises': {
    id: 'single-leg-calf-raises',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 2800,
    phases: {
      active: 'Rise Onto Toes',
      peak: 'Pause & Squeeze',
      returnPhase: 'Lower Slowly',
    },
    targetMuscles: ['calves'],
    dumbbell: 'front-horizontal',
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

  'leg-raises': {
    id: 'leg-raises',
    view: 'profile',
    tempoMode: 'concentric-first',
    cycleMs: 3200,
    phases: {
      active: 'Lift to 90°',
      peak: 'Squeeze Core',
      returnPhase: 'Control Down',
    },
    targetMuscles: ['core'],
    dumbbell: 'none',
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

  /* ===================== DAY 4: REST DAY STRETCH ===================== */
  'rest-stretching': {
    id: 'rest-stretching',
    view: 'profile',
    tempoMode: 'stretch',
    cycleMs: 6400,
    phases: {
      active: 'Overhead Reach',
      peak: 'Hamstring Fold',
      returnPhase: 'Wrist & Spine Flow',
    },
    targetMuscles: ['shoulders', 'hamstrings', 'wrists'],
    dumbbell: 'none',
    mat: true,
    coreStabilityRing: true,
    frames: [
      // Overhead shoulder reach
      {
        head: [139, 42],
        shoulder: [136, 58],
        elbow: [134, 37],
        hand: [136, 16],
        hip: [136, 94],
        knee: [136, 116],
        foot: [136, 137],
        backElbow: [141, 37],
        backHand: [143, 16],
        backKnee: [141, 115],
        backFoot: [142, 136],
      },
      // Gentle forward hamstring fold
      {
        head: [164, 100],
        shoulder: [152, 87],
        elbow: [150, 109],
        hand: [145, 131],
        hip: [120, 92],
        knee: [131, 115],
        foot: [136, 137],
        backElbow: [156, 108],
        backHand: [151, 130],
        backKnee: [136, 114],
        backFoot: [142, 136],
      },
      // Kneeling wrist & shoulder recovery opener
      {
        head: [146, 68],
        shoulder: [138, 82],
        elbow: [154, 106],
        hand: [168, 135],
        hip: [112, 106],
        knee: [124, 135],
        foot: [90, 136],
        backElbow: [160, 105],
        backHand: [174, 134],
        backKnee: [130, 134],
        backFoot: [96, 135],
      },
    ],
  },
};
