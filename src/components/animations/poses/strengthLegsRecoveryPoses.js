/**
 * Complete Strength Day 3 Legs & Day 4 Active Recovery Pro 2D Anatomical IK Pack (12 Exercises)
 *
 * Day 3 — Legs + Glutes + Lower Back + Calves + Obliques (8 / 8):
 *   1. `heavy_goblet_squat`             (13 kg vertical heavy DB deep upright squat)
 *   2. `bulgarian_split_squat`          (Rear foot on studio bench, 6.5 kg × 2 split squat)
 *   3. `db_rdl`                         (Flat-spine hamstring hinge, 6.5 kg × 2)
 *   4. `heavy_weighted_glute_bridge`    (Supine hip bridge with 13 kg heavy DB across hips)
 *   5. `heavy_sumo_squat`               (Wide-stance toes-out squat, 13 kg heavy DB center)
 *   6. `single_leg_weighted_calf_raise` (Single-leg calf press with wall balance & 13 kg DB)
 *   7. `weighted_back_extension`        (Prone mat weighted superman / back extension, 2 kg plate)
 *   8. `heavy_suitcase_carry`           (Unilateral 13 kg carry march, dead-level shoulders)
 *
 * Day 4 — Active Recovery & Mobility (4 / 4):
 *   9. `thoracic_shoulder_opener`       (Elevated box puppy-pose thoracic & shoulder melt)
 *  10. `wrist_decompression_flow`       (Fluid kneeling wrist lean & decompression flow)
 *  11. `hip_hamstring_mobility`         (Smooth Half-Split <-> Deep Kneeling Lunge flow)
 *  12. `recovery_box_breathing`         (Seated 4-4-4-4 Box Breathing cadence & rib expansion)
 */

import {
  angleOf,
  deg,
  easeInOutSine,
  lerp,
  solveTwoBoneIK,
  vecLerp,
} from '../proRigEngine';

