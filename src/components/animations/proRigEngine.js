/**
 * Pro 2D Anatomical Biomechanics Engine (Zero Dependencies)
 * - Exact Law-of-Cosines 2-Bone Analytical Inverse Kinematics (`solveTwoBoneIK`)
 * - 4-Phase Realistic Human Rep Tempo Physics (`evaluateHumanTempo`) with Level 3+ `slowTempo`
 * - Sculpted Cubic Bézier Anatomical Path Builders (no stick lines or flat pills)
 */

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function vecLerp(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

export function vecSub(a, b) {
  return [a[0] - b[0], a[1] - b[1]];
}

export function vecAdd(a, b) {
  return [a[0] + b[0], a[1] + b[1]];
}

export function vecScale(v, s) {
  return [v[0] * s, v[1] * s];
}

export function vecDist(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

export function angleOf(a, b) {
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

export function deg(rad) {
  return (rad * 180) / Math.PI;
}

export function fmt(n) {
  return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
}

/* =========================== HUMAN EASING CURVES =========================== */

export function easeOutCubic(t) {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutQuint(t) {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 5);
}

export function easeInOutQuart(t) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

export function easeInOutSine(t) {
  const c = clamp(t, 0, 1);
  return 0.5 - 0.5 * Math.cos(c * Math.PI);
}

/* =========================== 2-BONE ANALYTICAL IK ========================== */

/**
 * Exact Law-of-Cosines 2-Bone Inverse Kinematics Solver in 2D SVG Space (+x right, +y down).
 * Guarantees planted hands, feet, and dumbbell grips remain pinned without sliding or popping.
 *
 * @param {[number, number]} root - Proximal joint (shoulder or hip)
 * @param {[number, number]} target - Distal target (wrist/hand or ankle/foot)
 * @param {number} len1 - Upper segment length (upper arm or thigh)
 * @param {number} len2 - Lower segment length (forearm or shin)
 * @param {1|-1} bendDir - Knee/elbow bend direction (+1 clockwise / -1 counter-clockwise from root->target ray)
 * @returns {{ root: [number,number], mid: [number,number], end: [number,number], reachRatio: number }}
 */
export function solveTwoBoneIK(root, target, len1, len2, bendDir = 1) {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const rawDist = Math.hypot(dx, dy);

  const minReach = Math.abs(len1 - len2) + 0.05;
  const maxReach = len1 + len2 - 0.05;
  const d = clamp(rawDist, minReach, maxReach);

  const baseAngle = rawDist > 0.0001 ? Math.atan2(dy, dx) : 0;
  const cosAlpha = clamp(
    (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d),
    -1,
    1
  );
  const alpha = Math.acos(cosAlpha);
  const jointAngle = baseAngle + (bendDir >= 0 ? 1 : -1) * alpha;

  const mid = [
    root[0] + Math.cos(jointAngle) * len1,
    root[1] + Math.sin(jointAngle) * len1,
  ];

  // Keep `end` pinned strictly to `target` whenever within anatomical reach
  const end =
    rawDist <= maxReach && rawDist >= minReach
      ? [target[0], target[1]]
      : [
          root[0] + Math.cos(baseAngle) * d,
          root[1] + Math.sin(baseAngle) * d,
        ];

  return {
    root: [root[0], root[1]],
    mid,
    end,
    reachRatio: clamp(rawDist / (len1 + len2), 0, 1.2),
  };
}

/* ==================== 4-PHASE HUMAN REP TEMPO PHYSICS ====================== */

/**
 * Evaluates a realistic 4-phase human strength/calisthenics repetition cycle.
 * Replaces robotic sine oscillations with:
 *  1. Concentric Drive (powerful ease-out)
 *  2. Isometric Peak Squeeze (0.12–0.18 cycle hold at peak activation = 1.0)
 *  3. Controlled Eccentric Lowering (slower controlled return; automatically stretches for Level 3+ `slowTempo`)
 *  4. Bottom Reset / Breathing Pause (subtle ribcage expansion)
 *
 * Also supports `mode: 'isometric-hold'` for holds like Plank & Freestanding Handstand.
 */
export function evaluateHumanTempo(tNormalized, tempoProfile = {}, slowTempo = false) {
  const p = ((tNormalized % 1) + 1) % 1;
  const mode = tempoProfile.mode || 'concentric-first';
  const labels = tempoProfile.labels || {};

  // Natural ribcage breathing oscillation synchronized to cycle
  const breath = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);

  if (mode === 'isometric-hold') {
    const pulseWave = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
    const microBalance =
      Math.sin(p * Math.PI * 2) * 0.72 +
      Math.sin(p * Math.PI * 4 + 0.7) * 0.28;
    const muscleActivation = clamp(0.66 + 0.3 * Math.sin(p * Math.PI * 2 - 0.4) * 0.5 + 0.15, 0.58, 0.96);

    let phaseLabel = labels.hold || 'HOLD STEADY';
    if (p < 0.35) phaseLabel = labels.engage || 'BRACE & PUSH TALL';
    else if (p < 0.7) phaseLabel = labels.peak || 'LOCK LINE';
    else phaseLabel = labels.breathe || 'CONTROLLED BREATH';

    return {
      repProgress: pulseWave,
      phase: 'hold',
      phaseKind: p >= 0.35 && p < 0.7 ? 'peak' : 'active',
      phaseLabel,
      muscleActivation,
      breath,
      sway: microBalance,
      inertia: Math.cos(p * Math.PI * 2) * 0.35,
      isPeak: p >= 0.35 && p < 0.7,
    };
  }

  if (mode === 'eccentric-first') {
    // Starts at extended/top (rep = 0), lowers into loaded stretch/depth (rep = 1),
    // pauses at bottom tension, then drives concentrically back to top (rep = 0).
    const eccEnd = slowTempo ? 0.5 : 0.38;
    const pauseEnd = slowTempo ? 0.64 : 0.52;
    const conEnd = slowTempo ? 0.88 : 0.84;

    if (p < eccEnd) {
      const u = p / eccEnd;
      const eased = easeInOutCubic(u);
      const vel = Math.sin(u * Math.PI);
      return {
        repProgress: eased,
        phase: 'eccentric',
        phaseKind: 'return',
        phaseLabel: slowTempo
          ? `3s ${labels.eccentric || 'LOWER'}`
          : labels.eccentric || 'CONTROLLED LOWER',
        muscleActivation: lerp(0.28, 0.82, eased),
        breath: lerp(0.85, 0.35, u),
        inertia: -vel * 0.65,
        isPeak: false,
      };
    }

    if (p < pauseEnd) {
      const u = (p - eccEnd) / (pauseEnd - eccEnd);
      const microTremor = Math.sin(u * Math.PI) * 0.015;
      return {
        repProgress: clamp(1 + microTremor, 0, 1.02),
        phase: 'peak',
        phaseKind: 'peak',
        phaseLabel: slowTempo
          ? `1s ${labels.peak || 'PAUSE'}`
          : labels.peak || 'PEAK TENSION',
        muscleActivation: lerp(0.92, 1.0, Math.sin(u * Math.PI)),
        breath: 0.25,
        inertia: 0,
        isPeak: true,
      };
    }

    if (p < conEnd) {
      const u = (p - pauseEnd) / (conEnd - pauseEnd);
      // Powerful concentric drive with smooth lockout deceleration
      const eased = 1 - easeOutCubic(u);
      const vel = Math.sin(u * Math.PI);
      return {
        repProgress: eased,
        phase: 'concentric',
        phaseKind: 'active',
        phaseLabel: labels.concentric || 'DRIVE UP',
        muscleActivation: lerp(1.0, 0.68, easeInOutSine(u)),
        breath: lerp(0.25, 0.72, u),
        inertia: vel * 0.85,
        isPeak: u < 0.35,
      };
    }

    // Top Reset & Breathing Pause
    const u = (p - conEnd) / (1 - conEnd);
    return {
      repProgress: 0,
      phase: 'reset',
      phaseKind: 'return',
      phaseLabel: labels.reset || 'BRACE & BREATHE',
      muscleActivation: lerp(0.45, 0.22, easeInOutSine(u)),
      breath: lerp(0.72, 1.0, Math.sin(u * Math.PI)),
      inertia: 0,
      isPeak: false,
    };
  }

  // Default: 'concentric-first' (starts at base rep=0 -> drives to peak rep=1 -> peak squeeze -> slow eccentric -> reset)
  const conEnd = slowTempo ? 0.25 : 0.3;
  const peakEnd = slowTempo ? 0.4 : 0.46;
  const eccEnd = slowTempo ? 0.88 : 0.84;

  if (p < conEnd) {
    const u = p / conEnd;
    const eased = easeOutCubic(u);
    const vel = Math.sin(u * Math.PI);
    return {
      repProgress: eased,
      phase: 'concentric',
      phaseKind: 'active',
      phaseLabel: labels.concentric || 'DRIVE',
      muscleActivation: lerp(0.3, 0.96, easeOutCubic(u)),
      breath: lerp(0.65, 0.25, u),
      inertia: -vel * 0.85,
      isPeak: u > 0.75,
    };
  }

  if (p < peakEnd) {
    const u = (p - conEnd) / (peakEnd - conEnd);
    return {
      repProgress: 1,
      phase: 'peak',
      phaseKind: 'peak',
      phaseLabel: slowTempo
        ? `1s ${labels.peak || 'SQUEEZE'}`
        : labels.peak || 'PEAK SQUEEZE',
      muscleActivation: lerp(0.95, 1.0, Math.sin(u * Math.PI)),
      breath: 0.22,
      inertia: 0,
      isPeak: true,
    };
  }

  if (p < eccEnd) {
    const u = (p - peakEnd) / (eccEnd - peakEnd);
    const eased = 1 - easeInOutCubic(u);
    const vel = Math.sin(u * Math.PI);
    return {
      repProgress: eased,
      phase: 'eccentric',
      phaseKind: 'return',
      phaseLabel: slowTempo
        ? `3s ${labels.eccentric || 'LOWER'}`
        : labels.eccentric || 'CONTROLLED LOWER',
      muscleActivation: lerp(0.86, 0.32, easeInOutSine(u)),
      breath: lerp(0.25, 0.82, u),
      inertia: vel * 0.65,
      isPeak: false,
    };
  }

  // Bottom Reset / Breathing Pause
  const u = (p - eccEnd) / (1 - eccEnd);
  return {
    repProgress: 0,
    phase: 'reset',
    phaseKind: 'return',
    phaseLabel: labels.reset || 'PAUSE & RESET',
    muscleActivation: lerp(0.28, 0.18, Math.sin(u * Math.PI)),
    breath: lerp(0.82, 1.0, Math.sin(u * Math.PI)),
    inertia: 0,
    isPeak: false,
  };
}

/* =================== SCULPTED ANATOMICAL BEZIER BUILDERS =================== */

/**
 * Builds a sculpted anatomical limb segment (quad/hamstring, gastrocnemius calf,
 * bicep/tricep upper arm, brachioradialis forearm) using asymmetric cubic Bézier
 * muscle bellies rather than flat lines or uniform capsules.
 *
 * `normal` points to the "left" of vector a->b in screen coordinates (-uy, ux).
 */
export function buildSculptedSegmentPath(a, b, rStart, rEnd, opts = {}) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return '';

  const ux = dx / len;
  const uy = dy / len;
  // Perpendicular normal
  const nx = -uy;
  const ny = ux;

  const bulgePos = opts.bulgePos ?? 0.38; // Where muscle belly peaks along the bone
  const bulgeA = opts.bulgeA ?? 1.4; // +normal side muscle belly bulge
  const bulgeB = opts.bulgeB ?? 0.9; // -normal side muscle belly bulge
  const taperT = opts.taperT ?? 0.78; // Tendon narrowing point near distal joint
  const capStart = opts.capStart ?? 0.55;
  const capEnd = opts.capEnd ?? 0.55;

  // Start & end edge anchors
  const sA = [a[0] + nx * rStart, a[1] + ny * rStart];
  const sB = [a[0] - nx * rStart, a[1] - ny * rStart];
  const eA = [b[0] + nx * rEnd, b[1] + ny * rEnd];
  const eB = [b[0] - nx * rEnd, b[1] - ny * rEnd];

  // Control points along Side A (+normal)
  const midR = lerp(rStart, rEnd, bulgePos);
  const c1A = [
    a[0] + ux * (len * bulgePos) + nx * (midR + bulgeA),
    a[1] + uy * (len * bulgePos) + ny * (midR + bulgeA),
  ];
  const c2A = [
    a[0] + ux * (len * taperT) + nx * (lerp(rStart, rEnd, taperT) + bulgeA * 0.22),
    a[1] + uy * (len * taperT) + ny * (lerp(rStart, rEnd, taperT) + bulgeA * 0.22),
  ];

  // Control points along Side B (-normal)
  const c1B = [
    a[0] + ux * (len * bulgePos) - nx * (midR + bulgeB),
    a[1] + uy * (len * bulgePos) - ny * (midR + bulgeB),
  ];
  const c2B = [
    a[0] + ux * (len * taperT) - nx * (lerp(rStart, rEnd, taperT) + bulgeB * 0.22),
    a[1] + uy * (len * taperT) - ny * (lerp(rStart, rEnd, taperT) + bulgeB * 0.22),
  ];

  // Rounded anatomical joint caps
  const endCap = [b[0] + ux * (rEnd * capEnd), b[1] + uy * (rEnd * capEnd)];
  const startCap = [a[0] - ux * (rStart * capStart), a[1] - uy * (rStart * capStart)];

  return [
    `M ${fmt(sA[0])} ${fmt(sA[1])}`,
    `C ${fmt(c1A[0])} ${fmt(c1A[1])}, ${fmt(c2A[0])} ${fmt(c2A[1])}, ${fmt(eA[0])} ${fmt(eA[1])}`,
    `Q ${fmt(endCap[0])} ${fmt(endCap[1])}, ${fmt(eB[0])} ${fmt(eB[1])}`,
    `C ${fmt(c2B[0])} ${fmt(c2B[1])}, ${fmt(c1B[0])} ${fmt(c1B[1])}, ${fmt(sB[0])} ${fmt(sB[1])}`,
    `Q ${fmt(startCap[0])} ${fmt(startCap[1])}, ${fmt(sA[0])} ${fmt(sA[1])}`,
    'Z',
  ].join(' ');
}

/**
 * Builds a studio rim-light highlight curve running strictly along ONE side of a sculpted limb
 * so limbs pop cleanly off obsidian dark backgrounds.
 */
export function buildLimbRimStroke(a, b, rStart, rEnd, side = 1, bulge = 1.2, bulgePos = 0.38) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1) return '';
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy * side;
  const ny = ux * side;

  const s = [a[0] + ux * (len * 0.08) + nx * (rStart * 0.92), a[1] + uy * (len * 0.08) + ny * (rStart * 0.92)];
  const e = [b[0] - ux * (len * 0.1) + nx * (rEnd * 0.92), b[1] - uy * (len * 0.1) + ny * (rEnd * 0.92)];
  const midR = lerp(rStart, rEnd, bulgePos) * 0.92 + bulge * 0.85;
  const c1 = [a[0] + ux * (len * bulgePos) + nx * midR, a[1] + uy * (len * bulgePos) + ny * midR];
  const c2 = [a[0] + ux * (len * 0.74) + nx * (lerp(rStart, rEnd, 0.74) * 0.92), a[1] + uy * (len * 0.74) + ny * (lerp(rStart, rEnd, 0.74) * 0.92)];

  return `M ${fmt(s[0])} ${fmt(s[1])} C ${fmt(c1[0])} ${fmt(c1[1])}, ${fmt(c2[0])} ${fmt(c2[1])}, ${fmt(e[0])} ${fmt(e[1])}`;
}

