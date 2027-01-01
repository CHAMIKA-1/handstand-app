/**
 * Complete Strength Push & Pull Pro 2D Anatomical IK Pack — 16 / 16 Exercises
 *
 * Day 1 — Push + Wrists + Abs (8 / 8):
 *   1. `db_floor_press`            (Matched 6.5kg × 2 supine press)
 *   2. `decline_pushups`           (Elevated studio bench hollow plank press)
 *   3. `db_floor_flyes`            (Elevated supine-front wide chest-hugging flyes)
 *   4. `db_overhead_press`         (Standing front overhead press, 6.5kg × 2)
 *   5. `single_arm_lateral_raise`  (Strict single-arm 5kg side-delt sweep)
 *   6. `heavy_overhead_tricep_ext` (Vertical 13kg heavy DB behind-head extension)
 *   7. `plate_wrist_curls`         (Seated bench-braced 2kg circular plate curls)
 *   8. `lying_hanging_leg_raises`  (Supine mat 90° controlled straight-leg raises)
 *
 * Day 2 — Pull + Traps + Rear Delts + Forearms & Grip (8 / 8):
 *   9. `pullups_chinups`           (Overhead studio pull-up bar, IK-pinned hands)
 *  10. `heavy_single_arm_row`      (3-point bench-supported 13kg hip-pocket row)
 *  11. `heavy_db_pullover`         (Supine mat/bench 13kg overhead lat pullover)
 *  12. `heavy_db_shrugs`           (Standing vertical trap elevation, 6.5kg × 2)
 *  13. `single_arm_rear_delt_fly`  (Bent-over bench-braced 5kg rear-delt sweep)
 *  14. `alternating_bicep_curls`   (Strict alternating 6.5kg × 2 supinated curls)
 *  15. `db_hammer_curls`           (Side-3/4 neutral thumbs-up vertical DB curls)
 *  16. `double_plate_pinch_hold`   (Standing dual-plate 2kg × 2 iron grip hold)
 */

import {
  angleOf,
  deg,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  solveTwoBoneIK,
  vecLerp,
} from '../proRigEngine';

/** Smooth human single-arm rep curve inside a 0..1 half-cycle window (for alternating curls) */
function evalHalfCycleCurl(u) {
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.34) return easeOutCubic(u / 0.34); // Concentric curl up
  if (u < 0.5) return 1; // Crisp peak supination squeeze
  if (u < 0.92) return 1 - easeInOutCubic((u - 0.5) / 0.42); // Controlled eccentric lower
  return 0;
}