export const STRENGTH_LEGS_RECOVERY_PRO_POSES = {
  /* ==========================================================================
   * 1. HEAVY GOBLET SQUAT (`heavy_goblet_squat` — Day 3 Legs #1)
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
    defaultMusclesLabel: 'Quads • Glutes • Upright Core',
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
            showGripCap: false,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 2. BULGARIAN SPLIT SQUAT (`bulgarian_split_squat` — Day 3 Legs #2)
   * Rear foot laces elevated atop studio bench on left; front foot IK-pinned
   * solidly to floor, dropping back knee vertically with 6.5 kg × 2 dumbbells!
   * ======================================================================== */
  bulgarian_split_squat: {
    id: 'bulgarian_split_squat',
    view: 'side',
    category: 'strength',
    cycleMs: 3400,
    floorY: 174,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'DROP BACK KNEE',
        peak: 'DEEP SPLIT PAUSE',
        concentric: 'DRIVE FRONT HEEL',
        reset: 'TALL BALANCE',
      },
    },
    defaultMusclesLabel: 'Unilateral Quads • Glutes • Hip Stability',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      bench: { x: 42, width: 64, topY: 132, floorY: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = tall split stand, 1 = deep back-knee hover
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      // Planted floor front foot & elevated rear laces (ZERO sliding)
      const frontAnkle = [184, 170];
      const rearBenchAnkle = [96, 128];

      const hip = [lerp(152, 148, rep), lerp(102, 138, rep)];
      const shoulder = [lerp(159, 158, rep), lerp(56, 92, rep) - breath * 0.4];
      const head = [shoulder[0] + lerp(4, 6, rep), shoulder[1] - 18];

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 39, 37, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1] + 1], rearBenchAnkle, 39, 37, -1);

      // Matched 6.5 kg × 2 dumbbells hanging straight vertically beside hips
      const frontHandTarget = [shoulder[0] + 6, shoulder[1] + 49 + inertia * 1.1];
      const backHandTarget = [shoulder[0] - 9, shoulder[1] + 46 + inertia * 1.1];
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 26, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHandTarget, 26, 25, 1);

      const quadPt = vecLerp(hip, frontLeg.mid, 0.52);
      const glutePt = [hip[0] - 6, hip[1] + 2];

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
        breath,
        floorY: 174,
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
        frontSneaker: { angle: 0, facing: 1, scale: 0.98 },
        backSneaker: { angle: 28, facing: -1, scale: 0.9 },
        shadow: {
          cx: lerp(164, 160, rep),
          rx: lerp(42, 50, rep),
          ry: 5,
          opacity: lerp(0.46, 0.66, rep),
        },
        guides: [
          { type: 'arrow', x1: 214, y1: 96, x2: 214, y2: 140 },
        ],
        muscles: [
          { id: 'quads', x: quadPt[0] + 2, y: quadPt[1] - 2.5, rx: 12.5, ry: 5.5, rot: deg(angleOf(hip, frontLeg.mid)), weight: 1.0 },
          { id: 'glutes', x: glutePt[0], y: glutePt[1], rx: 8.5, ry: 7, rot: 14, weight: 0.94 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'back',
            x: backArm.end[0],
            y: backArm.end[1] + 2,
            tier: 'pair',
            orientation: 'horizontal',
            angle: 0,
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0],
            y: frontArm.end[1] + 2,
            tier: 'pair',
            orientation: 'horizontal',
            angle: 0,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 3. ROMANIAN DEADLIFT (`db_rdl` — Day 3 Legs #3)
   * Soft 15° unlocked knees, flat rigid spine pushing hips far back while
   * sliding matched 6.5 kg × 2 dumbbells closely down thighs & upper shins!
   * ======================================================================== */
  db_rdl: {
    id: 'db_rdl',
    view: 'side',
    category: 'strength',
    cycleMs: 3400,
    floorY: 176,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'PUSH HIPS BACK',
        peak: 'HAMSTRING STRETCH',
        concentric: 'SNAP HIPS FORWARD',
        reset: 'GLUTE LOCKOUT',
      },
    },
    defaultMusclesLabel: 'Hamstrings • Glutes • Lower Back',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = tall stand, 1 = deep flat-spine hamstring hinge
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const frontAnkle = [156, 172];
      const backAnkle = [144, 172];

      const hip = [lerp(148, 124, rep), lerp(104, 112, rep)];
      const shoulder = [lerp(152, 172, rep), lerp(56, 98, rep) - breath * 0.4];
      const head = [shoulder[0] + lerp(3, 18, rep), shoulder[1] - lerp(18, 5, rep)];

      // Maintains textbook ~15° soft knee unlock & vertical shin throughout hinge
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 36.5, 34.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1]], backAnkle, 36.5, 34.5, -1);

      // Straight arms slide dumbbells closely down front of thighs/shins
      const frontHandTarget = [
        lerp(158, 168, rep),
        lerp(106, 146, rep) + inertia * 1.1,
      ];
      const backHandTarget = [frontHandTarget[0] - 9, frontHandTarget[1] - 2];
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 26, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHandTarget, 26, 25, 1);

      const hamPt = vecLerp(hip, frontLeg.mid, 0.54);
      const glutePt = [hip[0] - 7, hip[1] + 2];
      const erectorPt = vecLerp(hip, shoulder, 0.46);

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
        frontSneaker: { angle: 0, facing: 1, scale: 0.98 },
        backSneaker: { angle: 0, facing: 1, scale: 0.94 },
        shadow: { cx: lerp(150, 148, rep), rx: lerp(34, 48, rep), ry: 5.2, opacity: 0.54 },
        guides: [
          { type: 'arrow', x1: 112, y1: 106, x2: 140, y2: 106 },
        ],
        muscles: [
          { id: 'hamstrings', x: hamPt[0] - 4, y: hamPt[1] + 2, rx: 12, ry: 5, rot: deg(angleOf(hip, frontLeg.mid)), weight: 1.0 },
          { id: 'glutes', x: glutePt[0], y: glutePt[1], rx: 8.6, ry: 7.2, rot: 12, weight: 0.95 },
          { id: 'upper_back', x: erectorPt[0] - 3, y: erectorPt[1] - 5, rx: 11, ry: 4.5, rot: deg(angleOf(hip, shoulder)), weight: 0.65 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'back',
            x: backArm.end[0],
            y: backArm.end[1] + 2,
            tier: 'pair',
            orientation: 'horizontal',
            angle: 0,
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0],
            y: frontArm.end[1] + 2,
            tier: 'pair',
            orientation: 'horizontal',
            angle: 0,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 4. HEAVY WEIGHTED GLUTE BRIDGE (`heavy_weighted_glute_bridge` — Day 3 #4)
   * Supine on obsidian mat with 13 kg heavy dumbbell anchored across hip crease
   * & steadied by both hands; drives into straight-line 1s glute lockout!
   * ======================================================================== */
  heavy_weighted_glute_bridge: {
    id: 'heavy_weighted_glute_bridge',
    view: 'side',
    category: 'strength',
    cycleMs: 3200,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'DRIVE HEELS DOWN',
        peak: '1s GLUTE LOCKOUT',
        eccentric: 'CONTROLLED LOWER',
        reset: 'BRACE & RESET',
      },
    },
    defaultMusclesLabel: 'Glutes • Hamstrings • Pelvic Power',
    defaultGearTag: '13 kg Heavy',
    stage: {
      mat: { x: 44, width: 232, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const head = [74, 160];
      const shoulder = [102, 160];
      const hip = [lerp(156, 152, rep), lerp(163, 130, rep)];

      const frontAnkle = [212, 167];
      const backAnkle = [222, 167];
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 39, 37, -1);
      const backLeg = solveTwoBoneIK([hip[0] + 4, hip[1] - 1], backAnkle, 39, 37, -1);

      // Hands hold heavy 13 kg dumbbell securely anchored across hips
      const dbX = hip[0] - 2;
      const dbY = hip[1] - 8 + inertia * 0.9;
      const frontHand = [dbX, dbY + 1];
      const backHand = [dbX - 5, dbY - 1];
      const frontArm = solveTwoBoneIK(shoulder, frontHand, 28, 26, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 3, shoulder[1] - 2], backHand, 28, 26, 1);

      const glutePt = [hip[0] - 2, hip[1] + 5];
      const hamPt = vecLerp(hip, frontLeg.mid, 0.5);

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
        frontHandStyle: 'fist',
        backHandStyle: 'fist',
        frontSneaker: { angle: 0, facing: 1, scale: 0.95 },
        backSneaker: { angle: 0, facing: 1, scale: 0.91 },
        shadow: { cx: 152, rx: lerp(88, 76, rep), ry: 5, opacity: lerp(0.56, 0.42, rep) },
        guides: [
          { type: 'arrow', x1: 154, y1: 146, x2: 154, y2: 108 },
        ],
        muscles: [
          { id: 'glutes', x: glutePt[0], y: glutePt[1], rx: 10, ry: 7.2, rot: -15, weight: 1.0 },
          { id: 'hamstrings', x: hamPt[0], y: hamPt[1] + 3, rx: 11.5, ry: 4.6, rot: deg(angleOf(hip, frontLeg.mid)), weight: 0.85 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: dbX,
            y: dbY,
            tier: 'heavy',
            orientation: 'horizontal',
            angle: lerp(4, -22, rep),
            showGripCap: false,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 5. HEAVY SUMO SQUAT (`heavy_sumo_squat` — Day 3 Legs #5)
   * Front athletic wide-stance view; feet planted wide toes-out, knees push
   * wide over ankles while holding vertical 13 kg Heavy DB straight centered!
   * ======================================================================== */
  heavy_sumo_squat: {
    id: 'heavy_sumo_squat',
    view: 'front',
    category: 'strength',
    cycleMs: 3400,
    floorY: 178,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'KNEES OUT & DEEP',
        peak: 'ADDUCTOR STRETCH',
        concentric: 'SQUEEZE & DRIVE',
        reset: 'STAND TALL',
      },
    },
    defaultMusclesLabel: 'Inner Thighs (Adductors) • Glutes • Quads',
    defaultGearTag: '13 kg Heavy',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = tall wide stance, 1 = deep sumo squat
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      // Wide sumo stance feet pinned firmly to floor
      const leftAnkle = [114, 174];
      const rightAnkle = [206, 174];

      const dropY = lerp(0, 36, rep);
      const leftHip = [146, 108 + dropY];
      const rightHip = [174, 108 + dropY];
      const leftShoulder = [139, 60 + dropY - breath * 0.4];
      const rightShoulder = [181, 60 + dropY - breath * 0.4];
      const head = [160, 40 + dropY - breath * 0.4];

      // bendDir pushes knees wide outward right over wide sumo toes!
      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 38, 36, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 38, 36, -1);

      // Straight arms hold heavy vertical 13 kg dumbbell right down centerline
      const dbCenterY = 114 + dropY + inertia * 1.1;
      const leftArm = solveTwoBoneIK(leftShoulder, [156, dbCenterY], 29, 27, 1);
      const rightArm = solveTwoBoneIK(rightShoulder, [164, dbCenterY], 29, 27, -1);

      const lAdductor = vecLerp(leftHip, leftLeg.mid, 0.46);
      const rAdductor = vecLerp(rightHip, rightLeg.mid, 0.46);

      return {
        view: 'front',
        breath,
        floorY: 178,
        head,
        neckBase: [160, 56 + dropY],
        leftShoulder,
        rightShoulder,
        leftHip,
        rightHip,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        leftHandStyle: 'fist',
        rightHandStyle: 'fist',
        shadow: { cx: 160, rx: lerp(54, 62, rep), ry: 5.5, opacity: lerp(0.48, 0.68, rep) },
        guides: [
          { type: 'arrow', x1: 86, y1: 96, x2: 86, y2: 140 },
        ],
        muscles: [
          { id: 'quads', x: lAdductor[0] + 4, y: lAdductor[1] + 2, rx: 10, ry: 5.2, rot: deg(angleOf(leftHip, leftLeg.mid)), weight: 1.0 },
          { id: 'quads', x: rAdductor[0] - 4, y: rAdductor[1] + 2, rx: 10, ry: 5.2, rot: deg(angleOf(rightHip, rightLeg.mid)), weight: 1.0 },
          { id: 'glutes', x: 160, y: 112 + dropY, rx: 13, ry: 6, rot: 0, weight: 0.78 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: 160,
            y: dbCenterY + 7,
            tier: 'heavy',
            orientation: 'vertical',
            angle: 0,
            showGripCap: false,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 6. HEAVY SINGLE-LEG CALF RAISE (`single_leg_weighted_calf_raise` — D3 #6)
   * Side-3/4 stance with right studio wall for light fingertip balance, rear
   * leg tucked cleanly off floor, driving high onto ball of working foot!
   * ======================================================================== */
  single_leg_weighted_calf_raise: {
    id: 'single_leg_weighted_calf_raise',
    view: 'side',
    category: 'strength',
    cycleMs: 3000,
    floorY: 176,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'PRESS HIGH ON TOES',
        peak: '1s CALF SQUEEZE',
        eccentric: 'SLOW LOWER',
        reset: 'FULL ANKLE STRETCH',
      },
    },
    defaultMusclesLabel: 'Calves (Gastrocnemius & Soleus)',
    defaultGearTag: '13 kg Heavy',
    stage: {
      wall: { side: 'right', x: 204, floorY: 176 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = flat foot stretch, 1 = high tip-toe peak squeeze
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;
      const riseY = lerp(0, 12.5, rep);

      // Working ankle lifts cleanly while ball of foot stays grounded on floor!
      const frontAnkle = [156, 172 - riseY];
      const hip = [152, 104 - riseY];
      const shoulder = [154, 56 - riseY - breath * 0.4];
      const head = [158, 37 - riseY - breath * 0.4];

      // Non-working rear leg tucked cleanly behind ankle off the floor
      const backAnkle = [130, 148 - riseY];
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 35.5, 34, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1]], backAnkle, 35.5, 34, -1);

      // Free back hand steadies balance lightly against studio wall on right (exact 26/25 arm proportions)
      const balanceHand = [201, 74 - riseY * 0.5];
      const backArm = solveTwoBoneIK([shoulder[0] + 4, shoulder[1]], balanceHand, 26, 25, 1);

      // Working front hand holds heavy 13 kg dumbbell cleanly at side
      const frontHand = [shoulder[0] - 2, shoulder[1] + 50 + inertia * 0.8];
      const frontArm = solveTwoBoneIK(shoulder, frontHand, 26, 25, 1);

      const calfPt = vecLerp(frontLeg.mid, frontAnkle, 0.36);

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
        backHandStyle: 'open',
        frontSneaker: { angle: lerp(0, 38, rep), facing: 1, scale: 0.98 },
        backSneaker: { angle: 42, facing: 1, scale: 0.9 },
        shadow: { cx: 158, rx: lerp(30, 22, rep), ry: 4.8, opacity: lerp(0.56, 0.4, rep) },
        guides: [
          { type: 'arrow', x1: 118, y1: 164, x2: 118, y2: 134 },
        ],
        contactDots: [{ x: 164, y: 175, r: 4.4 }],
        muscles: [
          { id: 'calves', x: calfPt[0] - 3.5, y: calfPt[1], rx: 4.6, ry: 9.2, rot: 2, weight: 1.0 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0],
            y: frontArm.end[1] + 2,
            tier: 'heavy',
            orientation: 'horizontal',
            angle: 0,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 7. BACK EXTENSIONS / WEIGHTED SUPERMAN (`weighted_back_extension` — D3 #7)
   * Prone face-down on obsidian mat holding 2 kg circular plate near temples;
   * lifts chest & straight thighs into controlled posterior-chain squeeze!
   * ======================================================================== */
  weighted_back_extension: {
    id: 'weighted_back_extension',
    view: 'side',
    category: 'strength',
    cycleMs: 3200,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'LIFT CHEST & LEGS',
        peak: '1s BACK SQUEEZE',
        eccentric: 'LOWER SMOOTHLY',
        reset: 'NEUTRAL NECK',
      },
    },
    defaultMusclesLabel: 'Lower Back (Erectors) • Glutes • Mid-Back',
    defaultGearTag: '2 kg Plate',
    stage: {
      mat: { x: 40, width: 240, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = relaxed prone flat on mat, 1 = lifted superman arch
      const breath = tempo.breath;

      // Pelvis stays firmly anchored to mat while chest & legs lift smoothly
      const hip = [154, 166];
      const shoulder = [lerp(208, 204, rep), lerp(163, 141, rep) - breath * 0.4];
      const head = [shoulder[0] + lerp(17, 15, rep), shoulder[1] - lerp(1, 7, rep)];

      const frontAnkle = [lerp(80, 84, rep), lerp(167, 147, rep)];
      const backAnkle = [frontAnkle[0] + 5, frontAnkle[1] - 2];

      // Hands hold circular 2 kg plate cleanly near head/forehead
      const frontHand = [head[0] + 8, head[1] + 5];
      const backHand = [frontHand[0] - 4, frontHand[1] - 2];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 22, 20, -1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 1], backHand, 22, 20, -1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 39, 37, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1] - 1], backAnkle, 39, 37, -1);

      const lowerBackPt = vecLerp(hip, shoulder, 0.42);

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
        frontHandStyle: 'fist',
        backHandStyle: 'fist',
        frontSneaker: { angle: lerp(14, 28, rep), facing: -1, scale: 0.9 },
        backSneaker: { angle: lerp(14, 28, rep), facing: -1, scale: 0.86 },
        shadow: { cx: 154, rx: lerp(88, 62, rep), ry: 4.8, opacity: 0.52 },
        guides: [
          { type: 'arc', d: 'M 232 158 Q 236 138, 222 126' },
          { type: 'arc', d: 'M 76 160 Q 74 146, 86 136' },
        ],
        muscles: [
          { id: 'upper_back', x: lowerBackPt[0] - 2, y: lowerBackPt[1] - 6, rx: 14, ry: 5.2, rot: lerp(-2, -24, rep), weight: 1.0 },
          { id: 'glutes', x: hip[0] - 6, y: hip[1] - 5, rx: 9.5, ry: 6, rot: 12, weight: 0.88 },
        ],
        props: [
          {
            type: 'plate',
            layer: 'front',
            x: frontHand[0] + 4,
            y: frontHand[1] - 1,
            orientation: 'face',
            radius: 7.8,
            angle: lerp(0, -18, rep),
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 8. HEAVY SUITCASE CARRY / MARCH (`heavy_suitcase_carry` — Day 3 Legs #8)
   * Front athletic tall marching stance gripping single 13 kg Heavy DB in right
   * hand; shoulders stay DEAD LEVEL while alternating calm controlled steps!
   * ======================================================================== */
  heavy_suitcase_carry: {
    id: 'heavy_suitcase_carry',
    view: 'front',
    category: 'strength',
    cycleMs: 3200,
    floorY: 178,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'BRACE OBLIQUES',
        peak: 'LEVEL SHOULDERS',
        breathe: 'CONTROLLED MARCH',
      },
    },
    defaultMusclesLabel: 'Obliques • Deep Core • Iron Grip',
    defaultGearTag: '13 kg Heavy',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const p = tempo.rawProgress ?? 0;
      const breath = tempo.breath;

      // Calm alternating march cadence: left foot lifts smoothly [0..0.5], right foot [0.5..1.0]
      const leftLift = p < 0.5 ? easeInOutSine(Math.sin((p / 0.5) * Math.PI)) : 0;
      const rightLift = p >= 0.5 ? easeInOutSine(Math.sin(((p - 0.5) / 0.5) * Math.PI)) : 0;

      // Shoulders remain strictly dead-level against unilateral 13 kg load!
      const leftShoulder = [139, 60 - breath * 0.4];
      const rightShoulder = [181, 60 - breath * 0.4];
      const leftHip = [148, 108];
      const rightHip = [172, 108];
      const head = [160, 39 - breath * 0.4];

      const leftAnkle = [142, 174 - leftLift * 18];
      const rightAnkle = [178, 174 - rightLift * 18];
      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 34.2, 32.6, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 34.2, 32.6, -1);

      // Free left arm counter-balances slightly off hip; right arm grips heavy 13 kg dumbbell
      const leftArm = solveTwoBoneIK(leftShoulder, [120, 105], 26.5, 25, 1);
      const rightArm = solveTwoBoneIK(rightShoulder, [193, 112], 26.5, 25, -1);

      const rFore = vecLerp(rightArm.mid, rightArm.end, 0.5);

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
        leftHandStyle: 'open',
        rightHandStyle: 'fist',
        shadow: { cx: 160, rx: 40, ry: 5.2, opacity: 0.54 },
        guides: [
          { type: 'line', x1: 112, y1: 60, x2: 208, y2: 60, label: 'LEVEL' },
        ],
        muscles: [
          // Opposite-side oblique fires intensely to prevent side-bending!
          { id: 'core', x: 147, y: 92, rx: 6.2, ry: 13.5, rot: 4, weight: 1.0 },
          { id: 'forearms', x: rFore[0], y: rFore[1], rx: 4.5, ry: 8.5, rot: -6, weight: 0.92 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: rightArm.end[0] + 1,
            y: rightArm.end[1] + 2,
            tier: 'heavy',
            orientation: 'horizontal',
            angle: -8,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 9. THORACIC & SHOULDER OPENERS (`thoracic_shoulder_opener` — Day 4 #1)
   * Kneeling elevated puppy-pose thoracic extension; hands resting atop studio
   * box while chest & upper back melt calmly with slow nasal exhales.
   * ======================================================================== */
  thoracic_shoulder_opener: {
    id: 'thoracic_shoulder_opener',
    view: 'side',
    category: 'recovery',
    cycleMs: 4200,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'EXHALE & MELT CHEST',
        peak: 'OPEN THORACIC',
        eccentric: 'INHALE SOFT LIFT',
        reset: 'CALM SHOULDERS',
      },
    },
    defaultMusclesLabel: 'Thoracic Spine • Shoulders • Lats',
    defaultGearTag: 'Mobility',
    stage: {
      bench: { x: 206, width: 68, topY: 134, floorY: 172 },
      mat: { x: 46, width: 152, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const breath = tempo.breath;

      const frontHand = [226, 131];
      const backHand = [218, 131];
      const frontKnee = [116, 167];
      const backKnee = [108, 167];
      const frontAnkle = [74, 166];
      const backAnkle = [66, 166];

      const hip = [120, 118];
      const shoulder = [lerp(178, 180, rep), lerp(130, 149, rep) - breath * 0.6];
      const head = [lerp(192, 190, rep), lerp(139, 157, rep)];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 27, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 2], backHand, 27, 25, 1);
      const frontLeg = { root: hip, mid: frontKnee, end: frontAnkle };
      const backLeg = { root: [hip[0] - 5, hip[1] - 1], mid: backKnee, end: backAnkle };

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
        frontSneaker: { angle: 16, facing: -1, scale: 0.9 },
        backSneaker: { angle: 16, facing: -1, scale: 0.86 },
        shadow: { cx: 146, rx: 66, ry: 4.8, opacity: 0.46 },
        guides: [
          { type: 'arrow', x1: 180, y1: 112, x2: 180, y2: 138 },
        ],
        muscles: [
          { id: 'upper_back', x: vecLerp(hip, shoulder, 0.58)[0], y: vecLerp(hip, shoulder, 0.58)[1] - 4, rx: 12.5, ry: 5.2, rot: lerp(14, 30, rep), weight: 1.0 },
          { id: 'front_delts', x: shoulder[0] + 1, y: shoulder[1], rx: 7, ry: 6, rot: 0, weight: 0.85 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 10. WRIST DECOMPRESSION FLOW (`wrist_decompression_flow` — Day 4 #2)
   * Fluid kneeling decompression rock: gently glides forward into open-palm
   * load and rocks backward to unload carpal joints & flush fresh blood flow.
   * ======================================================================== */
  wrist_decompression_flow: {
    id: 'wrist_decompression_flow',
    view: 'side',
    category: 'recovery',
    cycleMs: 4000,
    floorY: 172,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'GENTLE PALM GLIDE',
        peak: 'DECOMPRESS WRISTS',
        breathe: 'FLUID TENDON FLOW',
      },
    },
    defaultMusclesLabel: 'Wrist Joint • Forearm Tendons',
    defaultGearTag: 'Decompression',
    stage: {
      mat: { x: 48, width: 224, y: 172 },
    },
    evaluatePose(tempo) {
      const sway = tempo.sway || 0; // -1 (rock back unload) .. +1 (gentle forward lean)
      const breath = tempo.breath;

      const frontHand = [208, 169];
      const backHand = [198, 169];
      const frontKnee = [122, 167];
      const backKnee = [114, 167];
      const frontAnkle = [78, 166];
      const backAnkle = [70, 166];

      const shoulder = [198 + sway * 18, 124 + Math.abs(sway) * 2.5];
      const hip = [134 + sway * 14, 128 - breath * 0.6];
      const head = [shoulder[0] + 16, shoulder[1] - 4];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 27, 26, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHand, 27, 26, 1);
      const frontLeg = { root: hip, mid: frontKnee, end: frontAnkle };
      const backLeg = { root: [hip[0] - 5, hip[1] - 1], mid: backKnee, end: backAnkle };

      const forearmPt = vecLerp(frontArm.mid, frontHand, 0.56);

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
        frontHandFacing: sway < -0.25 ? -1 : 1,
        backHandFacing: sway < -0.25 ? -1 : 1,
        frontSneaker: { angle: 16, facing: -1, scale: 0.9 },
        backSneaker: { angle: 16, facing: -1, scale: 0.86 },
        shadow: { cx: 150 + sway * 10, rx: 74, ry: 4.8, opacity: 0.48 },
        guides: [
          { type: 'arc', d: 'M 176 106 Q 198 96, 220 106', bidirectional: true },
        ],
        contactDots: [{ x: frontHand[0], y: frontHand[1] + 1, r: 5 }],
        muscles: [
          { id: 'forearms', x: forearmPt[0], y: forearmPt[1], rx: 8.5, ry: 4.2, rot: deg(angleOf(frontArm.mid, frontHand)), weight: 1.0 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 11. HIP & HAMSTRING MOBILITY FLOW (`hip_hamstring_mobility` — Day 4 #3)
   * Fluid transition between Half-Split Hamstring Fold (`rep = 0`) and Deep
   * Kneeling Hip-Flexor Lunge (`rep = 1`) with grounded mat contacts!
   * ======================================================================== */
  hip_hamstring_mobility: {
    id: 'hip_hamstring_mobility',
    view: 'side',
    category: 'recovery',
    cycleMs: 4400,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'GLIDE TO DEEP LUNGE',
        peak: 'OPEN HIP FLEXOR',
        eccentric: 'SHIFT TO HALF-SPLIT',
        reset: 'HAMSTRING FOLD',
      },
    },
    defaultMusclesLabel: 'Hip Flexors • Hamstrings • Lower Back',
    defaultGearTag: 'Mobility Flow',
    stage: {
      mat: { x: 44, width: 232, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = half-split hamstring fold, 1 = deep kneeling hip-flexor lunge
      const breath = tempo.breath;

      // Grounded back knee/ankle & planted front heel (ZERO sliding — exact 44/42 reach)
      const backKnee = [110, 167];
      const backAnkle = [70, 166];
      const frontAnkle = [196, 167];

      const hip = [lerp(122, 166, rep), lerp(126, 134, rep)];
      const shoulder = [lerp(168, 174, rep), lerp(110, 86, rep) - breath * 0.5];
      const head = [shoulder[0] + lerp(16, 6, rep), shoulder[1] - lerp(7, 18, rep)];

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 44, 42, -1);
      const backLeg = { root: [hip[0] - 4, hip[1] + 2], mid: backKnee, end: backAnkle };

      // Hands shift calmly from framing front shin (half-split) to resting on front knee (lunge)
      const frontHand = [lerp(184, 198, rep), lerp(152, 126, rep)];
      const backHand = [frontHand[0] - 6, frontHand[1] - 2];
      const frontArm = solveTwoBoneIK(shoulder, frontHand, 25, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHand, 25, 24, 1);

      const frontHamPt = vecLerp(hip, frontLeg.mid, 0.52);
      const rearHipFlexorPt = vecLerp(hip, backKnee, 0.44);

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
        frontHandStyle: 'open',
        backHandStyle: 'open',
        frontSneaker: { angle: lerp(-22, 0, rep), facing: 1, scale: 0.94 },
        backSneaker: { angle: 16, facing: -1, scale: 0.88 },
        shadow: { cx: lerp(142, 158, rep), rx: 74, ry: 4.8, opacity: 0.48 },
        guides: [
          { type: 'arrow', x1: 122, y1: 102, x2: 162, y2: 102 },
        ],
        muscles: [
          { id: 'hamstrings', x: frontHamPt[0], y: frontHamPt[1] + 4, rx: 12, ry: 4.8, rot: deg(angleOf(hip, frontLeg.mid)), weight: 1.0 - rep * 0.55 },
          { id: 'quads', x: rearHipFlexorPt[0] + 2, y: rearHipFlexorPt[1] - 2, rx: 11, ry: 4.8, rot: deg(angleOf(hip, backKnee)), weight: 0.35 + rep * 0.65 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 12. 4-4-4-4 BOX BREATHING RECOVERY (`recovery_box_breathing` — Day 4 #4)
   * Calm tall seated posture on mat synchronized with a true 4-phase 4-4-4-4
   * Box Breathing cadence (Inhale -> Hold Full -> Exhale -> Hold Empty) with
   * expanding ribcage lift & serene cyan diaphragmatic aura halo!
   * ======================================================================== */
  recovery_box_breathing: {
    id: 'recovery_box_breathing',
    view: 'front',
    category: 'recovery',
    cycleMs: 8000, // 2s visual per 4s box phase (serene, readable 4-4-4-4 cadence)
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'INHALE • 4s',
        peak: 'HOLD FULL • 4s',
        eccentric: 'EXHALE • 4s',
        reset: 'HOLD EMPTY • 4s',
      },
    },
    defaultMusclesLabel: 'CNS Recovery • Diaphragm • Focus',
    defaultGearTag: '4-4-4-4 Box',
    stage: {
      mat: { x: 64, width: 192, y: 174 },
    },
    evaluatePose(tempo) {
      const expand = tempo.repProgress; // 0 = empty exhale, 1 = full calm inhale expansion

      const leftHip = [146, 144];
      const rightHip = [174, 144];
      const chestLift = expand * 2.8;
      const leftShoulder = [139 - expand * 1.4, 98 - chestLift];
      const rightShoulder = [181 + expand * 1.4, 98 - chestLift];
      const head = [160, 76 - chestLift * 0.8];

      // Seated cross-legged posture resting comfortably on mat
      const leftLeg = { root: leftHip, mid: [116, 158], end: [152, 168] };
      const rightLeg = { root: rightHip, mid: [204, 158], end: [168, 168] };

      // Relaxed arms resting palms-up atop knees
      const leftArm = solveTwoBoneIK(leftShoulder, [120, 149], 27, 25, 1);
      const rightArm = solveTwoBoneIK(rightShoulder, [200, 149], 27, 25, -1);

      return {
        view: 'front',
        breath: expand,
        floorY: 174,
        head,
        neckBase: [160, 93 - chestLift],
        leftShoulder,
        rightShoulder,
        leftHip,
        rightHip,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        leftHandStyle: 'open',
        rightHandStyle: 'open',
        frontViewSneakers: 'seated',
        shadow: { cx: 160, rx: 56, ry: 5.5, opacity: 0.48 },
        contactDots: [
          { x: 160, y: 118, r: 10 + expand * 14, opacity: 0.25 + expand * 0.55 },
          { x: 160, y: 118, r: 6 + expand * 8, opacity: 0.45 + expand * 0.45 },
        ],
        muscles: [
          { id: 'core', x: 160, y: 122, rx: 10 + expand * 2.5, ry: 8 + expand * 2, rot: 0, weight: 0.45 + expand * 0.5 },
        ],
        props: [],
      };
    },
  },
};