/**
 * Builds sculpted Side / 3-4 Profile Athletic Torso + Compression Tank Top + Athletic Shorts.
 * `chestDir` (+1 or -1) indicates which normal side of vector `hip -> shoulder` faces the chest.
 */
export function buildSideTorsoGeometry(shoulder, hip, chestDir = 1, breath = 0) {
  const dx = shoulder[0] - hip[0];
  const dy = shoulder[1] - hip[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Normal pointing toward chest
  const cx = -uy * chestDir;
  const cy = ux * chestDir;

  const breathExp = breath * 1.15;
  const chestW = 10.6 + breathExp;
  const waistFront = 6.8 + breathExp * 0.35;
  const waistBack = 6.4;
  const backUpperW = 9.4;
  const gluteW = 9.8;
  const hipFrontW = 7.4;

  // Key anatomical landmarks along spine (0 = hip, 1 = shoulder)
  const pt = (t, fwd) => [
    hip[0] + ux * (len * t) + cx * fwd,
    hip[1] + uy * (len * t) + cy * fwd,
  ];

  const topFront = pt(1.04, 5.2);
  const chestPeak = pt(0.76, chestW);
  const ribLower = pt(0.46, waistFront + 0.8);
  const waistF = pt(0.24, waistFront);
  const pelvisF = pt(-0.04, hipFrontW);
  const pelvisBottom = pt(-0.14, 0.2);
  const glutePeak = pt(-0.02, -gluteW);
  const lowBack = pt(0.28, -waistBack);
  const latPeak = pt(0.74, -backUpperW);
  const topBack = pt(1.03, -6.4);
  const topCrown = pt(1.09, -0.6);

  const torsoPath = [
    `M ${fmt(topFront[0])} ${fmt(topFront[1])}`,
    `C ${fmt(chestPeak[0])} ${fmt(chestPeak[1])}, ${fmt(ribLower[0])} ${fmt(ribLower[1])}, ${fmt(waistF[0])} ${fmt(waistF[1])}`,
    `L ${fmt(pelvisF[0])} ${fmt(pelvisF[1])}`,
    `Q ${fmt(pelvisBottom[0])} ${fmt(pelvisBottom[1])}, ${fmt(glutePeak[0])} ${fmt(glutePeak[1])}`,
    `C ${fmt(lowBack[0])} ${fmt(lowBack[1])}, ${fmt(latPeak[0])} ${fmt(latPeak[1])}, ${fmt(topBack[0])} ${fmt(topBack[1])}`,
    `Q ${fmt(topCrown[0])} ${fmt(topCrown[1])}, ${fmt(topFront[0])} ${fmt(topFront[1])}`,
    'Z',
  ].join(' ');

  // Compression athletic tank top (covers upper chest/lats down to waist)
  const tankHemF = pt(0.14, waistFront + 0.4);
  const tankHemB = pt(0.14, -(waistBack + 0.7));
  const tankTopF = pt(1.01, 4.8);
  const tankTopB = pt(1.0, -5.8);
  const tankPath = [
    `M ${fmt(tankTopF[0])} ${fmt(tankTopF[1])}`,
    `C ${fmt(chestPeak[0])} ${fmt(chestPeak[1])}, ${fmt(ribLower[0])} ${fmt(ribLower[1])}, ${fmt(tankHemF[0])} ${fmt(tankHemF[1])}`,
    `L ${fmt(tankHemB[0])} ${fmt(tankHemB[1])}`,
    `C ${fmt(lowBack[0])} ${fmt(lowBack[1])}, ${fmt(latPeak[0])} ${fmt(latPeak[1])}, ${fmt(tankTopB[0])} ${fmt(tankTopB[1])}`,
    'Z',
  ].join(' ');

  // Athletic compression shorts over pelvis/glutes
  const shortTopF = pt(0.14, waistFront + 0.6);
  const shortTopB = pt(0.14, -(waistBack + 1.0));
  const shortBotF = pt(-0.16, hipFrontW * 0.75);
  const shortBotB = pt(-0.16, -(gluteW * 0.78));
  const shortsPath = [
    `M ${fmt(shortTopF[0])} ${fmt(shortTopF[1])}`,
    `L ${fmt(pelvisF[0])} ${fmt(pelvisF[1])}`,
    `L ${fmt(shortBotF[0])} ${fmt(shortBotF[1])}`,
    `Q ${fmt(pelvisBottom[0])} ${fmt(pelvisBottom[1])}, ${fmt(shortBotB[0])} ${fmt(shortBotB[1])}`,
    `L ${fmt(glutePeak[0])} ${fmt(glutePeak[1])}`,
    `L ${fmt(shortTopB[0])} ${fmt(shortTopB[1])}`,
    'Z',
  ].join(' ');

  // Clean front chest/torso rim light edge
  const rimPath = [
    `M ${fmt(topFront[0])} ${fmt(topFront[1])}`,
    `C ${fmt(chestPeak[0])} ${fmt(chestPeak[1])}, ${fmt(ribLower[0])} ${fmt(ribLower[1])}, ${fmt(waistF[0])} ${fmt(waistF[1])}`,
  ].join(' ');

  return {
    torsoPath,
    tankPath,
    shortsPath,
    rimPath,
    landmarks: {
      chest: pt(0.76, chestW * 0.45),
      core: pt(0.36, waistFront * 0.42),
      upperBack: pt(0.74, -backUpperW * 0.45),
      glutes: pt(-0.02, -gluteW * 0.52),
      waist: pt(0.18, 0),
    },
  };
}

/**
 * Builds sculpted Front-View Athletic V-Taper Torso + Tank + Shorts.
 */
export function buildFrontTorsoGeometry(lShoulder, rShoulder, lHip, rHip, breath = 0) {
  const midS = vecLerp(lShoulder, rShoulder, 0.5);
  const midH = vecLerp(lHip, rHip, 0.5);
  const dx = midS[0] - midH[0];
  const dy = midS[1] - midH[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const rx = -uy; // rightward normal when standing upright
  const ry = ux;

  const sHalf = vecDist(lShoulder, rShoulder) * 0.5;
  const hHalf = vecDist(lHip, rHip) * 0.5;
  const chestExp = breath * 0.8;

  const pt = (t, lateral) => [
    midH[0] + ux * (len * t) + rx * lateral,
    midH[1] + uy * (len * t) + ry * lateral,
  ];

  const lCollar = pt(1.06, -(sHalf * 0.46));
  const rCollar = pt(1.06, sHalf * 0.46);
  const lTrap = pt(1.0, -(sHalf + 2.5));
  const rTrap = pt(1.0, sHalf + 2.5);
  const lLat = pt(0.68, -(sHalf * 0.86 + chestExp));
  const rLat = pt(0.68, sHalf * 0.86 + chestExp);
  const lWaist = pt(0.24, -(hHalf * 0.94));
  const rWaist = pt(0.24, hHalf * 0.94);
  const lPelvis = pt(-0.04, -(hHalf * 1.18));
  const rPelvis = pt(-0.04, hHalf * 1.18);
  const crotch = pt(-0.14, 0);

  const torsoPath = [
    `M ${fmt(lCollar[0])} ${fmt(lCollar[1])}`,
    `L ${fmt(rCollar[0])} ${fmt(rCollar[1])}`,
    `Q ${fmt(rTrap[0])} ${fmt(rTrap[1])}, ${fmt(rLat[0])} ${fmt(rLat[1])}`,
    `C ${fmt(rLat[0])} ${fmt(rLat[1])}, ${fmt(rWaist[0])} ${fmt(rWaist[1])}, ${fmt(rPelvis[0])} ${fmt(rPelvis[1])}`,
    `Q ${fmt(crotch[0])} ${fmt(crotch[1])}, ${fmt(lPelvis[0])} ${fmt(lPelvis[1])}`,
    `C ${fmt(lWaist[0])} ${fmt(lWaist[1])}, ${fmt(lLat[0])} ${fmt(lLat[1])}, ${fmt(lTrap[0])} ${fmt(lTrap[1])}`,
    'Z',
  ].join(' ');

  // Athletic compression tank (scoop neck exposing clavicles & sculpted delts)
  const neckDip = pt(0.87, 0);
  const lStrapOut = pt(1.01, -(sHalf * 0.72));
  const rStrapOut = pt(1.01, sHalf * 0.72);
  const lArmpit = pt(0.7, -(sHalf * 0.86 + chestExp));
  const rArmpit = pt(0.7, sHalf * 0.86 + chestExp);
  const lHem = pt(0.12, -(hHalf * 1.02));
  const rHem = pt(0.12, hHalf * 1.02);

  const tankPath = [
    `M ${fmt(lCollar[0])} ${fmt(lCollar[1])}`,
    `Q ${fmt(neckDip[0])} ${fmt(neckDip[1])}, ${fmt(rCollar[0])} ${fmt(rCollar[1])}`,
    `L ${fmt(rStrapOut[0])} ${fmt(rStrapOut[1])}`,
    `Q ${fmt(rArmpit[0])} ${fmt(rArmpit[1])}, ${fmt(rWaist[0])} ${fmt(rWaist[1])}`,
    `L ${fmt(rHem[0])} ${fmt(rHem[1])}`,
    `L ${fmt(lHem[0])} ${fmt(lHem[1])}`,
    `L ${fmt(lWaist[0])} ${fmt(lWaist[1])}`,
    `Q ${fmt(lArmpit[0])} ${fmt(lArmpit[1])}, ${fmt(lStrapOut[0])} ${fmt(lStrapOut[1])}`,
    'Z',
  ].join(' ');

  // Compression athletic shorts
  const lLegOut = pt(-0.34, -(hHalf * 1.15));
  const rLegOut = pt(-0.34, hHalf * 1.15);
  const lLegIn = pt(-0.34, -(hHalf * 0.14));
  const rLegIn = pt(-0.34, hHalf * 0.14);
  const shortsPath = [
    `M ${fmt(lHem[0])} ${fmt(lHem[1])}`,
    `L ${fmt(rHem[0])} ${fmt(rHem[1])}`,
    `L ${fmt(rPelvis[0])} ${fmt(rPelvis[1])}`,
    `L ${fmt(rLegOut[0])} ${fmt(rLegOut[1])}`,
    `L ${fmt(rLegIn[0])} ${fmt(rLegIn[1])}`,
    `L ${fmt(crotch[0])} ${fmt(crotch[1])}`,
    `L ${fmt(lLegIn[0])} ${fmt(lLegIn[1])}`,
    `L ${fmt(lLegOut[0])} ${fmt(lLegOut[1])}`,
    `L ${fmt(lPelvis[0])} ${fmt(lPelvis[1])}`,
    'Z',
  ].join(' ');

  return {
    torsoPath,
    tankPath,
    shortsPath,
    landmarks: {
      chest: pt(0.75, 0),
      core: pt(0.38, 0),
      traps: pt(1.04, 0),
    },
  };
}

/**
 * Builds minimalist MuscleWiki-Pro athletic head & hair contour (NO cartoon facial features).
 * Returns SVG transform group coordinates + crisp cranium, jaw, and sleek hair cap paths.
 */
export function buildHeadContours(headCenter, neckBase, facingDir = 1, isFront = false) {
  const angle = isFront
    ? 0
    : deg(Math.atan2(headCenter[1] - neckBase[1], headCenter[0] - neckBase[0]) + Math.PI / 2);

  if (isFront) {
    // Clean symmetrical athletic silhouette centered at (0, 0)
    return {
      transform: `translate(${fmt(headCenter[0])}, ${fmt(headCenter[1])}) rotate(${fmt(angle)})`,
      skullPath:
        'M -7.6 -1.5 C -7.8 -7.8, -4.6 -10.5, 0 -10.5 C 4.6 -10.5, 7.8 -7.8, 7.6 -1.5 C 7.3 4.2, 4.4 8.6, 0 9.4 C -4.4 8.6, -7.3 4.2, -7.6 -1.5 Z',
      hairPath:
        'M -7.9 -2.2 C -8.3 -8.5, -4.8 -11.4, 0 -11.4 C 5.2 -11.4, 8.4 -8.4, 7.9 -2.0 C 6.4 -5.4, 3.6 -6.8, 0 -6.8 C -3.6 -6.8, -6.5 -5.4, -7.9 -2.2 Z',
      rimPath: 'M -6.2 -7.4 C -3.2 -9.8, 3.2 -9.8, 6.2 -7.4',
    };
  }

  // Modern side/3-4 athletic head silhouette (faces +X when facingDir = 1, mirrored when -1)
  const sx = facingDir >= 0 ? 1 : -1;
  return {
    transform: `translate(${fmt(headCenter[0])}, ${fmt(headCenter[1])}) rotate(${fmt(angle)}) scale(${sx}, 1)`,
    skullPath:
      'M -6.8 -3.0 C -7.4 -8.4, -3.2 -10.8, 2.2 -10.2 C 6.8 -9.6, 8.4 -5.8, 8.2 -1.2 C 8.4 1.6, 8.2 4.8, 6.2 7.2 C 4.4 9.0, 1.0 9.2, -2.2 8.2 C -5.8 7.0, -7.4 2.4, -6.8 -3.0 Z',
    hairPath:
      'M -7.3 -2.0 C -8.4 -8.6, -3.4 -11.6, 2.8 -10.9 C 6.4 -10.5, 8.6 -8.0, 8.5 -5.2 C 6.0 -6.8, 2.5 -7.0, -0.5 -5.8 C -3.2 -4.6, -4.4 -1.4, -4.8 3.6 C -6.8 2.4, -7.6 0.2, -7.3 -2.0 Z',
    rimPath: 'M 2.4 -9.8 C 6.4 -9.0, 8.0 -5.6, 7.8 -1.2 C 7.9 2.4, 7.2 5.2, 5.4 6.8',
  };
}

/**
 * Crisp sculpted athletic trainer/sneaker silhouette anchored at ankle.
 */
export function buildSneakerGeometry(ankle, angleDeg = 0, facingDir = 1, scale = 1) {
  const sx = (facingDir >= 0 ? 1 : -1) * scale;
  return {
    transform: `translate(${fmt(ankle[0])}, ${fmt(ankle[1])}) rotate(${fmt(angleDeg)}) scale(${fmt(sx)}, ${fmt(scale)})`,
    upperPath:
      'M -5.4 -2.2 L 2.2 -2.6 C 5.8 -1.4, 9.6 -0.2, 11.4 1.6 C 12.2 2.4, 11.8 4.2, 10.2 4.4 L -5.2 4.4 C -6.6 4.2, -6.8 1.2, -5.4 -2.2 Z',
    solePath: 'M -6.2 3.2 L 11.4 3.2 C 11.6 4.6, 10.6 5.2, 9.6 5.2 L -5.4 5.2 C -6.4 5.2, -6.6 4.2, -6.2 3.2 Z',
  };
}

/**
 * Sculpted gripping/planted athletic hand anchored at wrist.
 * style: 'flat' (floor pushup/plank/handstand) | 'fist' (gripping dumbbell) | 'open' (relaxed)
 */
export function buildHandGeometry(wrist, angleDeg = 0, style = 'fist', facingDir = 1) {
  const sx = facingDir >= 0 ? 1 : -1;
  if (style === 'flat') {
    return {
      transform: `translate(${fmt(wrist[0])}, ${fmt(wrist[1])}) rotate(${fmt(angleDeg)}) scale(${sx}, 1)`,
      path: 'M -3.5 -1.4 L 2.2 -1.6 C 5.8 -1.0, 9.4 0.2, 10.4 1.8 C 10.8 2.6, 9.8 3.2, 8.2 3.2 L -3.6 3.2 C -4.6 3.0, -4.6 0.4, -3.5 -1.4 Z',
    };
  }
  if (style === 'open') {
    return {
      transform: `translate(${fmt(wrist[0])}, ${fmt(wrist[1])}) rotate(${fmt(angleDeg)}) scale(${sx}, 1)`,
      path: 'M -2.6 -2.2 C 1.2 -2.6, 5.4 -1.6, 6.8 0.4 C 7.2 1.6, 5.2 2.8, 1.8 2.8 L -2.8 2.2 Z',
    };
  }
  // 'fist' — compact wrapped dumbbell grip
  return {
    transform: `translate(${fmt(wrist[0])}, ${fmt(wrist[1])}) rotate(${fmt(angleDeg)}) scale(${sx}, 1)`,
    path: 'M -3.6 -3.0 C 0.2 -3.8, 3.8 -2.8, 4.2 0 C 4.0 2.8, 0.8 3.8, -3.2 3.0 C -4.2 1.4, -4.2 -1.4, -3.6 -3.0 Z',
  };
}