export const STRENGTH_PUSH_PULL_PRO_POSES = {
  /* ==========================================================================
   * 1. DUMBBELL FLOOR PRESS (`db_floor_press` — Day 1 Push #1)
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
   * 2. DECLINE / FEET-ELEVATED PUSH-UPS (`decline_pushups` — Day 1 Push #2)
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
   * 3. DUMBBELL FLOOR CHEST FLYES (`db_floor_flyes` — Day 1 Push #3)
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
      const torsoBasePath = [
        `M 150 ${122 - chestLift}`,
        `C 156 ${120 - chestLift}, 164 ${120 - chestLift}, 170 ${122 - chestLift}`,
        'C 179 124, 187 128, 189 135',
        'C 190 142, 185 150, 179 156',
        'C 176 160, 174 163, 172 164',
        'L 148 164',
        'C 146 163, 144 160, 141 156',
        'C 135 150, 130 142, 131 135',
        `C 133 128, 141 124, 150 ${122 - chestLift}`,
        'Z',
      ].join(' ');

      const tankPath = [
        'M 145 126',
        `Q 160 ${133 - chestLift * 0.4}, 175 126`,
        'C 182 129, 186 134, 186 140',
        'C 185 147, 181 154, 175 159',
        'Q 160 161, 145 159',
        'C 139 154, 135 147, 134 140',
        'C 134 134, 138 129, 145 126',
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
   * 4. DUMBBELL OVERHEAD PRESS (`db_overhead_press` — Day 1 Push #4)
   * Front athletic stance pressing matched 6.5kg × 2 dumbbells smoothly from
   * ear-level rack to clean vertical lockout framing the ears.
   * ======================================================================== */
  db_overhead_press: {
    id: 'db_overhead_press',
    view: 'front',
    category: 'strength',
    cycleMs: 3200,
    floorY: 178,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'PRESS OVERHEAD',
        peak: 'LOCKOUT STACK',
        eccentric: 'LOWER TO EARS',
        reset: 'BRACE RIBS',
      },
    },
    defaultMusclesLabel: 'Front & Side Delts • Triceps • Core',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = ear-level rack, 1 = tall overhead lockout
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const leftAnkle = [142, 174];
      const rightAnkle = [178, 174];
      const leftHip = [148, 110];
      const rightHip = [172, 110];
      const leftShoulder = [139, 64 - breath * 0.5];
      const rightShoulder = [181, 64 - breath * 0.5];
      const head = [160, 44 - breath * 0.5];

      // Clean straight athletic standing stance (zero knock-kneed inward bend)
      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 33.2, 31.8, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 33.2, 31.8, -1);

      const leftHandTarget = [
        lerp(116, 141, rep),
        lerp(56, 20, rep) + inertia * 1.1,
      ];
      const rightHandTarget = [
        lerp(204, 179, rep),
        lerp(56, 20, rep) + inertia * 1.1,
      ];

      // bendDir drops elbows neatly under wrists at rack and aligns cleanly overhead
      const leftArm = solveTwoBoneIK(leftShoulder, leftHandTarget, 24, 23, -1);
      const rightArm = solveTwoBoneIK(rightShoulder, rightHandTarget, 24, 23, 1);

      return {
        view: 'front',
        breath,
        floorY: 178,
        head,
        neckBase: [160, 60],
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
        shadow: { cx: 160, rx: 40, ry: 5.2, opacity: 0.54 },
        guides: [
          { type: 'arrow', x1: 102, y1: 58, x2: 118, y2: 22 },
          { type: 'arrow', x1: 218, y1: 58, x2: 202, y2: 22 },
        ],
        muscles: [
          { id: 'front_delts', x: leftShoulder[0] - 2, y: leftShoulder[1] + 1, rx: 6.8, ry: 6.2, rot: 14, weight: 1.0 },
          { id: 'front_delts', x: rightShoulder[0] + 2, y: rightShoulder[1] + 1, rx: 6.8, ry: 6.2, rot: -14, weight: 1.0 },
          { id: 'triceps', x: vecLerp(leftShoulder, leftArm.mid, 0.5)[0], y: vecLerp(leftShoulder, leftArm.mid, 0.5)[1], rx: 4.5, ry: 6.5, rot: deg(angleOf(leftShoulder, leftArm.mid)) + 90, weight: 0.78 },
          { id: 'triceps', x: vecLerp(rightShoulder, rightArm.mid, 0.5)[0], y: vecLerp(rightShoulder, rightArm.mid, 0.5)[1], rx: 4.5, ry: 6.5, rot: deg(angleOf(rightShoulder, rightArm.mid)) + 90, weight: 0.78 },
          { id: 'core', x: 160, y: 92, rx: 8.5, ry: 10, rot: 0, weight: 0.48 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: leftArm.end[0],
            y: leftArm.end[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: lerp(-10, 0, rep),
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: rightArm.end[0],
            y: rightArm.end[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: lerp(10, 0, rep),
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 5. STRICT SINGLE-ARM LATERAL RAISE (`single_arm_lateral_raise` — Day 1 #5)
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

      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 34.2, 32.6, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 34.2, 32.6, -1);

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
        leftHandStyle: 'open',
        rightHandStyle: 'fist',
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
   * 6. HEAVY OVERHEAD TRICEP EXTENSION (`heavy_overhead_tricep_ext` — Day 1 #6)
   * Side-3/4 standing stance gripping single 13kg Heavy DB behind head with both
   * hands; elbows stay pinned tall beside ears via 2-Bone IK!
   * ======================================================================== */
  heavy_overhead_tricep_ext: {
    id: 'heavy_overhead_tricep_ext',
    view: 'side',
    category: 'strength',
    cycleMs: 3200,
    floorY: 176,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'DEEP STRETCH',
        peak: 'ELBOWS PINNED',
        concentric: 'EXTEND OVERHEAD',
        reset: 'TRICEP LOCKOUT',
      },
    },
    defaultMusclesLabel: 'Triceps Long Head • Core Brace',
    defaultGearTag: '13 kg Heavy',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = tall overhead lockout, 1 = deep stretch behind head
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      // Upright athletic standing stance with balanced soft knees & clean far-leg offset
      const frontAnkle = [165, 172];
      const backAnkle = [145, 172];
      const hip = [158, 106];
      const backHip = [151, 106];
      const shoulder = [160, 60 - breath * 0.4];
      const head = [165, 41 - breath * 0.4];

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 34.2, 32.8, -1);
      const backLeg = solveTwoBoneIK(backHip, backAnkle, 34.2, 32.8, -1);

      // Forearm hinges cleanly behind skull while elbows remain vertically pinned beside ears!
      const frontHandTarget = [
        lerp(159, 141, rep),
        lerp(21, 55, rep) + inertia * 1.0,
      ];
      const backHandTarget = [frontHandTarget[0] - 4, frontHandTarget[1] - 1];

      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 23.5, 22, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHandTarget, 23.5, 22, 1);

      const tricepPt = vecLerp(shoulder, frontArm.mid, 0.52);
      const foreAngleDeg = deg(angleOf(frontArm.mid, frontArm.end));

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
        backSneaker: { angle: 0, facing: 1, scale: 0.93 },
        shadow: { cx: 156, rx: 38, ry: 5.2, opacity: 0.54 },
        guides: [
          { type: 'arc', d: 'M 146 18 Q 124 30, 128 58', bidirectional: true },
        ],
        muscles: [
          { id: 'triceps', x: tricepPt[0] - 1.5, y: tricepPt[1], rx: 4.8, ry: 8.6, rot: deg(angleOf(shoulder, frontArm.mid)) + 90, weight: 1.0 },
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 5.2, ry: 4.8, rot: 0, weight: 0.45 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0],
            y: frontArm.end[1],
            tier: 'heavy',
            orientation: 'horizontal',
            angle: foreAngleDeg + 90,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 7. PLATE WRIST & REVERSE WRIST CURLS (`plate_wrist_curls` — Day 1 Push #7)
   * Seated side-view on studio bench; forearm braced firmly flat across thigh
   * while curling a shaded 2 kg circular Obsidian/Gold plate through full ROM.
   * ======================================================================== */
  plate_wrist_curls: {
    id: 'plate_wrist_curls',
    view: 'side',
    category: 'strength',
    cycleMs: 2800,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'CURL WRIST UP',
        peak: 'FOREARM SQUEEZE',
        eccentric: 'EXTEND FULL ROM',
        reset: 'STABLE FOREARM',
      },
    },
    defaultMusclesLabel: 'Wrist Armor • Forearm Flexors & Extensors',
    defaultGearTag: '2 kg Plate',
    stage: {
      bench: { x: 74, width: 70, topY: 132, floorY: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = wrist extended down (+40°), 1 = full wrist flexion curl (-46°)
      const breath = tempo.breath;

      const hip = [126, 127];
      const shoulder = [138, 78 - breath * 0.5];
      const head = [150, 59 - breath * 0.5];

      // Seated legs firmly planted on floor
      const frontAnkle = [184, 170];
      const backAnkle = [174, 170];
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 44, 41, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1]], backAnkle, 44, 41, -1);

      // Forearm braced steadily along top of thigh with wrist clearing past knee
      const wristPivot = [184, 123];
      const frontArm = solveTwoBoneIK(shoulder, wristPivot, 37, 35, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1] + 1], [176, 125], 36, 34, 1);

      // Smooth wrist flexion/extension angle carrying the 2 kg circular plate
      const wristAngleDeg = lerp(42, -46, rep);
      const wristRad = (wristAngleDeg * Math.PI) / 180;
      const plateX = wristPivot[0] + Math.cos(wristRad) * 11;
      const plateY = wristPivot[1] + Math.sin(wristRad) * 11;

      const forearmPt = vecLerp(frontArm.mid, wristPivot, 0.52);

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
        backHandStyle: 'open',
        frontHandAngle: wristAngleDeg,
        frontSneaker: { angle: 0, facing: 1, scale: 0.96 },
        backSneaker: { angle: 0, facing: 1, scale: 0.92 },
        shadow: { cx: 152, rx: 56, ry: 4.8, opacity: 0.52 },
        guides: [
          { type: 'arc', d: 'M 206 138 A 24 24 0 0 0 206 106', bidirectional: true },
        ],
        muscles: [
          { id: 'forearms', x: forearmPt[0], y: forearmPt[1], rx: 10.5, ry: 4.8, rot: deg(angleOf(frontArm.mid, wristPivot)), weight: 1.0 },
        ],
        props: [
          {
            type: 'plate',
            layer: 'front',
            x: plateX,
            y: plateY,
            orientation: 'face',
            radius: 9.2,
            angle: wristAngleDeg,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 8. LYING / HANGING LEG RAISES (`lying_hanging_leg_raises` — Day 1 Push #8)
   * Supine on obsidian mat, lower back glued flat, hands anchored beside hips,
   * lifting straight legs smoothly from hover to crisp 90° vertical!
   * ======================================================================== */
  lying_hanging_leg_raises: {
    id: 'lying_hanging_leg_raises',
    view: 'side',
    category: 'strength',
    cycleMs: 3400,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'LIFT LEGS TO 90°',
        peak: 'CRUNCH ABS',
        eccentric: 'SLOW LOWER',
        reset: 'LOW BACK FLAT',
      },
    },
    defaultMusclesLabel: 'Lower & Upper Abs • Hip Flexors',
    defaultGearTag: 'Bodyweight',
    stage: {
      mat: { x: 42, width: 236, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = low hover (-10°), 1 = vertical 90° (-88°)
      const breath = tempo.breath;

      const head = [76, 159];
      const shoulder = [104, 159];
      const hip = [158, 164 - rep * 2.5];

      // Stabilizing arms resting flat on mat beside hips
      const frontHand = [156, 169];
      const backHand = [148, 169];
      const frontArm = solveTwoBoneIK(shoulder, frontHand, 27, 26, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 2], backHand, 27, 26, 1);

      // Straight legs sweep smoothly along a 76px hip-centered arc from hover to 90°
      const legAngleDeg = lerp(-10, -88, rep);
      const legRad = (legAngleDeg * Math.PI) / 180;
      const legRadius = 75;

      const frontAnkle = [
        hip[0] + Math.cos(legRad) * legRadius,
        hip[1] + Math.sin(legRad) * legRadius,
      ];
      const backAnkle = [frontAnkle[0] - 4, frontAnkle[1] - 2];

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 39, 37, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1] - 1], backAnkle, 39, 37, -1);

      const corePt = vecLerp(shoulder, hip, 0.56);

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
        frontSneaker: { angle: legAngleDeg, facing: 1, scale: 0.92 },
        backSneaker: { angle: legAngleDeg, facing: 1, scale: 0.88 },
        shadow: { cx: lerp(152, 134, rep), rx: lerp(88, 66, rep), ry: 4.8, opacity: 0.52 },
        guides: [
          { type: 'arc', d: 'M 238 148 A 78 78 0 0 0 172 88' },
        ],
        muscles: [
          { id: 'core', x: corePt[0], y: corePt[1] - 6, rx: 14, ry: 5.5, rot: 2, weight: 1.0 },
          { id: 'quads', x: vecLerp(hip, frontLeg.mid, 0.48)[0], y: vecLerp(hip, frontLeg.mid, 0.48)[1], rx: 10, ry: 4.5, rot: legAngleDeg, weight: 0.55 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 9. PULL-UPS / CHIN-UPS (`pullups_chinups` — Day 2 Pull #1)
   * Full architectural studio pull-up bar; both hands pinned strictly to bar
   * via 2-Bone IK pulling from active dead hang to chin-over-bar squeeze!
   * ======================================================================== */
  pullups_chinups: {
    id: 'pullups_chinups',
    view: 'front',
    category: 'strength',
    cycleMs: 3400,
    floorY: 182,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'PULL CHEST TO BAR',
        peak: 'CHIN OVER BAR',
        eccentric: 'SLOW NEGATIVE',
        reset: 'ACTIVE DEAD HANG',
      },
    },
    defaultMusclesLabel: 'Lats Width • Upper Back • Biceps',
    defaultGearTag: 'Bodyweight',
    stage: {
      pullupBar: { y: 18, floorY: 182, leftX: 60, rightX: 260 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = full active dead hang, 1 = chin cleanly over bar
      const breath = tempo.breath;

      // Hands remain 100% locked directly around the overhead pull-up bar!
      const leftHand = [118, 18];
      const rightHand = [202, 18];

      // Elevated suspended trajectory: clear 28px–56px air gap beneath sneakers at all times!
      const liftY = lerp(0, 27, rep);
      const head = [160, 44 - liftY];
      const leftShoulder = [139, 61 - liftY];
      const rightShoulder = [181, 61 - liftY];
      const leftHip = [148, 100 - liftY];
      const rightHip = [172, 100 - liftY];

      // 2-Bone IK drives elbows cleanly down toward ribs during pull while keeping hands pinned!
      const leftArm = solveTwoBoneIK(leftShoulder, leftHand, 25, 24.5, -1);
      const rightArm = solveTwoBoneIK(rightShoulder, rightHand, 25, 24.5, 1);

      // Symmetrical athletic straight hollow-body hanging legs well above floor shadow
      const leftAnkle = [152, 148 - liftY];
      const rightAnkle = [168, 148 - liftY];
      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 24.8, 24.0, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 24.8, 24.0, -1);

      const lBicep = vecLerp(leftShoulder, leftArm.mid, 0.5);
      const rBicep = vecLerp(rightShoulder, rightArm.mid, 0.5);

      return {
        view: 'front',
        breath,
        floorY: 182,
        head,
        neckBase: [160, 57 - liftY],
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
        frontViewSneakers: 'hanging',
        shadow: { cx: 160, rx: lerp(32, 24, rep), ry: 4.2, opacity: lerp(0.42, 0.24, rep) },
        guides: [
          { type: 'arrow', x1: 86, y1: 84, x2: 86, y2: 42 },
          { type: 'arrow', x1: 234, y1: 84, x2: 234, y2: 42 },
        ],
        muscles: [
          { id: 'upper_back', x: leftShoulder[0] + 6, y: leftShoulder[1] + 15, rx: 5.8, ry: 11.5, rot: -8, weight: 1.0 },
          { id: 'upper_back', x: rightShoulder[0] - 6, y: rightShoulder[1] + 15, rx: 5.8, ry: 11.5, rot: 8, weight: 1.0 },
          { id: 'biceps', x: lBicep[0], y: lBicep[1], rx: 4.2, ry: 6.2, rot: deg(angleOf(leftShoulder, leftArm.mid)) + 90, weight: 0.85 },
          { id: 'biceps', x: rBicep[0], y: rBicep[1], rx: 4.2, ry: 6.2, rot: deg(angleOf(rightShoulder, rightArm.mid)) + 90, weight: 0.85 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 10. HEAVY SINGLE-ARM DUMBBELL ROW (`heavy_single_arm_row` — Day 2 Pull #2)
   * Classic 3-point bench-supported flat-back hinge; non-working palm firmly
   * pinned on studio bench, rowing 13 kg heavy DB toward hip pocket!
   * ======================================================================== */
  heavy_single_arm_row: {
    id: 'heavy_single_arm_row',
    view: 'side',
    category: 'strength',
    cycleMs: 3200,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'ROW TO HIP',
        peak: 'SQUEEZE LAT',
        eccentric: 'FULL STRETCH',
        reset: 'FLAT SPINE',
      },
    },
    defaultMusclesLabel: 'Lats • Mid-Back • Rhomboids • Biceps',
    defaultGearTag: '13 kg Heavy',
    stage: {
      bench: { x: 204, width: 66, topY: 126, floorY: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = full hang stretch, 1 = rowed back to hip pocket
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const frontAnkle = [144, 170];
      const backAnkle = [106, 170];
      const hip = [126, 114];
      const shoulder = [184, 98 - breath * 0.5];
      const head = [202, 92 - breath * 0.5];

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 36, 34, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1]], backAnkle, 37, 35, -1);

      // Supporting back arm stays 100% locked onto top of studio bench
      const supportHand = [218, 123];
      const backArm = solveTwoBoneIK([shoulder[0] + 4, shoulder[1] - 1], supportHand, 25, 24, 1);

      // Working front arm rows heavy 13 kg dumbbell cleanly back toward hip pocket
      const frontHandTarget = [
        lerp(186, 156, rep),
        lerp(148, 116, rep) + inertia * 1.2,
      ];
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 26, 25, 1);

      const latPt = vecLerp(hip, shoulder, 0.58);
      const bicepPt = vecLerp(shoulder, frontArm.mid, 0.5);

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
        backHandStyle: 'flat',
        frontSneaker: { angle: 0, facing: 1, scale: 0.96 },
        backSneaker: { angle: 0, facing: 1, scale: 0.92 },
        shadow: { cx: 146, rx: 58, ry: 5, opacity: 0.52 },
        guides: [
          { type: 'arrow', x1: 182, y1: 148, x2: 152, y2: 122 },
        ],
        muscles: [
          { id: 'upper_back', x: latPt[0] - 2, y: latPt[1] - 5, rx: 13, ry: 5.8, rot: -16, weight: 1.0 },
          { id: 'rear_delts', x: shoulder[0] - 2, y: shoulder[1] - 2, rx: 6, ry: 5.5, rot: 0, weight: 0.78 },
          { id: 'biceps', x: bicepPt[0], y: bicepPt[1], rx: 7, ry: 4, rot: deg(angleOf(shoulder, frontArm.mid)), weight: 0.7 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0],
            y: frontArm.end[1] + 2,
            tier: 'heavy',
            orientation: 'horizontal',
            angle: lerp(0, -14, rep),
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 11. HEAVY DUMBBELL PULLOVER (`heavy_db_pullover` — Day 2 Pull #3)
   * Supine on obsidian mat gripping 13 kg heavy DB with both hands; sweeps in
   * a wide overhead arc with soft elbow bend & pulls cleanly over chest!
   * ======================================================================== */
  heavy_db_pullover: {
    id: 'heavy_db_pullover',
    view: 'side',
    category: 'strength',
    cycleMs: 3600,
    floorY: 170,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'ARC OVERHEAD',
        peak: 'DEEP LAT STRETCH',
        concentric: 'PULL OVER CHEST',
        reset: 'RIBS TUCKED',
      },
    },
    defaultMusclesLabel: 'Lats • Serratus • Ribcage Mobility',
    defaultGearTag: '13 kg Heavy',
    stage: {
      mat: { x: 42, width: 236, y: 170 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = over mid-chest, 1 = deep overhead lat stretch
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const head = [86, 158];
      const shoulder = [114, 158 - breath * 0.5];
      const hip = [170, 161];

      const frontAnkle = [224, 166];
      const backAnkle = [234, 166];
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 39, 37, -1);
      const backLeg = solveTwoBoneIK([hip[0] + 4, hip[1] - 1], backAnkle, 39, 37, -1);

      // Clean circular overhead arc centered at shoulder (`radius = 48px`)
      const arcDeg = lerp(-80, -162, rep);
      const arcRad = (arcDeg * Math.PI) / 180;
      const radius = 48;

      const frontHandTarget = [
        shoulder[0] + Math.cos(arcRad) * radius,
        shoulder[1] + Math.sin(arcRad) * radius + inertia * 1.1,
      ];
      const backHandTarget = [frontHandTarget[0] - 4, frontHandTarget[1] - 2];

      // Slight fixed elbow unlock throughout the sweep
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 26, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 2], backHandTarget, 26, 24, 1);

      const latPt = [shoulder[0] + 14, shoulder[1] - 5];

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
        frontSneaker: { angle: 0, facing: 1, scale: 0.96 },
        backSneaker: { angle: 0, facing: 1, scale: 0.92 },
        shadow: { cx: 158, rx: 94, ry: 5, opacity: 0.54 },
        guides: [
          { type: 'arc', d: 'M 122 104 A 54 54 0 0 0 64 140', bidirectional: true },
        ],
        muscles: [
          { id: 'upper_back', x: latPt[0] + 4, y: latPt[1] + 2, rx: 12, ry: 5.5, rot: 8, weight: 1.0 },
          { id: 'chest', x: latPt[0] + 2, y: latPt[1] - 4, rx: 10, ry: 5, rot: 2, weight: 0.78 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0] + Math.cos(arcRad) * 4,
            y: frontArm.end[1] + Math.sin(arcRad) * 4,
            tier: 'heavy',
            orientation: 'vertical',
            angle: arcDeg + 90,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 12. HEAVY DUMBBELL SHRUGS (`heavy_db_shrugs` — Day 2 Pull #4)
   * Front athletic stance holding matched 6.5 kg × 2 dumbbells at sides with
   * straight arms, elevating shoulders straight up toward ears!
   * ======================================================================== */
  heavy_db_shrugs: {
    id: 'heavy_db_shrugs',
    view: 'front',
    category: 'strength',
    cycleMs: 2900,
    floorY: 178,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'SHRUG STRAIGHT UP',
        peak: '2s TRAP SQUEEZE',
        eccentric: 'LOWER FULLY',
        reset: 'STRETCH TRAPS',
      },
    },
    defaultMusclesLabel: 'Upper Traps • Neck Stability',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = relaxed depressed shoulders, 1 = maximal vertical shrug
      const breath = tempo.breath;
      const shrug = lerp(0, 9.5, rep);

      const leftAnkle = [142, 174];
      const rightAnkle = [178, 174];
      const leftHip = [148, 108];
      const rightHip = [172, 108];

      const leftShoulder = [139, 63 - shrug];
      const rightShoulder = [181, 63 - shrug];
      const head = [160, 40 - breath * 0.3];

      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 34.2, 32.6, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 34.2, 32.6, -1);

      // Straight hanging arms travel strictly vertically with shoulders
      const leftHandTarget = [129, 113 - shrug];
      const rightHandTarget = [191, 113 - shrug];
      const leftArm = solveTwoBoneIK(leftShoulder, leftHandTarget, 26, 25, 1);
      const rightArm = solveTwoBoneIK(rightShoulder, rightHandTarget, 26, 25, -1);

      return {
        view: 'front',
        breath,
        floorY: 178,
        head,
        neckBase: [160, 58 - shrug * 0.65],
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
        shadow: { cx: 160, rx: 40, ry: 5.2, opacity: 0.55 },
        guides: [
          { type: 'arrow', x1: 120, y1: 66, x2: 120, y2: 46 },
          { type: 'arrow', x1: 200, y1: 66, x2: 200, y2: 46 },
        ],
        muscles: [
          { id: 'upper_back', x: 147, y: 57 - shrug * 0.85, rx: 9.5, ry: 4.8, rot: -26, weight: 1.0 },
          { id: 'upper_back', x: 173, y: 57 - shrug * 0.85, rx: 9.5, ry: 4.8, rot: 26, weight: 1.0 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: leftArm.end[0] - 1,
            y: leftArm.end[1] + 2,
            tier: 'pair',
            orientation: 'horizontal',
            angle: 12,
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: rightArm.end[0] + 1,
            y: rightArm.end[1] + 2,
            tier: 'pair',
            orientation: 'horizontal',
            angle: -12,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 13. BENT-OVER SINGLE-ARM REAR DELT FLY (`single_arm_rear_delt_fly` — D2 #5)
   * Flat-back hinge braced on studio bench; sweeps light 5 kg dumbbell high
   * and wide with soft elbow bend to isolate rear deltoids.
   * ======================================================================== */
  single_arm_rear_delt_fly: {
    id: 'single_arm_rear_delt_fly',
    view: 'side',
    category: 'strength',
    cycleMs: 3200,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'SWEEP WIDE & HIGH',
        peak: 'REAR DELT HOLD',
        eccentric: 'CONTROLLED LOWER',
        reset: 'BRACE FLAT BACK',
      },
    },
    defaultMusclesLabel: 'Rear Deltoids • Posture Stabilizers',
    defaultGearTag: '5 kg',
    stage: {
      bench: { x: 204, width: 66, topY: 126, floorY: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = hanging beneath chest, 1 = swept wide to shoulder height
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      const frontAnkle = [146, 170];
      const backAnkle = [110, 170];
      const hip = [126, 114];
      const shoulder = [184, 98 - breath * 0.5];
      const head = [202, 92 - breath * 0.5];

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 36, 34, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1]], backAnkle, 37, 35, -1);

      const supportHand = [218, 123];
      const backArm = solveTwoBoneIK([shoulder[0] + 4, shoulder[1] - 1], supportHand, 25, 24, 1);

      // Wide curved sweep from beneath chest back/up to horizontal rear-delt peak
      const sweepDeg = lerp(88, 194, rep);
      const sweepRad = (sweepDeg * Math.PI) / 180;
      const radius = 47;
      const frontHandTarget = [
        shoulder[0] + Math.cos(sweepRad) * radius,
        shoulder[1] + Math.sin(sweepRad) * radius + inertia * 1.4,
      ];
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 26, 24, 1);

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
        backHandStyle: 'flat',
        frontSneaker: { angle: 0, facing: 1, scale: 0.96 },
        backSneaker: { angle: 0, facing: 1, scale: 0.92 },
        shadow: { cx: 146, rx: 58, ry: 5, opacity: 0.52 },
        guides: [
          { type: 'arc', d: 'M 178 150 A 52 52 0 0 1 134 90' },
        ],
        muscles: [
          { id: 'rear_delts', x: shoulder[0] - 2, y: shoulder[1] - 2, rx: 7.2, ry: 6.4, rot: -12, weight: 1.0 },
          { id: 'upper_back', x: vecLerp(hip, shoulder, 0.72)[0], y: vecLerp(hip, shoulder, 0.72)[1] - 5, rx: 10, ry: 4.8, rot: -16, weight: 0.78 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontArm.end[0],
            y: frontArm.end[1],
            tier: 'light',
            orientation: 'horizontal',
            angle: lerp(0, -18, rep),
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 14. ALTERNATING BICEP CURLS (`alternating_bicep_curls` — Day 2 Pull #6)
   * Front athletic stance with elbows pinned tightly beside ribs; true 2-beat
   * alternating curls (Right arm first half -> Left arm second half) with
   * active-side crimson bicep peak glow!
   * ======================================================================== */
  alternating_bicep_curls: {
    id: 'alternating_bicep_curls',
    view: 'front',
    category: 'strength',
    cycleMs: 4200,
    floorY: 178,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'CURL RIGHT • SUPINATE',
        peak: 'ALTERNATE SMOOTHLY',
        breathe: 'CURL LEFT • SQUEEZE',
      },
    },
    defaultMusclesLabel: 'Biceps Peak • Supinators',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const p = tempo.rawProgress ?? 0;
      const breath = tempo.breath;

      // True alternating curls: Right curls on [0..0.5], Left curls on [0.5..1.0]
      const rightCurl = p < 0.5 ? evalHalfCycleCurl(p / 0.5) : 0;
      const leftCurl = p >= 0.5 ? evalHalfCycleCurl((p - 0.5) / 0.5) : 0;

      const leftAnkle = [142, 174];
      const rightAnkle = [178, 174];
      const leftHip = [148, 108];
      const rightHip = [172, 108];
      const leftShoulder = [139, 60 - breath * 0.4];
      const rightShoulder = [181, 60 - breath * 0.4];
      const head = [160, 39 - breath * 0.4];

      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 34.2, 32.6, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 34.2, 32.6, -1);

      // Elbows remain tucked strictly at ribs (`x: 134 / 186, y: 86`) as forearms curl up!
      const leftElbow = [133, 86];
      const rightElbow = [187, 86];
      const leftHand = [lerp(130, 138, leftCurl), lerp(111, 64, leftCurl)];
      const rightHand = [lerp(190, 182, rightCurl), lerp(111, 64, rightCurl)];

      const leftArm = { root: leftShoulder, mid: leftElbow, end: leftHand };
      const rightArm = { root: rightShoulder, mid: rightElbow, end: rightHand };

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
        leftHandStyle: 'fist',
        rightHandStyle: 'fist',
        shadow: { cx: 160, rx: 40, ry: 5.2, opacity: 0.55 },
        guides: [
          { type: 'arc', d: 'M 196 108 Q 210 86, 194 64' },
          { type: 'arc', d: 'M 124 108 Q 110 86, 126 64' },
        ],
        muscles: [
          {
            id: 'biceps',
            x: 136,
            y: 74,
            rx: 4.8,
            ry: 7.5,
            rot: 8,
            weight: 0.18 + leftCurl * 0.92,
          },
          {
            id: 'biceps',
            x: 184,
            y: 74,
            rx: 4.8,
            ry: 7.5,
            rot: -8,
            weight: 0.18 + rightCurl * 0.92,
          },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'front',
            x: leftHand[0],
            y: leftHand[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: lerp(14, 0, leftCurl),
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: rightHand[0],
            y: rightHand[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: lerp(-14, 0, rightCurl),
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 15. DUMBBELL HAMMER CURLS (`db_hammer_curls` — Day 2 Pull #7)
   * Side-3/4 standing stance curling matched 6.5 kg × 2 dumbbells in a crisp
   * neutral thumbs-up vertical orientation (distinct from supinated curls!).
   * ======================================================================== */
  db_hammer_curls: {
    id: 'db_hammer_curls',
    view: 'side',
    category: 'strength',
    cycleMs: 3200,
    floorY: 176,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'HAMMER CURL UP',
        peak: 'THUMBS-UP SQUEEZE',
        eccentric: 'CONTROLLED LOWER',
        reset: 'PIN ELBOWS',
      },
    },
    defaultMusclesLabel: 'Brachialis • Forearms • Biceps',
    defaultGearTag: '6.5 kg × 2',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const inertia = tempo.inertia || 0;
      const breath = tempo.breath;

      // Upright athletic stance with balanced knees & clear far-leg separation
      const frontAnkle = [165, 172];
      const backAnkle = [145, 172];
      const hip = [158, 106];
      const backHip = [151, 106];
      const shoulder = [160, 60 - breath * 0.4];
      const head = [164, 41 - breath * 0.4];

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 34.2, 32.8, -1);
      const backLeg = solveTwoBoneIK(backHip, backAnkle, 34.2, 32.8, -1);

      // Upper arm pinned vertically beside ribs; forearm curls smoothly through neutral hammer arc
      const frontElbow = [158, 86];
      const backElbow = [152, 85];
      const curlDeg = lerp(82, -46, rep);
      const curlRad = (curlDeg * Math.PI) / 180;
      const foreLen = 25;

      const frontHand = [
        frontElbow[0] + Math.cos(curlRad) * foreLen,
        frontElbow[1] + Math.sin(curlRad) * foreLen + inertia * 1.1,
      ];
      const backHand = [
        backElbow[0] + Math.cos(curlRad) * foreLen,
        backElbow[1] + Math.sin(curlRad) * foreLen + inertia * 1.1,
      ];

      const frontArm = { root: shoulder, mid: frontElbow, end: frontHand };
      const backArm = { root: [shoulder[0] - 5, shoulder[1]], mid: backElbow, end: backHand };

      const forearmPt = vecLerp(frontElbow, frontHand, 0.48);
      const bicepPt = vecLerp(shoulder, frontElbow, 0.56);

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
        backSneaker: { angle: 0, facing: 1, scale: 0.93 },
        shadow: { cx: 156, rx: 38, ry: 5.2, opacity: 0.54 },
        guides: [
          { type: 'arc', d: 'M 176 110 A 30 30 0 0 0 184 66' },
        ],
        muscles: [
          { id: 'forearms', x: forearmPt[0], y: forearmPt[1], rx: 8.5, ry: 4.2, rot: curlDeg, weight: 1.0 },
          { id: 'biceps', x: bicepPt[0] + 1, y: bicepPt[1], rx: 4.8, ry: 7.5, rot: 4, weight: 0.88 },
        ],
        props: [
          {
            type: 'dumbbell',
            layer: 'back',
            x: backHand[0],
            y: backHand[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: curlDeg + 90,
          },
          {
            type: 'dumbbell',
            layer: 'front',
            x: frontHand[0],
            y: frontHand[1],
            tier: 'pair',
            orientation: 'horizontal',
            angle: curlDeg + 90,
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * 16. DOUBLE PLATE PINCH HOLD (`double_plate_pinch_hold` — Day 2 Pull #8)
   * Standing athletic stance pinching two 2 kg circular plates pressed flat
   * together in each hand; intense isometric grip & forearm tension pulse!
   * ======================================================================== */
  double_plate_pinch_hold: {
    id: 'double_plate_pinch_hold',
    view: 'front',
    category: 'strength',
    cycleMs: 3600,
    floorY: 178,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'PINCH PLATES HARD',
        peak: 'IRON GRIP HOLD',
        breathe: 'PACK SHOULDERS',
      },
    },
    defaultMusclesLabel: 'Iron Grip • Thumb & Finger Flexors',
    defaultGearTag: '2 kg × 2 / Hand',
    stage: {
      mat: null,
    },
    evaluatePose(tempo) {
      const squeeze = tempo.repProgress;
      const breath = tempo.breath;

      const leftAnkle = [142, 174];
      const rightAnkle = [178, 174];
      const leftHip = [148, 108];
      const rightHip = [172, 108];
      const leftShoulder = [139, 60 - breath * 0.5];
      const rightShoulder = [181, 60 - breath * 0.5];
      const head = [160, 39 - breath * 0.5];

      const leftLeg = solveTwoBoneIK(leftHip, leftAnkle, 34.2, 32.6, 1);
      const rightLeg = solveTwoBoneIK(rightHip, rightAnkle, 34.2, 32.6, -1);

      // Straight braced arms held cleanly just off hips with subtle isometric tension micro-tremor
      const tremor = Math.sin((tempo.rawProgress ?? 0) * Math.PI * 8) * 0.45;
      const leftHandTarget = [124 + tremor, 111 - squeeze * 1.1];
      const rightHandTarget = [196 - tremor, 111 - squeeze * 1.1];
      const leftArm = solveTwoBoneIK(leftShoulder, leftHandTarget, 26.5, 25, 1);
      const rightArm = solveTwoBoneIK(rightShoulder, rightHandTarget, 26.5, 25, -1);

      const lFore = vecLerp(leftArm.mid, leftArm.end, 0.5);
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
        leftHandStyle: 'fist',
        rightHandStyle: 'fist',
        shadow: { cx: 160, rx: 42, ry: 5.2, opacity: 0.55 },
        contactDots: [
          { x: leftArm.end[0], y: leftArm.end[1] + 2, r: 4.5 },
          { x: rightArm.end[0], y: rightArm.end[1] + 2, r: 4.5 },
        ],
        muscles: [
          { id: 'forearms', x: lFore[0], y: lFore[1], rx: 4.6, ry: 9.2, rot: 8, weight: 1.0 },
          { id: 'forearms', x: rFore[0], y: rFore[1], rx: 4.6, ry: 9.2, rot: -8, weight: 1.0 },
          { id: 'upper_back', x: 148, y: 58, rx: 7, ry: 3.5, rot: -22, weight: 0.48 },
          { id: 'upper_back', x: 172, y: 58, rx: 7, ry: 3.5, rot: 22, weight: 0.48 },
        ],
        props: [
          {
            type: 'plate',
            layer: 'front',
            x: leftArm.end[0],
            y: leftArm.end[1] + 1,
            doubleStack: true,
            radius: 9.2,
            angle: 2,
          },
          {
            type: 'plate',
            layer: 'front',
            x: rightArm.end[0],
            y: rightArm.end[1] + 1,
            doubleStack: true,
            radius: 9.2,
            angle: -2,
          },
        ],
      };
    },
  },
};
