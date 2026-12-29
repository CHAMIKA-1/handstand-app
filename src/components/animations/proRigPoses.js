/**
 * Unified Pro 2D Illustrated Anatomical Athlete IK Pose Registry — 51 / 51 (100% Complete)
 *
 * - Handstand Curriculum Pack:     23 / 23 (`poses/handstandPoses.js`)
 * - Strength Push & Pull Pack:     16 / 16 (`poses/strengthPushPullPoses.js`)
 * - Strength Legs & Recovery Pack: 12 / 12 (`poses/strengthLegsRecoveryPoses.js`)
 * - Express Flat-Floor Push-ups + Full Legacy Alias Table (ZERO active legacy fallbacks)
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
import { STRENGTH_LEGS_RECOVERY_PRO_POSES } from './poses/strengthLegsRecoveryPoses';

/**
 * Dedicated flat-floor Push-ups rig used by 10-Min Express Mode (`exerciseId: 'push-ups'`)
 * so zero active screens ever hit the legacy renderer.
 */
const EXPRESS_EXTRA_PRO_POSES = {
  'push-ups': {
    id: 'push-ups',
    view: 'side',
    category: 'strength',
    cycleMs: 3000,
    floorY: 172,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'LOWER CHEST',
        peak: 'HOVER PAUSE',
        concentric: 'PRESS TALL',
        reset: 'HOLLOW PLANK',
      },
    },
    defaultMusclesLabel: 'Chest • Front Delts • Triceps • Core',
    defaultGearTag: 'Bodyweight',
    stage: {
      mat: { x: 48, width: 224, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const breath = tempo.breath;

      const frontAnkle = [94, 162];
      const backAnkle = [86, 162];
      const frontHand = [228, 169];
      const backHand = [218, 169];

      const shoulder = [lerp(224, 229, rep), lerp(121, 152, rep)];
      const hip = [lerp(168, 170, rep), lerp(138, 156, rep) - breath * 0.5];
      const head = [shoulder[0] + 18, shoulder[1] - lerp(5, 2, rep)];

      const upperArmProj = lerp(25.5, 22, rep);
      const frontArm = solveTwoBoneIK(shoulder, frontHand, upperArmProj, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHand, upperArmProj, 24, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 40.5, 38.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkle, 40, 38.5, -1);

      const chestPt = vecLerp(shoulder, hip, 0.24);
      const tricepPt = vecLerp(shoulder, frontArm.mid, 0.5);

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
        frontSneaker: { angle: 74, facing: 1, scale: 0.94 },
        backSneaker: { angle: 74, facing: 1, scale: 0.9 },
        shadow: { cx: 162, rx: lerp(80, 90, rep), ry: 5, opacity: lerp(0.46, 0.65, rep) },
        guides: [
          { type: 'arrow', x1: 252, y1: 122, x2: 252, y2: 154 },
        ],
        muscles: [
          { id: 'chest', x: chestPt[0] + 1, y: chestPt[1] + 5.5, rx: 11, ry: 5.5, rot: lerp(-16, -4, rep), weight: 1.0 },
          { id: 'front_delts', x: shoulder[0] + 1, y: shoulder[1] + 0.5, rx: 6.5, ry: 5.8, rot: 0, weight: 0.88 },
          { id: 'triceps', x: tricepPt[0] - 1, y: tricepPt[1], rx: 7, ry: 4, rot: deg(angleOf(shoulder, frontArm.mid)), weight: 0.78 },
        ],
        props: [],
      };
    },
  },
};

// Complete legacy alias table mapping every historical V1–V4 ID cleanly to its canonical Pro IK ID
const PRO_RIG_ALIASES = {
  'db-floor-press': 'db_floor_press',
  'db-shoulder-press': 'db_overhead_press',
  'db-lateral-raises': 'single_arm_lateral_raise',
  'chair-dips': 'heavy_overhead_tricep_ext',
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
  'bulgarian-split-squats': 'bulgarian_split_squat',
  'db-rdl': 'db_rdl',
  'single-leg-calf-raises': 'single_leg_weighted_calf_raise',
  'rest-stretching': 'hip_hamstring_mobility',
  'light-stretching': 'hip_hamstring_mobility',
};

export const PRO_RIG_POSES = {
  ...HANDSTAND_PRO_POSES,
  ...STRENGTH_PUSH_PULL_PRO_POSES,
  ...STRENGTH_LEGS_RECOVERY_PRO_POSES,
  ...EXPRESS_EXTRA_PRO_POSES,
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
