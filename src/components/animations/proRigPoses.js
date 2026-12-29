/**
 * Pro 2D Anatomical Athlete IK Pose Registry — Step 1 (6 Hero Benchmark Exercises)
 *
 * ViewBox coordinate space: 0 0 320 200 (Generous headroom, zero clipping)
 * Exercises authored with full 2-Bone Analytical IK & 4-Phase Human Physics:
 *   1. `plank`                    (Handstand Day 1 #1 Signature Skill Hold)
 *   2. `freestanding_attempts`    (Freestanding Handstand Hold + micro-balance sway)
 *   3. `db_floor_press`           (Strength Day 1 #1 — Matched Pair 6.5kg × 2)
 *   4. `decline_pushups`          (Strength Day 1 #2 — Elevated Bench)
 *   5. `single_arm_lateral_raise` (Strength Day 1 #5 — Front View, Light 5kg)
 *   6. `heavy_goblet_squat`       (Strength Day 3 #1 — Heavy 13kg Vertical DB)
 */

import {
  angleOf,
  deg,
  lerp,
  solveTwoBoneIK,
  vecLerp,
} from './proRigEngine';

// Exact legacy aliases mapping cleanly to their identical V5/V6 canonical benchmark IDs
const PRO_RIG_ALIASES = {
  'db-floor-press': 'db_floor_press',
  'db-lateral-raises': 'single_arm_lateral_raise',
  'db-goblet-squats': 'heavy_goblet_squat',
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

export const PRO_RIG_POSES = {
  /* ==========================================================================
   * 1. PLANK (Handstand Day 1 Signature Skill Hold)
   * Side profile facing right; hands & toes pinned strictly to floor mat via IK.
   * Demonstrates active scapular protraction, hollow pelvis & ribcage breath.
   * ======================================================================== */
  plank: {
    id: 'plank',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 172,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'PUSH FLOOR AWAY',
        peak: 'HOLLOW BRACE',
        breathe: 'STEADY BREATH',
      },
    },
    defaultMusclesLabel: 'Core • Front Delts • Quads',
    defaultGearTag: 'Bodyweight',
    stage: {
      mat: { x: 52, width: 216, y: 172 },
    },
    evaluatePose(tempo) {
      const protract = tempo.repProgress; // Subtle active scapular push
      const breath = tempo.breath;

      // Planted floor anchors (ZERO sliding — sneaker toe tips sit flush on Y=172 mat)
      const frontHandTarget = [224, 169];
      const backHandTarget = [214, 169];
      const frontAnkleTarget = [84, 161];
      const backAnkleTarget = [75, 161];

      const shoulder = [220, 118 - protract * 3.4];
      const hip = [152, 134 - protract * 2.1 - breath * 1.1];
      const head = [239, 115 - protract * 3.4];

      // 2-Bone IK pins palms & toes rigidly to the floor mat
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 27, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHandTarget, 26.5, 25, 1);

      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 37, 35, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkleTarget, 36.5, 35, -1);

      const torsoMid = vecLerp(hip, shoulder, 0.44);
      const quadMid = vecLerp(hip, frontLeg.mid, 0.52);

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
        frontHandAngle: 0,
        backHandAngle: 0,
        frontSneaker: { angle: 74, facing: 1, scale: 0.94 },
        backSneaker: { angle: 74, facing: 1, scale: 0.9 },
        shadow: { cx: 154, rx: 88, ry: 5.5, opacity: 0.52 },
        guides: [
          {
            type: 'line',
            x1: 80,
            y1: 152,
            x2: 224,
            y2: 112,
            label: 'RIGID HOLLOW LINE',
          },
        ],
        muscles: [
          { id: 'core', x: torsoMid[0], y: torsoMid[1] + 5, rx: 18, ry: 7.5, rot: -13, weight: 1.0 },
          { id: 'front_delts', x: shoulder[0] + 1, y: shoulder[1] + 1, rx: 8.5, ry: 7.5, rot: 0, weight: 0.92 },
          { id: 'quads', x: quadMid[0], y: quadMid[1] + 2, rx: 14, ry: 5.5, rot: 154, weight: 0.65 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 2. FREESTANDING HANDSTAND HOLD (`freestanding_attempts`)
   * Vertical stacked line: Wrists -> Shoulders -> Hips -> Pointed Toes.
   * Hands stay pinned to mat via IK while realistic finger-pressure micro-sway
   * balances the body smoothly around the center plumb line.
   * ======================================================================== */
  freestanding_attempts: {
    id: 'freestanding_attempts',
    view: 'side',
    category: 'handstand',
    cycleMs: 4200,
    floorY: 174,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'GRIP FINGERTIPS',
        peak: 'STACKED LINE',
        breathe: 'PUSH TALL',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Triceps • Wrists',
    defaultGearTag: 'Freestanding',
    stage: {
      mat: { x: 86, width: 148, y: 174 },
    },
    evaluatePose(tempo) {
      const sway = tempo.sway || 0; // -1..1 organic micro-balance correction
      const pushTall = tempo.repProgress * 1.8;
      const breath = tempo.breath;

      // Planted hands pinned 100% to floor mat at center X = 160
      const frontHandTarget = [162, 171];
      const backHandTarget = [154, 171];

      // Tapered vertical balance sway (zero at hands -> subtle sway at hips -> graceful sway at toes)
      const shoulder = [160 + sway * 1.1, 129 - pushTall];
      const hip = [160 + sway * 2.5, 87 - pushTall];
      const head = [161 + sway * 0.8, 144 - pushTall * 0.7];

      // Pointed overhead legs
      const frontAnkle = [160 + sway * 4.4, 27 - pushTall];
      const backAnkle = [156 + sway * 4.1, 28 - pushTall];

      // 2-Bone IK keeps both palms firmly planted on floor
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 22.5, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHandTarget, 22.5, 21.5, 1);

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 31, 29.5, 1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1]], backAnkle, 31, 29.5, 1);

      const torsoCore = vecLerp(hip, shoulder, 0.48);
      const tricepPt = vecLerp(shoulder, frontArm.mid, 0.52);

      return {
        view: 'side',
        chestDir: -1,
        headFacing: -1,
        breath,
        floorY: 174,
        scaleLimb: 0.9,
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
        frontHandAngle: 0,
        backHandAngle: 0,
        // Pointed gymnastic toes straight upward (sole facing back, instep facing forward)
        frontSneaker: { angle: 84, facing: -1, scale: 0.82 },
        backSneaker: { angle: 84, facing: -1, scale: 0.78 },
        shadow: { cx: 160 + sway * 1.2, rx: 32, ry: 4.8, opacity: 0.62 },
        guides: [
          {
            type: 'line',
            x1: 160,
            y1: 16,
            x2: 160,
            y2: 172,
            label: 'PLUMB LINE',
          },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 9.5, ry: 8, rot: 0, weight: 1.0 },
          { id: 'core', x: torsoCore[0] + 2, y: torsoCore[1], rx: 7.5, ry: 15, rot: 0, weight: 0.95 },
          { id: 'triceps', x: tricepPt[0] - 2, y: tricepPt[1], rx: 5, ry: 9, rot: 0, weight: 0.78 },
          { id: 'forearms', x: frontHandTarget[0], y: frontHandTarget[1] - 8, rx: 6, ry: 8, rot: 0, weight: 0.7 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 3. DUMBBELL FLOOR PRESS (`db_floor_press` — Strength Day 1 #1)
   * Supine on obsidian mat, knees bent & feet planted firmly via 2-Bone Leg IK.
   * Presses matched 6.5kg × 2 Gold/Obsidian dumbbells smoothly with chest &
   * tricep crimson activation surge at press drive & lockout squeeze.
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
      const rep = tempo.repProgress; // 0 = elbows resting softly on mat, 1 = full press lockout
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      // Supine torso anchored solidly to floor mat
      const head = [77, 159];
      const shoulder = [104, 159 - breath * 0.6];
      const hip = [154, 161];

      // Planted feet pinned 100% to mat via 2-Bone Leg IK
      const frontAnkleTarget = [204, 166];
      const backAnkleTarget = [215, 166];
      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 36, 34, -1);
      const backLeg = solveTwoBoneIK([hip[0] + 4, hip[1] - 1], backAnkleTarget, 36, 34, -1);

      // Matched Dumbbell press trajectory (45° foreshortened upper arm at bottom -> full lockout at top)
      const frontHandTarget = [
        lerp(118, 114, rep),
        lerp(136, 108, rep) + inertia * 1.4,
      ];
      const backHandTarget = [
        frontHandTarget[0] - 8,
        frontHandTarget[1] - 4,
      ];

      const upperArmProj = lerp(21, 27.5, rep);
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, upperArmProj, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 3], backHandTarget, upperArmProj, 25, 1);

      const chestPt = [shoulder[0] + 15, shoulder[1] - 7];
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
        shadow: { cx: 146, rx: 94, ry: 5, opacity: 0.56 },
        guides: [
          {
            type: 'arrow',
            x1: 116,
            y1: 130,
            x2: 114,
            y2: 102,
          },
        ],
        muscles: [
          { id: 'chest', x: chestPt[0], y: chestPt[1], rx: 14, ry: 7.5, rot: 4, weight: 1.0 },
          { id: 'triceps', x: tricepPt[0], y: tricepPt[1] + 2, rx: 9, ry: 5, rot: deg(angleOf(shoulder, frontArm.mid)), weight: 0.85 },
          { id: 'front_delts', x: shoulder[0] + 2, y: shoulder[1] - 3, rx: 7.5, ry: 6.5, rot: 0, weight: 0.72 },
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
   * 4. DECLINE / FEET-ELEVATED PUSH-UPS (`decline_pushups` — Strength Day 1 #2)
   * Toes pinned firmly atop elevated studio bench; palms pinned flat to mat via IK.
   * Rigid hollow plank lowers upper chest smoothly toward floor and drives tall.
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
      const rep = tempo.repProgress; // 0 = top lockout plank, 1 = bottom chest hover
      const breath = tempo.breath;

      // Planted targets (ZERO slipping — sneaker toe tips sit flush on Y=126 bench)
      const frontBenchAnkle = [92, 116];
      const backBenchAnkle = [83, 116];
      const frontHandTarget = [234, 169];
      const backHandTarget = [223, 169];

      // Rigid body arc pivoting around planted bench toes
      const shoulder = [
        lerp(228, 234, rep),
        lerp(121, 151, rep),
      ];
      const hip = [
        lerp(158, 161, rep),
        lerp(121, 136, rep) - breath * 0.6,
      ];
      const head = [
        shoulder[0] + 19,
        shoulder[1] - lerp(3.5, 1.5, rep),
      ];

      // Foreshortened 45° elbow track toward ribs at bottom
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
        frontHandAngle: 0,
        backHandAngle: 0,
        frontSneaker: { angle: 82, facing: 1, scale: 0.92 },
        backSneaker: { angle: 82, facing: 1, scale: 0.88 },
        shadow: {
          cx: lerp(186, 194, rep),
          rx: lerp(62, 74, rep),
          ry: 5,
          opacity: lerp(0.42, 0.64, rep),
        },
        guides: [
          {
            type: 'arrow',
            x1: 256,
            y1: 122,
            x2: 256,
            y2: 154,
          },
        ],
        muscles: [
          { id: 'chest', x: chestPt[0] + 1, y: chestPt[1] + 6, rx: 13.5, ry: 7.5, rot: lerp(0, 12, rep), weight: 1.0 },
          { id: 'front_delts', x: shoulder[0] + 1, y: shoulder[1] + 1, rx: 8.5, ry: 7.5, rot: 0, weight: 0.92 },
          { id: 'triceps', x: tricepPt[0] - 1, y: tricepPt[1], rx: 8.5, ry: 4.8, rot: deg(angleOf(shoulder, frontArm.mid)), weight: 0.8 },
          { id: 'core', x: corePt[0], y: corePt[1] + 4, rx: 14, ry: 5.5, rot: lerp(0, 12, rep), weight: 0.55 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 5. STRICT SINGLE-ARM LATERAL RAISE (`single_arm_lateral_raise` — Strength Day 1 #5)
   * Front athletic standing stance; feet pinned to floor via 2-Bone Leg IK.
   * Clean circular arc raise to 90° shoulder height with 15° elbow micro-bend,
   * zero torso sway, subtle dumbbell inertia & vivid side-delt peak glow.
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
      const rep = tempo.repProgress; // 0 = arm at thigh, 1 = strict 90° shoulder height
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      // Athletic hip-width grounded stance
      const leftAnkle = [142, 174];
      const rightAnkle = [178, 174];
      const leftHip = [148, 108];
      const rightHip = [172, 108];
      const leftShoulder = [139, 60 - breath * 0.5];
      const rightShoulder = [181, 60 - breath * 0.5];
      const head = [160, 39 - breath * 0.5];

      // 2-Bone IK pins both feet firmly to floor
      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 35, 33, -1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 35, 33, 1);

      // Non-working left arm braced calmly by left thigh
      const leftHandTarget = [129, 108];
      const leftArm = solveTwoBoneIK(leftShoulder, leftHandTarget, 26.5, 25, 1);

      // Working right arm sweeps cleanly along a circular shoulder-centered arc (78° down -> 3° horizontal)
      const sweepAngleRad = (lerp(78, 3, rep) * Math.PI) / 180;
      const armArcRadius = 50.2;
      const rightHandTarget = [
        rightShoulder[0] + Math.cos(sweepAngleRad) * armArcRadius,
        rightShoulder[1] + Math.sin(sweepAngleRad) * armArcRadius + inertia * 1.6,
      ];
      // bendDir = -1 keeps subtle 15° athletic elbow bend with elbow leading slightly above wrist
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
          {
            type: 'arc',
            d: 'M 194 108 A 50 50 0 0 0 232 63',
          },
        ],
        muscles: [
          {
            id: 'side_delts',
            x: rightShoulder[0] + 4,
            y: rightShoulder[1] + 2,
            rx: 9.5,
            ry: 8.5,
            rot: -18,
            weight: 1.0,
          },
          {
            id: 'upper_back',
            x: rightShoulder[0] - 5,
            y: rightShoulder[1] - 3,
            rx: 8,
            ry: 4.5,
            rot: 18,
            weight: 0.45,
          },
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
   * 6. HEAVY GOBLET SQUAT (`heavy_goblet_squat` — Strength Day 3 #1)
   * Side-3/4 athletic profile facing right; feet glued to floor via 2-Bone Leg IK.
   * Holds vertical 13kg Heavy Gold/Obsidian dumbbell cupped at sternum; drops deep
   * below parallel with upright torso & knees tracking cleanly over midfoot/toes.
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
      const rep = tempo.repProgress; // 0 = tall stand, 1 = deep hip-crease goblet squat
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      // Planted feet pinned 100% to floor (ZERO foot sliding)
      const frontAnkleTarget = [170, 172];
      const backAnkleTarget = [155, 172];

      // Deep hip-back squat path with proud upright torso
      const hip = [
        lerp(156, 130, rep),
        lerp(103, 144, rep),
      ];
      const shoulder = [
        lerp(160, 154, rep),
        lerp(56, 101, rep) - breath * 0.5,
      ];
      const head = [
        shoulder[0] + lerp(3, 7, rep),
        shoulder[1] - 18,
      ];

      // Exact 2-Bone Leg IK: knees track cleanly forward over midfoot/toes with ZERO foot drift
      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 37.5, 35, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkleTarget, 37.5, 35, -1);

      // Both hands cup the heavy 13kg vertical dumbbell tightly at upper chest
      const frontHandTarget = [
        shoulder[0] + 15.5,
        shoulder[1] + 14.5 + inertia * 1.1,
      ];
      const backHandTarget = [
        frontHandTarget[0] - 3,
        frontHandTarget[1] - 1,
      ];
      // bendDir = 1 tucks elbows cleanly down inside knees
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
        frontHandAngle: 0,
        backHandAngle: 0,
        frontSneaker: { angle: 0, facing: 1, scale: 1.0 },
        backSneaker: { angle: 0, facing: 1, scale: 0.94 },
        shadow: {
          cx: lerp(161, 154, rep),
          rx: lerp(34, 46, rep),
          ry: 5.5,
          opacity: lerp(0.48, 0.72, rep),
        },
        guides: [
          {
            type: 'arrow',
            x1: 112,
            y1: 102,
            x2: 112,
            y2: 146,
          },
        ],
        muscles: [
          {
            id: 'quads',
            x: quadPt[0] + 2,
            y: quadPt[1] - 3,
            rx: 15,
            ry: 7,
            rot: deg(angleOf(hip, frontLeg.mid)),
            weight: 1.0,
          },
          {
            id: 'glutes',
            x: glutePt[0],
            y: glutePt[1],
            rx: 10.5,
            ry: 9,
            rot: 15,
            weight: 0.95,
          },
          {
            id: 'core',
            x: corePt[0] + 5,
            y: corePt[1],
            rx: 7,
            ry: 12,
            rot: lerp(4, 24, rep),
            weight: 0.62,
          },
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
