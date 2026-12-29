/**
 * Complete Handstand Pro 2D Anatomical IK Animation Pack — 23 / 23 Exercises (100% Coverage)
 *
 * ViewBox coordinate space: 0 0 320 200
 * Every single exercise from `src/data/exercises.json` has dedicated, biomechanically
 * accurate 2-Bone Analytical IK choreography, zero sliding floor/wall contacts, authentic
 * Chest-to-Wall vs Back-to-Wall orientation, and sculpted crimson muscle activation zones.
 */

import {
  angleOf,
  deg,
  lerp,
  solveTwoBoneIK,
  vecLerp,
} from '../proRigEngine';

/** Rotates point `p` around `pivot` by `rad` radians */
function rotatePoint(p, pivot, rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const dx = p[0] - pivot[0];
  const dy = p[1] - pivot[1];
  return [pivot[0] + dx * c - dy * s, pivot[1] + dx * s + dy * c];
}

export const HANDSTAND_PRO_POSES = {
  /* ==========================================================================
   * 1. WRIST PREPARATION (`wrist_prep`)
   * Tabletop quadruped on mat; palms pinned flat while shoulders rock gently
   * forward past wrists to warm up wrist flexors & carpal mobility.
   * ======================================================================== */
  wrist_prep: {
    id: 'wrist_prep',
    view: 'side',
    category: 'handstand',
    cycleMs: 3000,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'LEAN FORWARD',
        peak: 'PALM PULSE',
        eccentric: 'EASE BACK',
        reset: 'NEUTRAL WRISTS',
      },
    },
    defaultMusclesLabel: 'Wrist Flexors • Forearms',
    defaultGearTag: 'Warm-Up',
    stage: {
      mat: { x: 48, width: 224, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = neutral over wrists, 1 = lean forward past fingers
      const breath = tempo.breath;

      const frontHand = [212, 169];
      const backHand = [202, 169];
      const frontKnee = [124, 167];
      const backKnee = [115, 167];
      const frontAnkle = [80, 166];
      const backAnkle = [72, 166];

      const shoulder = [lerp(196, 224, rep), lerp(122, 125, rep)];
      const hip = [lerp(132, 152, rep), lerp(126, 126, rep) - breath * 0.6];
      const head = [shoulder[0] + 17, shoulder[1] - 4];

      // Straight locked arms pivoting smoothly over pinned palms
      const frontArm = solveTwoBoneIK(shoulder, frontHand, 26, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHand, 26, 25, 1);

      // Kneeling legs anchored solidly on mat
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
        frontSneaker: { angle: 16, facing: -1, scale: 0.9 },
        backSneaker: { angle: 16, facing: -1, scale: 0.86 },
        shadow: { cx: lerp(152, 166, rep), rx: 76, ry: 5, opacity: 0.5 },
        guides: [
          { type: 'arrow', x1: 194, y1: 102, x2: 228, y2: 102 },
        ],
        contactDots: [{ x: frontHand[0] + 2, y: frontHand[1] + 1, r: 5 }],
        muscles: [
          { id: 'forearms', x: forearmPt[0], y: forearmPt[1], rx: 7.5, ry: 4, rot: deg(angleOf(frontArm.mid, frontHand)), weight: 1.0 },
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] + 1, rx: 5.5, ry: 5, rot: 0, weight: 0.55 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 2. PLANK (`plank`)
   * Rigid straight hollow-body plank; hands & toes pinned strictly to mat.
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
      const protract = tempo.repProgress;
      const breath = tempo.breath;

      const frontHandTarget = [228, 169];
      const backHandTarget = [218, 169];
      const frontAnkleTarget = [94, 162];
      const backAnkleTarget = [86, 162];

      const shoulder = [224, 121 - protract * 2.4];
      const hip = [168, 138 - protract * 1.5 - breath * 0.8];
      const head = [242, 115 - protract * 2.4];

      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 25.5, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHandTarget, 25.5, 24, 1);

      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 40.5, 38.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkleTarget, 40, 38.5, -1);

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
        frontSneaker: { angle: 74, facing: 1, scale: 0.94 },
        backSneaker: { angle: 74, facing: 1, scale: 0.9 },
        shadow: { cx: 162, rx: 82, ry: 5.2, opacity: 0.5 },
        guides: [
          { type: 'line', x1: 92, y1: 152, x2: 228, y2: 112, label: 'RIGID HOLLOW LINE' },
        ],
        muscles: [
          { id: 'core', x: torsoMid[0] + 1, y: torsoMid[1] + 5.5, rx: 14, ry: 5.2, rot: -17, weight: 1.0 },
          { id: 'front_delts', x: shoulder[0] + 0.5, y: shoulder[1] + 0.5, rx: 6.5, ry: 6, rot: 0, weight: 0.88 },
          { id: 'quads', x: quadMid[0], y: quadMid[1] + 2, rx: 12, ry: 4.5, rot: 162, weight: 0.6 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 3. HOLLOW BODY HOLD (`hollow_hold`)
   * Supine banana tension: lumbar glued flat to mat, shoulder blades & straight
   * pointed legs hovering cleanly with arms framing ears.
   * ======================================================================== */
  hollow_hold: {
    id: 'hollow_hold',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 172,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'PRESS LOW BACK FLAT',
        peak: 'TIGHT HOLLOW LINE',
        breathe: 'RIBS KNITTED DOWN',
      },
    },
    defaultMusclesLabel: 'Deep Core • Hip Flexors • Quads',
    defaultGearTag: 'Core Line',
    stage: {
      mat: { x: 42, width: 236, y: 172 },
    },
    evaluatePose(tempo) {
      const brace = tempo.repProgress;
      const breath = tempo.breath;

      const hip = [156, 165];
      const shoulder = [108, 152 - brace * 2.2];
      const head = [92, 141 - brace * 2.2];

      const frontHandTarget = [66, 134 - brace * 2.6];
      const backHandTarget = [72, 131 - brace * 2.6];
      const frontAnkleTarget = [232, 146 - brace * 2.2];
      const backAnkleTarget = [226, 144 - brace * 2.2];

      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 25, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] + 4, shoulder[1] - 3], backHandTarget, 25, 24, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 40, 38, -1);
      const backLeg = solveTwoBoneIK([hip[0] + 3, hip[1] - 2], backAnkleTarget, 40, 38, -1);

      const corePt = vecLerp(hip, shoulder, 0.42);
      const quadPt = vecLerp(hip, frontLeg.mid, 0.52);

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
        frontHandAngle: -160,
        backHandAngle: -160,
        frontSneaker: { angle: -18, facing: 1, scale: 0.9 },
        backSneaker: { angle: -18, facing: 1, scale: 0.86 },
        shadow: { cx: 152, rx: 64, ry: 4.5, opacity: 0.52 },
        contactDots: [{ x: 146, y: 170, r: 4.5 }],
        muscles: [
          { id: 'core', x: corePt[0] + 4, y: corePt[1] - 5, rx: 14, ry: 5.5, rot: 14, weight: 1.0 },
          { id: 'quads', x: quadPt[0], y: quadPt[1] - 3, rx: 12, ry: 4.8, rot: -14, weight: 0.68 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 4. GLUTE BRIDGE (`glute_bridge`)
   * Supine on mat; upper shoulders & heels anchored while hips drive smoothly
   * into a straight posterior-tilt knee-hip-shoulder line.
   * ======================================================================== */
  glute_bridge: {
    id: 'glute_bridge',
    view: 'side',
    category: 'handstand',
    cycleMs: 3200,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'DRIVE HIPS UP',
        peak: 'SQUEEZE GLUTES',
        eccentric: 'LOWER SLOWLY',
        reset: 'RESET PELVIS',
      },
    },
    defaultMusclesLabel: 'Glutes • Hamstrings • Core',
    defaultGearTag: 'Bodyweight',
    stage: {
      mat: { x: 44, width: 232, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = hips on mat, 1 = full straight bridge
      const breath = tempo.breath;

      const head = [74, 161];
      const shoulder = [102, 161];
      const hip = [lerp(156, 152, rep), lerp(163, 131, rep)];

      const frontAnkle = [212, 167];
      const backAnkle = [222, 167];
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 39, 37, -1);
      const backLeg = solveTwoBoneIK([hip[0] + 4, hip[1] - 1], backAnkle, 39, 37, -1);

      // Arms resting flat on mat beside torso
      const frontHand = [152, 169];
      const backHand = [146, 169];
      const frontArm = solveTwoBoneIK(shoulder, frontHand, 26, 25, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 2], backHand, 26, 25, 1);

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
        frontHandStyle: 'flat',
        backHandStyle: 'flat',
        frontSneaker: { angle: 0, facing: 1, scale: 0.94 },
        backSneaker: { angle: 0, facing: 1, scale: 0.9 },
        shadow: { cx: 152, rx: lerp(88, 76, rep), ry: 5, opacity: lerp(0.56, 0.42, rep) },
        guides: [
          { type: 'arrow', x1: 154, y1: 155, x2: 154, y2: 120 },
        ],
        muscles: [
          { id: 'glutes', x: glutePt[0], y: glutePt[1], rx: 9.5, ry: 6.8, rot: -15, weight: 1.0 },
          { id: 'hamstrings', x: hamPt[0], y: hamPt[1] + 3, rx: 11, ry: 4.5, rot: deg(angleOf(hip, frontLeg.mid)), weight: 0.82 },
          { id: 'core', x: vecLerp(shoulder, hip, 0.55)[0], y: vecLerp(shoulder, hip, 0.55)[1] - 5, rx: 10, ry: 4.2, rot: lerp(2, -26, rep), weight: 0.55 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 5. SCAPULAR PUSH-UPS (`scapular_pushups`)
   * High plank with elbows locked straight; isolates pure vertical scapular
   * retraction (chest sink) & protraction (push tall spreading shoulder blades).
   * ======================================================================== */
  scapular_pushups: {
    id: 'scapular_pushups',
    view: 'side',
    category: 'handstand',
    cycleMs: 2800,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'PROTRACT TALL',
        peak: 'SPREAD BLADES',
        eccentric: 'RETRACT SMOOTHLY',
        reset: 'LOCKED ELBOWS',
      },
    },
    defaultMusclesLabel: 'Serratus • Upper Back • Front Delts',
    defaultGearTag: 'Scapula Control',
    stage: {
      mat: { x: 52, width: 216, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = retracted chest sink, 1 = maximal rounded protraction
      const breath = tempo.breath;

      const frontHand = [228, 169];
      const backHand = [218, 169];
      const frontAnkle = [94, 162];
      const backAnkle = [86, 162];

      // Strictly locked elbows; vertical scapular glide of shoulder girdle
      const shoulder = [224, lerp(128, 117, rep)];
      const hip = [168, lerp(141, 136, rep) - breath * 0.5];
      const head = [242, shoulder[1] - 5];

      const armHalf = lerp(21.5, 26.5, rep); // Visual projection of scapular depression/elevation
      const frontArm = solveTwoBoneIK(shoulder, frontHand, armHalf, 24.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHand, armHalf, 24.5, 1);

      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 40.5, 38.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkle, 40, 38.5, -1);

      const upperBackPt = vecLerp(shoulder, hip, 0.24);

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
        shadow: { cx: 162, rx: 82, ry: 5.2, opacity: 0.5 },
        guides: [
          { type: 'arrow', x1: 214, y1: 100, x2: 214, y2: 120 },
        ],
        muscles: [
          { id: 'upper_back', x: upperBackPt[0] + 2, y: upperBackPt[1] - 5, rx: 10.5, ry: 5, rot: -16, weight: 1.0 },
          { id: 'front_delts', x: shoulder[0] + 1, y: shoulder[1] + 1, rx: 6.5, ry: 5.8, rot: 0, weight: 0.85 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 6. WALL PLANK (`wall_plank`)
   * Vertical studio wall on LEFT (`x = 64`). Feet planted firmly on wall at hip
   * height; palms pinned flat on mat pushing tall into a horizontal hollow line.
   * ======================================================================== */
  wall_plank: {
    id: 'wall_plank',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 172,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'PUSH FLOOR TALL',
        peak: 'HORIZONTAL HOLLOW',
        breathe: 'FIRM WALL FEET',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Serratus',
    defaultGearTag: 'Wall Drill',
    stage: {
      wall: { side: 'left', x: 64, floorY: 172 },
      mat: { x: 64, width: 204, y: 172 },
    },
    evaluatePose(tempo) {
      const push = tempo.repProgress * 2.2;
      const breath = tempo.breath;

      const frontHand = [216, 169];
      const backHand = [206, 169];
      const frontWallAnkle = [72, 118];
      const backWallAnkle = [72, 112];

      const shoulder = [212, 120 - push];
      const hip = [152, 120 - push * 0.7 - breath * 0.8];
      const head = [230, 120 - push];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 25.5, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHand, 25.5, 24, 1);
      const frontLeg = solveTwoBoneIK(hip, frontWallAnkle, 41, 39.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1] - 2], backWallAnkle, 41, 39.5, -1);

      const corePt = vecLerp(hip, shoulder, 0.48);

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
        frontSneaker: { angle: 86, facing: 1, scale: 0.92 },
        backSneaker: { angle: 86, facing: 1, scale: 0.88 },
        shadow: { cx: 162, rx: 72, ry: 4.8, opacity: 0.44 },
        guides: [
          { type: 'line', x1: 72, y1: 112, x2: 218, y2: 112, label: 'LEVEL WALL PLANK' },
        ],
        contactDots: [{ x: 66, y: 118, r: 4.5 }],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] + 1, rx: 7, ry: 6.2, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0], y: corePt[1] + 5, rx: 14, ry: 5, rot: 0, weight: 0.95 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 7. PIKE HOLD (`pike_hold`)
   * High inverted V-pike on mat; hips stacked cleanly above shoulders,
   * arms locked tall gazing softly between thumbs.
   * ======================================================================== */
  pike_hold: {
    id: 'pike_hold',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 172,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'STACK HIPS HIGH',
        peak: 'OPEN SHOULDERS',
        breathe: 'PUSH FLOOR AWAY',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Hamstrings',
    defaultGearTag: 'Inversion Prep',
    stage: {
      mat: { x: 60, width: 204, y: 172 },
    },
    evaluatePose(tempo) {
      const push = tempo.repProgress * 2.2;
      const breath = tempo.breath;

      const frontHand = [212, 169];
      const backHand = [202, 169];
      const frontAnkle = [132, 162];
      const backAnkle = [122, 162];

      const shoulder = [207, 126 - push];
      const hip = [171, 93 - push * 1.1 - breath * 0.6];
      const head = [217, 139 - push];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 23.5, 22, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHand, 23.5, 22, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 40.5, 38.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkle, 40.5, 38.5, -1);

      const corePt = vecLerp(hip, shoulder, 0.5);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
        breath,
        floorY: 172,
        scaleLimb: 0.94,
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
        frontSneaker: { angle: 44, facing: 1, scale: 0.9 },
        backSneaker: { angle: 44, facing: 1, scale: 0.86 },
        shadow: { cx: 170, rx: 56, ry: 5, opacity: 0.48 },
        guides: [
          { type: 'line', x1: 210, y1: 72, x2: 210, y2: 170, label: 'STACK LINE' },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1], rx: 7, ry: 6.2, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0] - 2, y: corePt[1] + 5, rx: 10, ry: 4.5, rot: 40, weight: 0.85 },
          { id: 'triceps', x: vecLerp(shoulder, frontArm.mid, 0.5)[0], y: vecLerp(shoulder, frontArm.mid, 0.5)[1], rx: 4.8, ry: 7.5, rot: 0, weight: 0.72 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 8. PIKE PUSH-UPS (`pike_pushups`)
   * Overhead vertical pressing in tall pike; crown of head shifts forward ahead
   * of hands into tripod triangle while elbows track cleanly back, then drives tall.
   * ======================================================================== */
  pike_pushups: {
    id: 'pike_pushups',
    view: 'side',
    category: 'handstand',
    cycleMs: 3200,
    floorY: 172,
    tempoProfile: {
      mode: 'eccentric-first',
      labels: {
        eccentric: 'LOWER TO TRIPOD',
        peak: 'HEAD GRAZE PAUSE',
        concentric: 'PRESS OVERHEAD',
        reset: 'PUSH HEAD THROUGH',
      },
    },
    defaultMusclesLabel: 'Front Delts • Triceps • Upper Chest',
    defaultGearTag: 'Overhead Strength',
    stage: {
      mat: { x: 60, width: 212, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = tall pike lockout, 1 = tripod head hover ahead of hands
      const breath = tempo.breath;

      const frontHand = [212, 169];
      const backHand = [202, 169];
      const frontAnkle = [128, 162];
      const backAnkle = [118, 162];

      const shoulder = [lerp(207, 222, rep), lerp(125, 147, rep)];
      const hip = [lerp(170, 180, rep), lerp(93, 102, rep) - breath * 0.5];
      const head = [lerp(217, 236, rep), lerp(138, 159, rep)];

      // Elbows bend cleanly back toward hips (`bendDir = 1`)
      const frontArm = solveTwoBoneIK(shoulder, frontHand, 23.5, 22, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 6, shoulder[1] - 1], backHand, 23.5, 22, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 41, 39, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 5, hip[1] - 1], backAnkle, 41, 39, -1);

      const tricepPt = vecLerp(shoulder, frontArm.mid, 0.5);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
        breath,
        floorY: 172,
        scaleLimb: 0.94,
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
        frontSneaker: { angle: 46, facing: 1, scale: 0.9 },
        backSneaker: { angle: 46, facing: 1, scale: 0.86 },
        shadow: { cx: lerp(172, 182, rep), rx: lerp(56, 66, rep), ry: 5, opacity: lerp(0.46, 0.62, rep) },
        guides: [
          { type: 'arrow', x1: 244, y1: 126, x2: 252, y2: 158 },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0] + 1, y: shoulder[1], rx: 7.2, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'triceps', x: tricepPt[0], y: tricepPt[1], rx: 7.5, ry: 4.2, rot: deg(angleOf(shoulder, frontArm.mid)), weight: 0.88 },
          { id: 'chest', x: vecLerp(shoulder, hip, 0.25)[0] - 2, y: vecLerp(shoulder, hip, 0.25)[1] + 5, rx: 8.5, ry: 4.8, rot: 42, weight: 0.65 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 9. HOLLOW ROCKS (`hollow_rocks`)
   * Rigid hollow banana smoothly rocking forward & back around lumbar pivot.
   * ======================================================================== */
  hollow_rocks: {
    id: 'hollow_rocks',
    view: 'side',
    category: 'handstand',
    cycleMs: 2400,
    floorY: 172,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'ROCK BACK SMOOTHLY',
        peak: 'RIGID BANANA SHAPE',
        breathe: 'ROCK FORWARD',
      },
    },
    defaultMusclesLabel: 'Abs • Obliques • Hip Flexors',
    defaultGearTag: 'Dynamic Core',
    stage: {
      mat: { x: 40, width: 240, y: 172 },
    },
    evaluatePose(tempo) {
      const rockRad = (tempo.sway || 0) * 0.17; // ±10° smooth lumbar rock
      const breath = tempo.breath;
      const pivot = [156, 166];

      const hip = rotatePoint([156, 163], pivot, rockRad);
      const shoulder = rotatePoint([108, 149], pivot, rockRad);
      const head = rotatePoint([92, 138], pivot, rockRad);
      const frontHand = rotatePoint([66, 131], pivot, rockRad);
      const backHand = rotatePoint([72, 128], pivot, rockRad);
      const frontAnkle = rotatePoint([232, 144], pivot, rockRad);
      const backAnkle = rotatePoint([226, 142], pivot, rockRad);

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 25, 24, 1);
      const backArm = solveTwoBoneIK([shoulder[0] + 4, shoulder[1] - 3], backHand, 25, 24, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 40, 38, -1);
      const backLeg = solveTwoBoneIK([hip[0] + 3, hip[1] - 2], backAnkle, 40, 38, -1);

      const corePt = vecLerp(hip, shoulder, 0.44);
      const rotDeg = deg(rockRad);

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
        frontHandAngle: -160 + rotDeg,
        backHandAngle: -160 + rotDeg,
        frontSneaker: { angle: -18 + rotDeg, facing: 1, scale: 0.9 },
        backSneaker: { angle: -18 + rotDeg, facing: 1, scale: 0.86 },
        shadow: { cx: 156 + rockRad * 28, rx: 60, ry: 4.5, opacity: 0.52 },
        guides: [
          { type: 'arc', d: 'M 98 118 Q 156 106, 214 118', bidirectional: true },
        ],
        muscles: [
          { id: 'core', x: corePt[0] + 4, y: corePt[1] - 5, rx: 14, ry: 5.5, rot: 14 + rotDeg, weight: 1.0 },
          { id: 'quads', x: vecLerp(hip, frontLeg.mid, 0.52)[0], y: vecLerp(hip, frontLeg.mid, 0.52)[1] - 3, rx: 11, ry: 4.5, rot: -14 + rotDeg, weight: 0.65 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 10. WALL WALK (`wall_walk`)
   * Vertical studio wall on LEFT (`x = 64`). Climbs smoothly from low wall plank
   * up into steep chest-to-wall handstand and walks back out under control.
   * ======================================================================== */
  wall_walk: {
    id: 'wall_walk',
    view: 'side',
    category: 'handstand',
    cycleMs: 4400,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'WALK UP WALL',
        peak: 'CHEST-TO-WALL',
        eccentric: 'WALK BACK OUT',
        reset: 'WALL PLANK BASE',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Triceps',
    defaultGearTag: 'Wall Climb',
    stage: {
      wall: { side: 'left', x: 64, floorY: 174 },
      mat: { x: 64, width: 204, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = low wall plank, 1 = steep chest-to-wall handstand
      const breath = tempo.breath;

      // Subtle alternating hand/foot step rhythm while climbing
      const stepBob = Math.sin(rep * Math.PI * 4) * (rep > 0.06 && rep < 0.94 ? 3.5 : 0);

      const frontHand = [lerp(208, 108, rep), 171 - Math.max(0, stepBob)];
      const backHand = [lerp(198, 102, rep), 171 - Math.max(0, -stepBob)];

      const frontAnkle = [71, lerp(126, 36, rep)];
      const backAnkle = [71, lerp(120, 40, rep)];

      const shoulder = [lerp(204, 106, rep), lerp(126, 129, rep)];
      const hip = [lerp(144, 93, rep), lerp(126, 89, rep) - breath * 0.5];
      const head = [lerp(220, 105, rep), lerp(128, 144, rep)];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 24, 22.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHand, 24, 22.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 34, 32, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1]], backAnkle, 34, 32, -1);

      const corePt = vecLerp(hip, shoulder, 0.48);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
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
        frontSneaker: { angle: lerp(86, -80, rep), facing: 1, scale: 0.84 },
        backSneaker: { angle: lerp(86, -80, rep), facing: 1, scale: 0.8 },
        shadow: { cx: lerp(158, 104, rep), rx: lerp(64, 30, rep), ry: 4.8, opacity: 0.5 },
        guides: [
          { type: 'arc', d: 'M 196 106 Q 146 66, 102 44', bidirectional: true },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1], rx: 7, ry: 6.2, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0], y: corePt[1] + 2, rx: 11, ry: 5, rot: lerp(0, 74, rep), weight: 0.9 },
          { id: 'triceps', x: vecLerp(shoulder, frontArm.mid, 0.5)[0], y: vecLerp(shoulder, frontArm.mid, 0.5)[1], rx: 4.5, ry: 7, rot: 0, weight: 0.72 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 11. CHEST-TO-WALL HANDSTAND HOLD (`chest_to_wall_hold`)
   * Vertical wall on LEFT (`x = 80`), CHEST FACING WALL (`chestDir = 1`, `headFacing = 1`).
   * Stacked line with toes lightly kissing wall & active overhead shoulder push.
   * ======================================================================== */
  chest_to_wall_hold: {
    id: 'chest_to_wall_hold',
    view: 'side',
    category: 'handstand',
    cycleMs: 3800,
    floorY: 174,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'PUSH SHOULDERS TALL',
        peak: 'CHEST-TO-WALL STACK',
        breathe: 'LIGHT TOE TOUCH',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Triceps',
    defaultGearTag: 'Chest-to-Wall',
    stage: {
      wall: { side: 'left', x: 80, floorY: 174 },
      mat: { x: 80, width: 176, y: 174 },
    },
    evaluatePose(tempo) {
      const push = tempo.repProgress * 2.0;
      const breath = tempo.breath;

      const frontHand = [110, 171];
      const backHand = [103, 171];
      const shoulder = [108, 129 - push];
      const hip = [100, 88 - push];
      const head = [107, 144 - push * 0.7];

      const frontAnkle = [87, 29 - push];
      const backAnkle = [87, 30 - push];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 22.5, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHand, 22.5, 21.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 31, 29.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkle, 31, 29.5, -1);

      const corePt = vecLerp(hip, shoulder, 0.48);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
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
        frontHandFacing: -1,
        backHandFacing: -1,
        frontSneaker: { angle: -84, facing: 1, scale: 0.82 },
        backSneaker: { angle: -84, facing: 1, scale: 0.78 },
        shadow: { cx: 108, rx: 28, ry: 4.6, opacity: 0.58 },
        guides: [
          { type: 'line', x1: 108, y1: 16, x2: 108, y2: 172, label: 'CHEST TO WALL' },
        ],
        contactDots: [{ x: 82, y: 27, r: 4.2 }],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7.2, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0] - 2, y: corePt[1], rx: 5.8, ry: 12, rot: 8, weight: 0.92 },
          { id: 'triceps', x: vecLerp(shoulder, frontArm.mid, 0.5)[0] + 1.5, y: vecLerp(shoulder, frontArm.mid, 0.5)[1], rx: 4.2, ry: 7.2, rot: 0, weight: 0.75 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 12. WALL SHOULDER TAPS (`wall_shoulder_taps`)
   * Chest-to-Wall Handstand (Wall on LEFT `x = 80`). Shifts weight cleanly onto
   * supporting arm while lifting working hand to tap near shoulder with control.
   * ======================================================================== */
  wall_shoulder_taps: {
    id: 'wall_shoulder_taps',
    view: 'side',
    category: 'handstand',
    cycleMs: 3000,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'SHIFT & TAP',
        peak: 'CONTROLLED TAP',
        eccentric: 'PLACE SOFTLY',
        reset: 'SOLID BASE',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Anti-Rotation',
    defaultGearTag: 'Single-Arm Stability',
    stage: {
      wall: { side: 'left', x: 80, floorY: 174 },
      mat: { x: 80, width: 176, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = both hands planted, 1 = front hand tapping shoulder
      const breath = tempo.breath;

      // Supporting back hand stays 100% locked to floor mat
      const backHand = [106, 171];
      const shoulder = [109 - rep * 1.5, 129];
      const hip = [101 - rep * 1.5, 88];
      const head = [108 - rep * 1.5, 144];

      // Working front hand lifts cleanly up to touch shoulder
      const frontHandTarget = [
        lerp(114, 113, rep),
        lerp(171, 132, rep),
      ];
      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 22.5, 21.5, -1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHand, 22.5, 21.5, 1);

      const frontAnkle = [88, 29];
      const backAnkle = [88, 30];
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 31, 29.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkle, 31, 29.5, -1);

      const corePt = vecLerp(hip, shoulder, 0.48);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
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
        frontHandStyle: rep > 0.2 ? 'open' : 'flat',
        backHandStyle: 'flat',
        frontHandFacing: -1,
        backHandFacing: -1,
        frontHandAngle: lerp(0, -65, rep),
        frontSneaker: { angle: -84, facing: 1, scale: 0.82 },
        backSneaker: { angle: -84, facing: 1, scale: 0.78 },
        shadow: { cx: 108, rx: 28, ry: 4.6, opacity: 0.56 },
        guides: [
          { type: 'arc', d: 'M 122 166 Q 144 148, 124 130' },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7.4, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0] - 2, y: corePt[1], rx: 6, ry: 12, rot: 8, weight: 0.94 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 13. HANDSTAND SHRUGS (`handstand_shrugs`)
   * Chest-to-Wall Handstand (Wall on LEFT `x = 80`) with arms locked straight;
   * sinks smoothly into shoulder depression and pushes hard into maximal elevation.
   * ======================================================================== */
  handstand_shrugs: {
    id: 'handstand_shrugs',
    view: 'side',
    category: 'handstand',
    cycleMs: 2800,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'ELEVATE TALL',
        peak: 'MAX SHRUG LOCK',
        eccentric: 'SINK CONTROLLED',
        reset: 'LOCKED ARMS',
      },
    },
    defaultMusclesLabel: 'Upper Traps • Shoulders • Serratus',
    defaultGearTag: 'Elevation Strength',
    stage: {
      wall: { side: 'left', x: 80, floorY: 174 },
      mat: { x: 80, width: 176, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = depressed/sunk shoulders, 1 = maximal tall shrug
      const breath = tempo.breath;
      const elev = lerp(0, 9.5, rep); // Clear unmistakable vertical shrug travel

      const frontHand = [110, 171];
      const backHand = [103, 171];

      const shoulder = [108, 134 - elev];
      const hip = [100, 93 - elev];
      const head = [107, 146 - elev * 0.45]; // Ears clearly clear shoulders at peak elevation!
      const frontAnkle = [87, 34 - elev];
      const backAnkle = [87, 35 - elev];

      const armHalf = lerp(19.5, 24.5, rep);
      const frontArm = solveTwoBoneIK(shoulder, frontHand, armHalf, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHand, armHalf, 21.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 31, 29.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkle, 31, 29.5, -1);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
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
        frontHandFacing: -1,
        backHandFacing: -1,
        frontSneaker: { angle: -84, facing: 1, scale: 0.82 },
        backSneaker: { angle: -84, facing: 1, scale: 0.78 },
        shadow: { cx: 108, rx: 28, ry: 4.6, opacity: 0.56 },
        guides: [
          { type: 'arrow', x1: 132, y1: 138, x2: 132, y2: 112 },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7.4, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'upper_back', x: shoulder[0] + 4, y: shoulder[1] - 6, rx: 6.2, ry: 7.5, rot: 0, weight: 0.92 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 14. TOE PULLS (`toe_pulls`)
   * Chest-to-Wall Handstand (Wall on LEFT `x = 80`). Grips floor with fingertips
   * to pull toes cleanly OFF the wall into stacked freestanding balance, floats,
   * and taps back softly.
   * ======================================================================== */
  toe_pulls: {
    id: 'toe_pulls',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'GRIP & PEEL TOES',
        peak: 'FLOAT IN BALANCE',
        eccentric: 'SOFT WALL TAP',
        reset: 'LIGHT TOE TOUCH',
      },
    },
    defaultMusclesLabel: 'Forearms • Shoulders • Core',
    defaultGearTag: 'Balance Transfer',
    stage: {
      wall: { side: 'left', x: 80, floorY: 174 },
      mat: { x: 80, width: 176, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = toes lightly on wall, 1 = floating stacked over hands
      const breath = tempo.breath;

      const frontHand = [128, 171];
      const backHand = [120, 171];

      const shoulder = [lerp(122, 127, rep), 129];
      const hip = [lerp(106, 127, rep), 88];
      const head = [lerp(122, 126, rep), 144];
      const frontAnkle = [lerp(87, 127, rep), lerp(30, 26, rep)];
      const backAnkle = [lerp(87, 123, rep), lerp(31, 27, rep)];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 22.5, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHand, 22.5, 21.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 31, 29.5, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkle, 31, 29.5, -1);

      const corePt = vecLerp(hip, shoulder, 0.48);

      return {
        view: 'side',
        chestDir: 1,
        headFacing: 1,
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
        frontHandFacing: -1,
        backHandFacing: -1,
        frontSneaker: { angle: -84, facing: 1, scale: 0.82 },
        backSneaker: { angle: -84, facing: 1, scale: 0.78 },
        shadow: { cx: lerp(124, 127, rep), rx: 30, ry: 4.6, opacity: 0.56 },
        guides: [
          { type: 'line', x1: 127, y1: 16, x2: 127, y2: 172, label: 'BALANCE LINE' },
          { type: 'arrow', x1: 92, y1: 22, x2: 122, y2: 22 },
        ],
        contactDots: [{ x: frontHand[0] - 4, y: frontHand[1] + 1, r: 4.8 }],
        muscles: [
          { id: 'forearms', x: frontHand[0], y: frontHand[1] - 10, rx: 4.8, ry: 6.5, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0] - 2, y: corePt[1], rx: 5.8, ry: 12, rot: lerp(16, 0, rep), weight: 0.92 },
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7, ry: 6.2, rot: 0, weight: 0.85 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 15. HEEL PULLS (`heel_pulls`)
   * Back-to-Wall Handstand (Wall on LEFT `x = 80`, BACK FACING WALL: `chestDir = -1`,
   * `headFacing = -1`). Presses palms to pull heels cleanly OFF wall into balance!
   * ======================================================================== */
  heel_pulls: {
    id: 'heel_pulls',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'PRESS PALMS & PULL',
        peak: 'FLOAT FREESTANDING',
        eccentric: 'SOFT HEEL TAP',
        reset: 'LIGHT HEEL TOUCH',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Wrists',
    defaultGearTag: 'Back-to-Wall',
    stage: {
      wall: { side: 'left', x: 80, floorY: 174 },
      mat: { x: 80, width: 176, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = heels resting on wall, 1 = floating stacked over hands
      const breath = tempo.breath;

      const frontHand = [132, 171];
      const backHand = [124, 171];

      const shoulder = [lerp(126, 131, rep), 129];
      const hip = [lerp(108, 131, rep), 88];
      const head = [lerp(127, 132, rep), 144];
      const frontAnkle = [lerp(88, 131, rep), lerp(30, 26, rep)];
      const backAnkle = [lerp(88, 127, rep), lerp(31, 27, rep)];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 22.5, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHand, 22.5, 21.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 31, 29.5, 1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkle, 31, 29.5, 1);

      const corePt = vecLerp(hip, shoulder, 0.48);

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
        frontHandFacing: 1,
        backHandFacing: 1,
        frontSneaker: { angle: 84, facing: -1, scale: 0.82 },
        backSneaker: { angle: 84, facing: -1, scale: 0.78 },
        shadow: { cx: lerp(128, 131, rep), rx: 30, ry: 4.6, opacity: 0.56 },
        guides: [
          { type: 'line', x1: 131, y1: 16, x2: 131, y2: 172, label: 'BACK TO WALL' },
          { type: 'arrow', x1: 94, y1: 22, x2: 126, y2: 22 },
        ],
        contactDots: [{ x: frontHand[0] + 4, y: frontHand[1] + 1, r: 4.8 }],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7.2, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0] + 2, y: corePt[1], rx: 5.8, ry: 12, rot: lerp(16, 0, rep), weight: 0.92 },
          { id: 'forearms', x: frontHand[0], y: frontHand[1] - 10, rx: 4.8, ry: 6.5, rot: 0, weight: 0.82 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 16. BACK-TO-WALL KICK-UPS (`back_to_wall_kickups`)
   * Vertical wall on LEFT (`x = 76`). Hands planted 7 inches from wall; kicks
   * smoothly from athletic split lunge up to soft heel contact on wall.
   * ======================================================================== */
  back_to_wall_kickups: {
    id: 'back_to_wall_kickups',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'CONTROLLED KICK-UP',
        peak: 'SOFT WALL CATCH',
        eccentric: 'STEP DOWN SOFTLY',
        reset: 'LUNGE SETUP',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Hip Power',
    defaultGearTag: 'Kick-Up Drill',
    stage: {
      wall: { side: 'left', x: 76, floorY: 174 },
      mat: { x: 76, width: 196, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = lunge setup, 0.5 = scissors kick, 1 = stacked on wall
      const breath = tempo.breath;

      const frontHand = [128, 171];
      const backHand = [120, 171];

      const shoulder = [lerp(132, 124, rep), lerp(132, 129, rep)];
      const hip = [lerp(168, 108, rep), lerp(114, 88, rep)];
      const head = [lerp(138, 125, rep), lerp(144, 144, rep)];

      // Lead (front) leg kicks first in a smooth arc; trail (back) leg follows cleanly
      const leadT = Math.min(1, rep * 1.32);
      const trailT = Math.max(0, (rep - 0.24) / 0.76);

      const frontAnkle = [
        lerp(218, 86, leadT),
        lerp(165, 30, leadT) - Math.sin(leadT * Math.PI) * 26,
      ];
      const backAnkle = [
        lerp(182, 86, trailT),
        lerp(165, 32, trailT) - Math.sin(trailT * Math.PI) * 14,
      ];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 22.5, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHand, 22.5, 21.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 32, 30, 1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkle, 32, 30, 1);

      const corePt = vecLerp(hip, shoulder, 0.48);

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
        frontHandFacing: 1,
        backHandFacing: 1,
        frontSneaker: { angle: lerp(24, 84, leadT), facing: -1, scale: 0.84 },
        backSneaker: { angle: lerp(10, 84, trailT), facing: -1, scale: 0.8 },
        shadow: { cx: lerp(162, 124, rep), rx: lerp(54, 28, rep), ry: 4.8, opacity: 0.52 },
        guides: [
          { type: 'arc', d: 'M 218 148 Q 204 52, 98 30' },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7.2, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0] + 2, y: corePt[1], rx: 6.5, ry: 11, rot: lerp(-46, 12, rep), weight: 0.88 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 17. KICK-UPS AWAY FROM WALL (`kickups_away_from_wall`)
   * Open floor center (`X = 160`, NO wall!). Controlled scissors kick-up into
   * stacked freestanding handstand balance over wrists.
   * ======================================================================== */
  kickups_away_from_wall: {
    id: 'kickups_away_from_wall',
    view: 'side',
    category: 'handstand',
    cycleMs: 3800,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'SCISSORS KICK-UP',
        peak: 'CATCH BALANCE',
        eccentric: 'STEP DOWN CLEAN',
        reset: 'OPEN-FLOOR SETUP',
      },
    },
    defaultMusclesLabel: 'Shoulders • Core • Balance Control',
    defaultGearTag: 'Freestanding Entry',
    stage: {
      mat: { x: 64, width: 196, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress;
      const breath = tempo.breath;

      const frontHand = [156, 171];
      const backHand = [148, 171];

      const shoulder = [lerp(160, 155, rep), lerp(132, 129, rep)];
      const hip = [lerp(194, 155, rep), lerp(114, 88, rep)];
      const head = [lerp(165, 156, rep), 144];

      const leadT = Math.min(1, rep * 1.32);
      const trailT = Math.max(0, (rep - 0.25) / 0.75);

      const frontAnkle = [
        lerp(244, 155, leadT),
        lerp(165, 27, leadT) - Math.sin(leadT * Math.PI) * 28,
      ];
      const backAnkle = [
        lerp(208, 151, trailT),
        lerp(165, 29, trailT) - Math.sin(trailT * Math.PI) * 14,
      ];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 22.5, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 5, shoulder[1]], backHand, 22.5, 21.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 32, 30, 1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkle, 32, 30, 1);

      const corePt = vecLerp(hip, shoulder, 0.48);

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
        frontHandFacing: 1,
        backHandFacing: 1,
        frontSneaker: { angle: lerp(24, 84, leadT), facing: -1, scale: 0.84 },
        backSneaker: { angle: lerp(10, 84, trailT), facing: -1, scale: 0.8 },
        shadow: { cx: lerp(192, 155, rep), rx: lerp(56, 30, rep), ry: 4.8, opacity: 0.54 },
        guides: [
          { type: 'line', x1: 155, y1: 16, x2: 155, y2: 172, label: 'STACK TARGET' },
          { type: 'arc', d: 'M 240 144 Q 230 56, 166 28' },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7.2, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'core', x: corePt[0] + 2, y: corePt[1], rx: 6.5, ry: 11, rot: lerp(-46, 0, rep), weight: 0.92 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 18. CARTWHEEL BAILOUT (`cartwheel_bailout`)
   * Safe pirouette / cartwheel exit from overbalancing handstand: pivots onto
   * one hand and steps lead leg cleanly down to the side into an upright finish.
   * ======================================================================== */
  cartwheel_bailout: {
    id: 'cartwheel_bailout',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'PIVOT & STEP OUT',
        peak: 'SAFE STANDING EXIT',
        eccentric: 'RESET TO HANDSTAND',
        reset: 'OVERBALANCE CUE',
      },
    },
    defaultMusclesLabel: 'Shoulders • Obliques • Bailout Reflex',
    defaultGearTag: 'Safety Skill',
    stage: {
      mat: { x: 56, width: 208, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = inverted overbalance, 0.5 = lateral cartwheel pivot, 1 = standing finish
      const breath = tempo.breath;

      // Smooth cartwheel exit trajectory from inverted (left-center) to standing (right)
      const hip = [lerp(132, 206, rep), lerp(88, 112, rep) - Math.sin(rep * Math.PI) * 10];
      const shoulder = [
        lerp(126, 204, rep) + Math.sin(rep * Math.PI) * 12,
        lerp(129, 70, rep) + Math.sin(rep * Math.PI) * 20,
      ];
      const head = [
        lerp(127, 205, rep) + Math.sin(rep * Math.PI) * 14,
        lerp(144, 52, rep) + Math.sin(rep * Math.PI) * 24,
      ];

      // Pivot hand stays grounded through first half, then lifts cleanly as torso rises
      const liftT = Math.max(0, (rep - 0.55) / 0.45);
      const frontHandTarget = [
        lerp(128, 224, liftT),
        lerp(171, 102, liftT),
      ];
      const backHandTarget = [
        lerp(120, 186, rep),
        lerp(171, 104, rep),
      ];

      // Lead foot steps down early to catch safely; trail foot lands smoothly beside it
      const leadT = Math.min(1, rep * 1.28);
      const trailT = Math.max(0, (rep - 0.22) / 0.78);
      const frontAnkle = [
        lerp(154, 220, leadT),
        lerp(28, 170, leadT),
      ];
      const backAnkle = [
        lerp(146, 194, trailT),
        lerp(30, 170, trailT),
      ];

      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 23, 22, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHandTarget, 23, 22, -1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkle, 33, 31, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 4, hip[1]], backAnkle, 33, 31, -1);

      return {
        view: 'side',
        chestDir: rep > 0.55 ? 1 : -1,
        headFacing: rep > 0.55 ? 1 : -1,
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
        frontHandStyle: liftT > 0.15 ? 'open' : 'flat',
        backHandStyle: rep > 0.2 ? 'open' : 'flat',
        frontSneaker: { angle: lerp(72, 0, leadT), facing: rep > 0.5 ? 1 : -1, scale: 0.86 },
        backSneaker: { angle: lerp(72, 0, trailT), facing: rep > 0.5 ? 1 : -1, scale: 0.82 },
        shadow: { cx: lerp(128, 206, rep), rx: 36, ry: 4.8, opacity: 0.5 },
        guides: [
          { type: 'arc', d: 'M 156 32 Q 222 68, 224 148' },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1], rx: 7, ry: 6.2, rot: 0, weight: 0.95 },
          { id: 'core', x: vecLerp(hip, shoulder, 0.45)[0], y: vecLerp(hip, shoulder, 0.45)[1], rx: 7.5, ry: 10, rot: lerp(14, 0, rep), weight: 0.85 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 19. FORWARD ROLL BAILOUT (`forward_roll_bailout`)
   * Safe chin-tucked roll bailout along full-length mat: bends arms, tucks chin
   * to chest, rounds upper back onto mat & rolls smoothly into seated tuck.
   * ======================================================================== */
  forward_roll_bailout: {
    id: 'forward_roll_bailout',
    view: 'side',
    category: 'handstand',
    cycleMs: 3800,
    floorY: 174,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'TUCK CHIN & ROLL',
        peak: 'SAFE TUCK FINISH',
        eccentric: 'RESET TO ENTRY',
        reset: 'OVERBALANCE ENTRY',
      },
    },
    defaultMusclesLabel: 'Core • Upper Back • Safe Tuck',
    defaultGearTag: 'Safety Skill',
    stage: {
      mat: { x: 40, width: 240, y: 174 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = inverted entry, 0.45 = rounded upper-back roll, 1 = tucked sit finish
      const breath = tempo.breath;

      let shoulder;
      let hip;
      let head;
      let frontHandTarget;
      let frontAnkleTarget;
      let chestDir = -1;
      let headFacing = -1;

      if (rep < 0.45) {
        const u = rep / 0.45;
        // Bend arms & tuck chin cleanly onto rounded shoulders
        shoulder = [lerp(116, 140, u), lerp(129, 157, u)];
        hip = [lerp(124, 154, u), lerp(88, 122, u)];
        head = [lerp(117, 134, u), lerp(144, 148, u)]; // Chin tucked toward chest!
        frontHandTarget = [lerp(114, 124, u), 171];
        frontAnkleTarget = [lerp(140, 174, u), lerp(28, 92, u)];
      } else {
        const u = (rep - 0.45) / 0.55;
        // Roll smoothly forward across rounded spine into upright tucked sit
        chestDir = 1;
        headFacing = 1;
        shoulder = [lerp(140, 198, u), lerp(157, 122, u)];
        hip = [lerp(154, 188, u), lerp(122, 162, u) + Math.sin(u * Math.PI) * 8];
        head = [lerp(134, 212, u), lerp(148, 108, u)];
        frontHandTarget = [lerp(124, 224, u), lerp(171, 140, u)];
        frontAnkleTarget = [lerp(174, 232, u), lerp(92, 168, u)];
      }

      const backHandTarget = [frontHandTarget[0] - 5, frontHandTarget[1] - 2];
      const backAnkleTarget = [frontAnkleTarget[0] - 6, frontAnkleTarget[1] - 2];

      const frontArm = solveTwoBoneIK(shoulder, frontHandTarget, 22.5, 21.5, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1]], backHandTarget, 22.5, 21.5, 1);
      const frontLeg = solveTwoBoneIK(hip, frontAnkleTarget, 32, 30, -1);
      const backLeg = solveTwoBoneIK([hip[0] - 3, hip[1]], backAnkleTarget, 32, 30, -1);

      return {
        view: 'side',
        chestDir,
        headFacing,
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
        frontHandStyle: rep < 0.45 ? 'flat' : 'open',
        backHandStyle: rep < 0.45 ? 'flat' : 'open',
        frontSneaker: { angle: rep < 0.45 ? 70 : 0, facing: rep < 0.45 ? -1 : 1, scale: 0.85 },
        backSneaker: { angle: rep < 0.45 ? 70 : 0, facing: rep < 0.45 ? -1 : 1, scale: 0.82 },
        shadow: { cx: lerp(118, 206, rep), rx: 40, ry: 4.8, opacity: 0.52 },
        guides: [
          { type: 'arc', d: 'M 142 54 Q 204 72, 228 134' },
        ],
        muscles: [
          { id: 'core', x: vecLerp(hip, shoulder, 0.5)[0], y: vecLerp(hip, shoulder, 0.5)[1], rx: 8.5, ry: 9.5, rot: 22, weight: 0.95 },
          { id: 'front_delts', x: shoulder[0], y: shoulder[1], rx: 6.5, ry: 5.8, rot: 0, weight: 0.8 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 20. FREESTANDING HANDSTAND ATTEMPTS (`freestanding_attempts`)
   * Stacked vertical line: Wrists -> Shoulders -> Hips -> Pointed Toes with
   * realistic finger-pressure micro-balance sway & laser plumb line.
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
      const sway = tempo.sway || 0;
      const pushTall = tempo.repProgress * 1.8;
      const breath = tempo.breath;

      const frontHandTarget = [162, 171];
      const backHandTarget = [154, 171];

      const shoulder = [160 + sway * 1.1, 129 - pushTall];
      const hip = [160 + sway * 2.5, 87 - pushTall];
      const head = [161 + sway * 0.8, 144 - pushTall * 0.7];

      const frontAnkle = [160 + sway * 4.4, 27 - pushTall];
      const backAnkle = [156 + sway * 4.1, 28 - pushTall];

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
        frontSneaker: { angle: 84, facing: -1, scale: 0.82 },
        backSneaker: { angle: 84, facing: -1, scale: 0.78 },
        shadow: { cx: 160 + sway * 1.2, rx: 32, ry: 4.8, opacity: 0.62 },
        guides: [
          { type: 'line', x1: 160, y1: 16, x2: 160, y2: 172, label: 'PLUMB LINE' },
        ],
        contactDots: [{ x: frontHandTarget[0] + 4, y: frontHandTarget[1] + 1, r: 4.6 }],
        muscles: [
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 1, rx: 7.2, ry: 6.4, rot: 0, weight: 1.0 },
          { id: 'core', x: torsoCore[0] + 2, y: torsoCore[1], rx: 5.8, ry: 12, rot: 0, weight: 0.92 },
          { id: 'triceps', x: tricepPt[0] - 1.5, y: tricepPt[1], rx: 4.2, ry: 7.2, rot: 0, weight: 0.74 },
          { id: 'forearms', x: frontHandTarget[0], y: frontHandTarget[1] - 8, rx: 4.6, ry: 6.2, rot: 0, weight: 0.65 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 21. SHOULDER STRETCH (`shoulder_stretch`)
   * Elevated overhead shoulder flexion stretch: hands planted atop studio box
   * on right, knees grounded on mat, chest & armpits sink smoothly toward floor.
   * ======================================================================== */
  shoulder_stretch: {
    id: 'shoulder_stretch',
    view: 'side',
    category: 'handstand',
    cycleMs: 4000,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'SINK CHEST DOWN',
        peak: 'OPEN ARMPITS',
        eccentric: 'EASE UP GENTLY',
        reset: 'DEEP BREATH',
      },
    },
    defaultMusclesLabel: 'Shoulders • Lats • Thoracic Spine',
    defaultGearTag: 'Mobility',
    stage: {
      bench: { x: 214, width: 66, topY: 124, floorY: 172 },
      mat: { x: 48, width: 158, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = neutral tabletop to box, 1 = deep overhead chest sink
      const breath = tempo.breath;

      const frontHand = [232, 121];
      const backHand = [224, 121];
      const frontKnee = [118, 167];
      const backKnee = [110, 167];
      const frontAnkle = [74, 166];
      const backAnkle = [66, 166];

      const hip = [122, 124];
      const shoulder = [lerp(182, 184, rep), lerp(124, 141, rep) - breath * 0.6];
      const head = [lerp(196, 194, rep), lerp(132, 150, rep)];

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
        shadow: { cx: 146, rx: 68, ry: 4.8, opacity: 0.48 },
        guides: [
          { type: 'arrow', x1: 184, y1: 108, x2: 184, y2: 132 },
        ],
        muscles: [
          { id: 'front_delts', x: shoulder[0] + 2, y: shoulder[1], rx: 7.5, ry: 6.2, rot: 0, weight: 1.0 },
          { id: 'upper_back', x: vecLerp(hip, shoulder, 0.65)[0], y: vecLerp(hip, shoulder, 0.65)[1] - 4, rx: 11, ry: 5, rot: lerp(0, 16, rep), weight: 0.85 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 22. WRIST STRETCH (`wrist_stretch`)
   * Kneeling wrist-extensor cooldown: backs of hands placed gently on mat with
   * fingers pointing back toward knees; hips ease smoothly backward to stretch.
   * ======================================================================== */
  wrist_stretch: {
    id: 'wrist_stretch',
    view: 'side',
    category: 'handstand',
    cycleMs: 3600,
    floorY: 172,
    tempoProfile: {
      mode: 'concentric-first',
      labels: {
        concentric: 'LEAN HIPS BACK',
        peak: 'GENTLE STRETCH',
        eccentric: 'RELEASE FORWARD',
        reset: 'SOFT WRISTS',
      },
    },
    defaultMusclesLabel: 'Wrist Extensors • Forearms',
    defaultGearTag: 'Cooldown',
    stage: {
      mat: { x: 48, width: 224, y: 172 },
    },
    evaluatePose(tempo) {
      const rep = tempo.repProgress; // 0 = neutral over hands, 1 = hips rocked back gently
      const breath = tempo.breath;

      const frontHand = [206, 169];
      const backHand = [196, 169];
      const frontKnee = [122, 167];
      const backKnee = [114, 167];
      const frontAnkle = [78, 166];
      const backAnkle = [70, 166];

      const shoulder = [lerp(198, 174, rep), lerp(122, 128, rep)];
      const hip = [lerp(136, 108, rep), lerp(126, 134, rep) - breath * 0.6];
      const head = [shoulder[0] + 16, shoulder[1] - 5];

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
        frontHandFacing: -1, // Fingers point back toward knees!
        backHandFacing: -1,
        frontSneaker: { angle: 16, facing: -1, scale: 0.9 },
        backSneaker: { angle: 16, facing: -1, scale: 0.86 },
        shadow: { cx: lerp(152, 138, rep), rx: 74, ry: 5, opacity: 0.48 },
        guides: [
          { type: 'arrow', x1: 152, y1: 104, x2: 118, y2: 104 },
        ],
        contactDots: [{ x: frontHand[0] - 2, y: frontHand[1] + 1, r: 4.8 }],
        muscles: [
          { id: 'forearms', x: forearmPt[0], y: forearmPt[1], rx: 8, ry: 4.2, rot: deg(angleOf(frontArm.mid, frontHand)), weight: 1.0 },
        ],
        props: [],
      };
    },
  },

  /* ==========================================================================
   * 23. CHILD'S POSE (`childs_pose`)
   * Deep restorative recovery fold: hips seated back on heels, arms extended
   * long along mat, forehead resting softly with calm diaphragmatic breathing.
   * ======================================================================== */
  childs_pose: {
    id: 'childs_pose',
    view: 'side',
    category: 'handstand',
    cycleMs: 4600,
    floorY: 172,
    tempoProfile: {
      mode: 'isometric-hold',
      labels: {
        engage: 'INHALE INTO BACK',
        peak: 'RELEASE TENSION',
        breathe: 'SLOW EXHALE',
      },
    },
    defaultMusclesLabel: 'Lower Back • Lats • Shoulders',
    defaultGearTag: 'Recovery',
    stage: {
      mat: { x: 42, width: 236, y: 172 },
    },
    evaluatePose(tempo) {
      const breath = tempo.breath;

      const frontAnkle = [74, 166];
      const backAnkle = [68, 166];
      const frontKnee = [118, 167];
      const backKnee = [112, 167];

      const hip = [94, 149 - breath * 1.2];
      const shoulder = [152, 152 - breath * 1.8];
      const head = [168, 161 - breath * 0.6];

      const frontHand = [226, 169];
      const backHand = [218, 169];

      const frontArm = solveTwoBoneIK(shoulder, frontHand, 38, 37, 1);
      const backArm = solveTwoBoneIK([shoulder[0] - 4, shoulder[1] - 2], backHand, 38, 37, 1);
      const frontLeg = { root: hip, mid: frontKnee, end: frontAnkle };
      const backLeg = { root: [hip[0] - 4, hip[1] - 1], mid: backKnee, end: backAnkle };

      const backPt = vecLerp(hip, shoulder, 0.52);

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
        frontSneaker: { angle: 12, facing: -1, scale: 0.88 },
        backSneaker: { angle: 12, facing: -1, scale: 0.84 },
        shadow: { cx: 148, rx: 86, ry: 4.8, opacity: 0.52 },
        muscles: [
          { id: 'upper_back', x: backPt[0], y: backPt[1] - 6, rx: 14, ry: 5.5, rot: 4, weight: 0.82 },
          { id: 'front_delts', x: shoulder[0], y: shoulder[1] - 2, rx: 6.2, ry: 5.2, rot: 0, weight: 0.65 },
        ],
        props: [],
      };
    },
  },
};
