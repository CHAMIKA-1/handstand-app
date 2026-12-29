/**
 * Unified Pro 2D Illustrated Anatomical Athlete IK Pose Registry
 *
 * - Complete Handstand Pack: 23 / 23 Exercises (`poses/handstandPoses.js`)
 * - Complete Strength Push & Pull Pack: 16 / 16 Exercises (`poses/strengthPushPullPoses.js`)
 * - Strength Day 3 Preview Benchmark: `heavy_goblet_squat` (remaining Day 3 Legs & Day 4 Recovery stay on legacy until Step 4)
 */

import {
  angleOf,
  deg,
  lerp,
  solveTwoBoneIK,
  vecLerp,
} from './proRigEngine';
import { HANDSTAND_PRO_POSES } from './poses/handstandPoses';
import { STRENGTH_PUSH_PULL_PRO_POSES } from './poses/strengthPushPullPoses';

// Exact legacy aliases mapping cleanly to their canonical V5/V6 Pro IK IDs
const PRO_RIG_ALIASES = {
  'db-floor-press': 'db_floor_press',
  'db-shoulder-press': 'db_overhead_press',
  'db-lateral-raises': 'single_arm_lateral_raise',
  'overhead-db-tricep-ext': 'heavy_overhead_tricep_ext',
  'leg-raises': 'lying_hanging_leg_raises',
  'pull-ups': 'pullups_chinups',
  'chin-ups': 'pullups_chinups',
  'one-arm-db-row': 'heavy_single_arm_row',
  'db-rows': 'heavy_single_arm_row',
  'db-rear-delt-fly': 'single_arm_rear_delt_fly',
  'db-bicep-curls': 'alternating_bicep_curls',
  'db-hammer-curls': 'db_hammer_curls',
  'db-goblet-squats': 'heavy_goblet_squat',
};

const STRENGTH_LEGS_BENCHMARK_POSES = {
  /* ==========================================================================
   * HEAVY GOBLET SQUAT (`heavy_goblet_squat` — Strength Day 3 #1 Benchmark)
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
  ...STRENGTH_PUSH_PULL_PRO_POSES,
  ...STRENGTH_LEGS_BENCHMARK_POSES,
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
