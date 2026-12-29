/**
 * Unified Pro 2D Illustrated Anatomical Athlete IK Pose Registry
 *
 * - Complete Handstand Pack: 23 / 23 Exercises (100% Pro IK Coverage via `poses/handstandPoses.js`)
 * - Strength Step 1 Core Benchmarks: 5 Exercises (`db_floor_press`, `decline_pushups`,
 *   `db_floor_flyes`, `single_arm_lateral_raise`, `heavy_goblet_squat`) + exact legacy aliases
 */

import {
  angleOf,
  deg,
  lerp,
  solveTwoBoneIK,
  vecLerp,
} from './proRigEngine';
import { HANDSTAND_PRO_POSES } from './poses/handstandPoses';

// Exact legacy aliases mapping cleanly to their identical V5/V6 canonical benchmark IDs
const PRO_RIG_ALIASES = {
  'db-floor-press': 'db_floor_press',
  'db-lateral-raises': 'single_arm_lateral_raise',
  'db-goblet-squats': 'heavy_goblet_squat',
};

const STRENGTH_CORE_PRO_POSES = {
  /* ==========================================================================
   * 1. DUMBBELL FLOOR PRESS (`db_floor_press` — Strength Day 1 #1)
   * ======================================================================== */
  db_floor_press: {
    id: 'db_floor_press',
    view: 'side',
    category: 'strength',
    cycleMs: 3200,
    floorY: 170,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'PRESS UP',
        peak: 'LOCKOUT SQUEEZE',
        eccentric: 'LOWER TO MAT',
        reset: 'SOFT FLOOR PAUSE',
      },
    },
    defaultMusclesLabel: 'Mid Chest • Triceps • Front Delts',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      mat: { x: 46, width: 224, y: 170 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const head = [74, 158];
      const shoulder = [102, 158 - breath * 0.5];
      const hip = [158, 161];

      const frontAnkleTarget = [214, 166];
      const backAnkleTarget = [224, 166];
      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 39, 37, -1);
      const backLeg = solveTwoBoneIK([hip[0] + 4, hip[1] - 1], backAnkleTarget, 39, 37, -1);

      const frontHandTarget = [
        lerp(115, 112, rep),
        lerp(134, 105, rep) + inertia * 1.2,
      ];
      const backHandTarget = [
        frontHandTarget[0] - 9,
        frontHandTarget[1] - 5,
      ];

      const upperArmProj = lerp(20.5, 29, rep);
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, upperArmProj, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 3], backHandTarget, upperArmProj, 25, 1);

      const chestPt = [shoulder[0] + 17, shoulder[1] - 7];
      const tricepPt = vecLerp(shoulder, frontArm.mid, 0.52);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
        breath,
        floorY: 170,
        head,
        neckBase: shoulder,
        shoulder,
        hip,
        frontArm,
        backArm,
        frontLeg,
        backLeg,
        frontHandStyle: 'fist',
        backHandStyle: 'fist',
        frontHandAngle: -90,
        backHandAngle: -90,
        frontSneaker: { angle: 0, facing: 1, scale: 0.96 },
        backSneaker: { angle: 0, facing: 1, scale: 0.92 },
        shadow: { cx: 150, rx: 98, ry: 5, opacity: 0.54 },
        guides: [
          { type: 'arrow', x1: 132, y1: 130, x2: 132, y2: 103 },
        ],
        muscles: [
          { id: 'chest', x: chestPt[0], y: chestPt[1], rx: 11.5, ry: 6.2, rot: 4, weight: 1.0 },
          { id: 'triceps', x: tricepPt[0], y: tricepPt[1] + 2, rx: 7.5, ry: 4.2, rot: deg(angleOf(shoulder, frontArm.mid)), weight: 0.85 },
          { id: 'front_delts', x: shoulder[0] + 1.5, y: shoulder[1] - 2.5, rx: 6.2, ry: 5.5, rot: 0, weight: 0.68 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'back',
            x: backArm.end[0],
            y: backArm.end[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: 0,
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0],
            y: frontArm.end[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: 0,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 2. DECLINE / FEET-ELEVATED PUSH-UPS (`decline_pushups` — Strength Day 1 #2)
   * ======================================================================== */
  decline_pushups: {
    id: 'decline_pushups',
    view: 'side',
    category: 'strength',
    cycleMs: 3100,
    floorY: 172,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'LOWER CHEST',
        peak: 'HOVER PAUSE',
        concentric: 'PRESS TALL',
        reset: 'LOCK & BRACE',
      },
    },
    defaultMusclesLabel: 'Upper Chest • Front Delts • Triceps',
    defaultGearTag: 'Bodyweight',
    stage: {
      bench: { x: 36, width: 68, topY: 126, floorY: 172 },
      mat: { x: 164, width: 118, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const breath = tempo.breath;

      const frontBenchAnkle = [92, 116];
      const backBenchAnkle = [83, 116];
      const frontHandTarget = [234, 169];
      const backHandTarget = [223, 169];

      const shoulder = [lerp(228, 234, rep), lerp(121, 151, rep)];
      const hip = [lerp(158, 161, rep), lerp(121, 136, rep) - breath * 0.6];
      const head = [shoulder[0] + 19, shoulder[1] - lerp(3.5, 1.5, rep)];

      const upperArmProj = lerp(26.5, 22.5, rep);
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, upperArmProj, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 2], backHandTarget, upperArmProj, 24, 1);

      const frontLeg = solveTwoBoneIK(hip, frontBenchAnkle, 35.5, 33.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1] - 1], backBenchAnkle, 35.5, 33.5, -1);

      const chestPt = vecLerp(shoulder, hip, 0.22);
      const corePt = vecLerp(hip, shoulder, 0.44);
      const tricepPt = vecLerp(shoulder, frontArm.mid, 0.52);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
        breath,
        floorY: 172,
        head,
        neckBase: shoulder,
        shoulder,
        hip,
        frontArm,
        backArm,
        frontLeg,
        backLeg,
        frontHandStyle: 'flat',
        backHandStyle: 'flat',
        frontSneaker: { angle: 82, facing: 1, scale: 0.92 },
        backSneaker: { angle: 82, facing: 1, scale: 0.88 },
        shadow: {
          cx: lerp(186, 194, rep),
          rx: lerp(62, 74, rep),
          ry: 5,
          opacity: lerp(0.42, 0.64, rep),
        },
        guides: [
          { type: 'arrow', x1: 256, y1: 122, x2: 256, y2: 154 },
        ],
        muscles: [
          { id: 'chest', x: chestPt[0] + 1, y: chestPt[1] + 5.5, rx: 11, ry: 5.8, rot: lerp(0, 12, rep), weight: 1.0 },
          { id: 'front_delts', x: shoulder[0] + 1, y: shoulder[1] + 0.5, rx: 6.5, ry: 6, rot: 0, weight: 0.88 },
          { id: 'triceps', x: tricepPt[0] - 1, y: tricepPt[1], rx: 7, ry: 4, rot: deg(angleOf(shoulder, frontArm.mid)), weight: 0.78 },
          { id: 'core', x: corePt[0], y: corePt[1] + 4, rx: 11, ry: 4.5, rot: lerp(0, 12, rep), weight: 0.52 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 3. DUMBBELL FLOOR CHEST FLYES (`db_floor_flyes` — Strength Day 1 #3)
   * Polished elevated supine-front anatomy: smooth tapered shoulders & ribcage
   * curves + smooth tangential wrist-to-dumbbell rotation along the fly arc.
   * ======================================================================== */
  db_floor_flyes: {
    id: 'db_floor_flyes',
    view: 'supine-front',
    category: 'strength',
    cycleMs: 3400,
    floorY: 178,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'HUG INWARD',
        peak: 'SQUEEZE PECS',
        eccentric: 'OPEN WIDE',
        reset: 'SOFT FLOOR TOUCH',
      },
    },
    defaultMusclesLabel: 'Inner & Outer Chest • Front Delts',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      mat: {
        perspective: true,
        cx: 160,
        topY: 108,
        bottomY: 186,
        topW: 168,
        bottomW: 248,
      },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const leftShoulder = [135, 134];
      const rightShoulder = [185, 134];
      const head = [160, 114];

      const leftHip = [146, 158];
      const rightHip = [174, 158];
      const leftKnee = [142, 149];
      const rightKnee = [178, 149];
      const leftAnkle = [139, 174];
      const rightAnkle = [181, 174];

      const leftAngleRad = (lerp(166, 284, rep) * Math.PI) / 180;
      const rightAngleRad = (lerp(14, -104, rep) * Math.PI) / 180;
      const arcRadius = 52;

      const leftHandTarget = [
        leftShoulder[0] + Math.cos(leftAngleRad) * arcRadius,
        leftShoulder[1] + Math.sin(leftAngleRad) * arcRadius + inertia * 1.1,
      ];
      const rightHandTarget = [
        rightShoulder[0] + Math.cos(rightAngleRad) * arcRadius,
        rightShoulder[1] + Math.sin(rightAngleRad) * arcRadius + inertia * 1.1,
      ];

      const leftArm = solveTwoBoneIK(leftShoulder, leftHandTarget, 28.5, 26.5, -1);
      const rightArm = solveTwoBoneIK(rightShoulder, rightHandTarget, 28.5, 26.5, 1);

      const chestLift = breath * 0.7;
      // Smooth organic athletic V-taper curves (zero boxy vertices)
      const torsoBasePath = [
        `M 150 ${122 - chestLift}`,
        `C 156 ${120 - chestLift}, 164 ${120 - chestLift}, 170 ${122 - chestLift}`,
        `C 179 124, 187 128, 189 135`,
        `C 190 142, 185 150, 179 156`,
        `C 176 160, 174 163, 172 164`,
        `L 148 164`,
        `C 146 163, 144 160, 141 156`,
        `C 135 150, 130 142, 131 135`,
        `C 133 128, 141 124, 150 ${122 - chestLift}`,
        'Z',
      ].join(' ');

      const tankPath = [
        `M 145 126`,
        `Q 160 ${133 - chestLift * 0.4}, 175 126`,
        `C 182 129, 186 134, 186 140`,
        `C 185 147, 181 154, 175 159`,
        `Q 160 161, 145 159`,
        `C 139 154, 135 147, 134 140`,
        `C 134 134, 138 129, 145 126`,
        'Z',
      ].join(' ');

      const shortsPath = [
        'M 144 156',
        'Q 160 158, 176 156',
        'C 179 160, 181 164, 180 167',
        'Q 171 169, 163 167',
        'Q 160 164, 157 167',
        'Q 149 169, 140 167',
        'C 139 164, 141 160, 144 156',
        'Z',
      ].join(' ');

      return {
        view: 'supine-front',
        breath,
        floorY: 178,
        head,
        leftShoulder,
        rightShoulder,
        leftHip,
        rightHip,
        leftKnee,
        rightKnee,
        leftAnkle,
        rightAnkle,
        leftArm,
        rightArm,
        torsoBasePath,
        tankPath,
        shortsPath,
        shadow: { cx: 160, cy: 164, rx: 66, ry: 11.5, opacity: 0.4 },
        guides: [
          { type: 'arc', d: 'M 86 136 A 54 54 0 0 1 142 82' },
          { type: 'arc', d: 'M 234 136 A 54 54 0 0 0 178 82' },
        ],
        muscles: [
          { id: 'chest', x: 149, y: 136, rx: 10.2, ry: 6.6, rot: -10, weight: 1.0 },
          { id: 'chest', x: 171, y: 136, rx: 10.2, ry: 6.6, rot: 10, weight: 1.0 },
          { id: 'front_delts', x: 135, y: 134, rx: 5.2, ry: 4.8, rot: -14, weight: 0.62 },
          { id: 'front_delts', x: 185, y: 134, rx: 5.2, ry: 4.8, rot: 14, weight: 0.62 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: leftArm.end[0],
            y: leftArm.end[1],
            tier: 'pair',
            orientation: 'vertical',
            angle: lerp(-68, 0, rep),
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: rightArm.end[0],
            y: rightArm.end[1],
            tier: 'pair',
            orientation: 'vertical',
            angle: lerp(68, 0, rep),
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 4. STRICT SINGLE-ARM LATERAL RAISE (`single_arm_lateral_raise` — Day 1 #5)
   * ======================================================================== */
  single_arm_lateral_raise: {
    id: 'single_arm_lateral_raise',
    view: 'front',
    category: 'strength',
    cycleMs: 3200,
    floorY: 178,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'SWEEP TO 90°',
        peak: '1s DELT HOLD',
        eccentric: 'SLOW LOWER',
        reset: 'RESET TALL',
      },
    },
    defaultMusclesLabel: 'Side Delts (Lateral Deltoids)',
    defaultGearTag: '5 kg',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const leftAnkle = [142, 174];
      const rightAnkle = [178, 174];
      const leftHip = [148, 108];
      const rightHip = [172, 108];
      const leftShoulder = [139, 60 - breath * 0.5];
      const rightShoulder = [181, 60 - breath * 0.5];
      const head = [160, 39 - breath * 0.5];

      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 35, 33, -1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 35, 33, 1);

      const leftHandTarget = [129, 108];
      const leftArm = solveTwoBoneIK(leftShoulder, leftHandTarget, 26.5, 25, 1);

      const sweepAngleRad = (lerp(78, 3, rep) * Math.PI) / 180;
      const armArcRadius = 50.2;
      const rightHandTarget = [
        rightShoulder[0] + Math.cos(sweepAngleRad) * armArcRadius,
        rightShoulder[1] + Math.sin(sweepAngleRad) * armArcRadius + inertia * 1.6,
      ];
      const rightArm = solveTwoBoneIK(rightShoulder, rightHandTarget, 27, 25, -1);

      return {
        view: 'front',
        breath,
        floorY: 178,
        head,
        neckBase: [160, 56],
        leftShoulder,
        rightShoulder,
        leftHip,
        rightHip,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        shadow: { cx: 160, rx: 40, ry: 5.2, opacity: 0.55 },
        guides: [
          { type: 'arc', d: 'M 194 108 A 50 50 0 0 0 232 63' },
        ],
        muscles: [
          { id: 'side_delts', x: rightShoulder[0] + 3.5, y: rightShoulder[1] + 2, rx: 7.6, ry: 7, rot: -18, weight: 1.0 },
          { id: 'upper_back', x: rightShoulder[0] - 5, y: rightShoulder[1] - 3, rx: 6.5, ry: 3.6, rot: 18, weight: 0.42 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: rightArm.end[0],
            y: rightArm.end[1],
            tier: 'light',
            orientation: 'horizontal',
            angle: lerp(14, 4, rep),
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 5. HEAVY GOBLET SQUAT (`heavy_goblet_squat` — Strength Day 3 #1)
   * ======================================================================== */
  heavy_goblet_squat: {
    id: 'heavy_goblet_squat',
    view: 'side',
    category: 'strength',
    cycleMs: 3400,
    floorY: 176,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'SIT DEEP',
        peak: 'HOLE PAUSE',
        concentric: 'DRIVE HEELS',
        reset: 'STAND TALL',
      },
    },
    defaultMusclesLabel: 'Quads • Glutes • Core',
    defaultGearTag: '13 kg Heavy',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const frontAnkleTarget = [170, 172];
      const backAnkleTarget = [155, 172];

      const hip = [lerp(156, 130, rep), lerp(103, 144, rep)];
      const shoulder = [lerp(160, 154, rep), lerp(56, 101, rep) - breath * 0.5];
      const head = [shoulder[0] + lerp(3, 7, rep), shoulder[1] - 18];

      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 37.5, 35, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkleTarget, 37.5, 35, -1);

      const frontHandTarget = [shoulder[0] + 15.5, shoulder[1] + 14.5 + inertia * 1.1];
      const backHandTarget = [frontHandTarget[0] - 3, frontHandTarget[1] - 1];
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 26, 23, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHandTarget, 26, 23, 1);

      const quadPt = vecLerp(hip, frontLeg.mid, 0.52);
      const glutePt = [hip[0] - 7, hip[1] + 2];
      const corePt = vecLerp(hip, shoulder, 0.44);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
        breath,
        floorY: 176,
        head,
        neckBase: shoulder,
        shoulder,
        hip,
        frontArm,
        backArm,
        frontLeg,
        backLeg,
        frontHandStyle: 'fist',
        backHandStyle: 'fist',
        frontSneaker: { angle: 0, facing: 1, scale: 1.0 },
        backSneaker: { angle: 0, facing: 1, scale: 0.94 },
        shadow: {
          cx: lerp(161, 154, rep),
          rx: lerp(34, 46, rep),
          ry: 5.5,
          opacity: lerp(0.48, 0.72, rep),
        },
        guides: [
          { type: 'arrow', x1: 112, y1: 102, x2: 112, y2: 146 },
        ],
        muscles: [
          { id: 'quads', x: quadPt[0] + 2, y: quadPt[1] - 2.5, rx: 12.5, ry: 5.5, rot: deg(angleOf(hip, frontLeg.mid)), weight: 1.0 },
          { id: 'glutes', x: glutePt[0], y: glutePt[1], rx: 8.4, ry: 7.2, rot: 15, weight: 0.92 },
          { id: 'core', x: corePt[0] + 5, y: corePt[1], rx: 5.6, ry: 10, rot: lerp(4, 24, rep), weight: 0.56 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0] + 2,
            y: frontArm.end[1] + 5,
            tier: 'heavy',
            orientation: 'vertical',
            angle: 0,
          },
        ],
      };
    },
  },
};

export const PRO_RIG_POSES = {
  ...HANDSTAND_PRO_POSES,
  ...STRENGTH_CORE_PRO_POSES,
};

export function resolveProRigId(exerciseId) {
  if (!exerciseId) return null;
  if (PRO_RIG_POSES[exerciseId]) return exerciseId;
  const aliased = PRO_RIG_ALIASES[exerciseId];
  if (aliased && PRO_RIG_POSES[aliased]) return aliased;
  return null;
}

export function hasProRigAnimation(exerciseId) {
  return Boolean(resolveProRigId(exerciseId));
}
