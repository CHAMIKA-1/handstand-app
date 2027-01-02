/**
 * Pro 2D Illustrated Anatomical Biomechanics Engine (Zero Dependencies)
 * - Exact Law-of-Cosines 2-Bone Analytical Inverse Kinematics (`solveTwoBoneIK`)
 * - 4-Phase Realistic Human Rep Tempo Physics (`evaluateHumanTempo`) with Level 3+ `slowTempo`
 * - Seamless 2D Illustrated Anatomical Path Builders (continuous limbs, zero robotic joint seams)
 * - Sculpted Muscle-Fiber Overlay Path Shapes (crisp anatomical zones, zero blurry blotches)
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

/* ==================== V3 BIOMECHANICAL REP TEMPO ENGINE ==================== */

/**
 * V8.5 Authentic Human Biomechanical Rep Phase Curve.
 * Replaces uniform linear/sine loops with real gym cadence:
 *  - Concentric Effort (~28%): crisp power acceleration (cubic ease-out)
 *  - Peak Contraction (~14%): authentic micro-pause (~0.4s) + organic 0.3px stabilization shimmer
 *  - Controlled Eccentric (~46%): smooth slow lowering (cubic ease-in-out)
 *  - Bottom Reset (~12%): brief natural reset & inhale
 *  - Isometric Hold: serene 3.2s breathing cycle + organic 0.6–1.2px balance micro-corrections
 */
export function computeBiomechanicalPhase(rawT, mode = 'concentric-first', slowTempo = false) {
  const p = ((rawT % 1) + 1) % 1;

  if (mode === 'isometric-hold') {
    const breathWave = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
    const sway =
      Math.sin(p * Math.PI * 2) * 0.72 +
      Math.sin(p * Math.PI * 4 + 0.65) * 0.28;
    const shimmer = Math.sin(p * Math.PI * 6) * 0.25;
    const intensity = clamp(0.58 + 0.34 * (0.5 + 0.5 * Math.sin(p * Math.PI * 2 - 0.35)), 0.54, 0.94);

    return {
      progress: breathWave,
      phaseName: 'hold',
      intensity,
      shimmer,
      sway,
      breath: breathWave,
      inertia: Math.cos(p * Math.PI * 2) * 0.3,
      isPeak: p >= 0.32 && p < 0.68,
    };
  }

  if (mode === 'eccentric-first') {
    // 46% controlled eccentric -> 14% peak tension pause -> 28% concentric drive -> 12% reset
    const eccEnd = slowTempo ? 0.50 : 0.46;
    const peakEnd = slowTempo ? 0.64 : 0.60;
    const conEnd = slowTempo ? 0.90 : 0.88;

    if (p < eccEnd) {
      const u = p / eccEnd;
      const eased = easeInOutCubic(u);
      const vel = Math.sin(u * Math.PI);
      return {
        progress: eased,
        phaseName: 'eccentric',
        intensity: lerp(0.22, 0.86, easeInOutSine(u)),
        shimmer: 0,
        sway: 0,
        breath: lerp(0.92, 0.28, u),
        inertia: -vel * 0.62,
        isPeak: false,
      };
    }

    if (p < peakEnd) {
      const u = (p - eccEnd) / (peakEnd - eccEnd);
      const shimmer = Math.sin(u * Math.PI * 3) * 0.3;
      return {
        progress: clamp(1 + shimmer * 0.03, 0, 1.015),
        phaseName: 'peak',
        intensity: lerp(0.93, 1.0, Math.sin(u * Math.PI)),
        shimmer,
        sway: 0,
        breath: 0.24,
        inertia: 0,
        isPeak: true,
      };
    }

    if (p < conEnd) {
      const u = (p - peakEnd) / (conEnd - peakEnd);
      const eased = 1 - easeOutCubic(u);
      const vel = Math.sin(u * Math.PI);
      return {
        progress: eased,
        phaseName: 'concentric',
        intensity: lerp(1.0, 0.56, easeInOutSine(u)),
        shimmer: 0,
        sway: 0,
        breath: lerp(0.24, 0.72, u),
        inertia: vel * 0.88,
        isPeak: u < 0.3,
      };
    }

    const u = (p - conEnd) / (1 - conEnd);
    return {
      progress: 0,
      phaseName: 'reset',
      intensity: lerp(0.32, 0.14, easeInOutSine(u)),
      shimmer: 0,
      sway: 0,
      breath: lerp(0.72, 0.96, Math.sin(u * Math.PI * 0.5)),
      inertia: 0,
      isPeak: false,
    };
  }

  // Default: 'concentric-first'
  // 28% concentric power -> 14% peak squeeze -> 46% controlled eccentric -> 12% bottom reset
  const conEnd = slowTempo ? 0.25 : 0.28;
  const peakEnd = slowTempo ? 0.39 : 0.42;
  const eccEnd = slowTempo ? 0.90 : 0.88;

  if (p < conEnd) {
    const u = p / conEnd;
    const eased = easeOutCubic(u);
    const vel = Math.sin(u * Math.PI);
    return {
      progress: eased,
      phaseName: 'concentric',
      intensity: lerp(0.24, 0.96, easeOutCubic(u)),
      shimmer: 0,
      sway: 0,
      breath: lerp(0.76, 0.24, u),
      inertia: -vel * 0.88,
      isPeak: u > 0.76,
    };
  }

  if (p < peakEnd) {
    const u = (p - conEnd) / (peakEnd - conEnd);
    const shimmer = Math.sin(u * Math.PI * 3) * 0.3;
    return {
      progress: clamp(1 + shimmer * 0.025, 0, 1.012),
      phaseName: 'peak',
      intensity: lerp(0.95, 1.0, Math.sin(u * Math.PI)),
      shimmer,
      sway: 0,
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
      progress: eased,
      phaseName: 'eccentric',
      intensity: lerp(0.84, 0.22, easeInOutSine(u)),
      shimmer: 0,
      sway: 0,
      breath: lerp(0.24, 0.86, u),
      inertia: vel * 0.62,
      isPeak: false,
    };
  }

  const u = (p - eccEnd) / (1 - eccEnd);
  return {
    progress: 0,
    phaseName: 'reset',
    intensity: lerp(0.22, 0.14, easeInOutSine(u)),
    shimmer: 0,
    sway: 0,
    breath: lerp(0.86, 0.96, Math.sin(u * Math.PI * 0.5)),
    inertia: 0,
    isPeak: false,
  };
}

export function evaluateHumanTempo(tNormalized, tempoProfile = {}, slowTempo = false) {
  const p = ((tNormalized % 1) + 1) % 1;
  const mode = tempoProfile.mode || 'concentric-first';
  const labels = tempoProfile.labels || {};
  const bio = computeBiomechanicalPhase(p, mode, slowTempo);

  let phaseLabel = labels.hold || 'HOLD STEADY';
  let phaseKind = 'active';

  if (bio.phaseName === 'hold') {
    if (p < 0.35) phaseLabel = labels.engage || 'BRACE & PUSH TALL';
    else if (p < 0.7) phaseLabel = labels.peak || 'LOCK LINE';
    else phaseLabel = labels.breathe || 'CONTROLLED BREATH';
    phaseKind = bio.isPeak ? 'peak' : 'active';
  } else if (bio.phaseName === 'concentric') {
    phaseLabel = labels.concentric || 'DRIVE';
    phaseKind = 'active';
  } else if (bio.phaseName === 'peak') {
    phaseLabel = slowTempo
      ? `1s ${labels.peak || 'SQUEEZE'}`
      : labels.peak || 'PEAK SQUEEZE';
    phaseKind = 'peak';
  } else if (bio.phaseName === 'eccentric') {
    phaseLabel = slowTempo
      ? `3s ${labels.eccentric || 'LOWER'}`
      : labels.eccentric || 'CONTROLLED LOWER';
    phaseKind = 'return';
  } else {
    phaseLabel = labels.reset || 'PAUSE & RESET';
    phaseKind = 'return';
  }

  return {
    rawProgress: p,
    repProgress: bio.progress,
    phase: bio.phaseName,
    phaseName: bio.phaseName,
    phaseKind,
    phaseLabel,
    muscleActivation: bio.intensity,
    intensity: bio.intensity,
    shimmer: bio.shimmer,
    breath: bio.breath,
    sway: bio.sway,
    inertia: bio.inertia,
    isPeak: bio.isPeak,
  };
}

/* =================== SEAMLESS 2D ILLUSTRATED ANATOMY ======================= */

/**
 * Builds a smooth tapered anatomical segment with organic muscle bellies
 * and rounded joint caps designed to blend seamlessly with zero black seam lines.
 */
export function buildSculptedSegmentPath(a, b, rStart, rEnd, opts = {}) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return '';

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const bulgePos = opts.bulgePos ?? 0.38;
  const bulgeA = opts.bulgeA ?? 1.4;
  const bulgeB = opts.bulgeB ?? 0.9;
  const taperT = opts.taperT ?? 0.78;
  const capStart = opts.capStart ?? 0.82;
  const capEnd = opts.capEnd ?? 0.82;

  const sA = [a[0] + nx * rStart, a[1] + ny * rStart];
  const sB = [a[0] - nx * rStart, a[1] - ny * rStart];
  const eA = [b[0] + nx * rEnd, b[1] + ny * rEnd];
  const eB = [b[0] - nx * rEnd, b[1] - ny * rEnd];

  const midR = lerp(rStart, rEnd, bulgePos);
  const c1A = [
    a[0] + ux * (len * bulgePos) + nx * (midR + bulgeA),
    a[1] + uy * (len * bulgePos) + ny * (midR + bulgeA),
  ];
  const c2A = [
    a[0] + ux * (len * taperT) + nx * (lerp(rStart, rEnd, taperT) + bulgeA * 0.18),
    a[1] + uy * (len * taperT) + ny * (lerp(rStart, rEnd, taperT) + bulgeA * 0.18),
  ];

  const c1B = [
    a[0] + ux * (len * bulgePos) - nx * (midR + bulgeB),
    a[1] + uy * (len * bulgePos) - ny * (midR + bulgeB),
  ];
  const c2B = [
    a[0] + ux * (len * taperT) - nx * (lerp(rStart, rEnd, taperT) + bulgeB * 0.18),
    a[1] + uy * (len * taperT) - ny * (lerp(rStart, rEnd, taperT) + bulgeB * 0.18),
  ];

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
 * V8.5 Pro Anatomical Tapered Limb Helper with Peak Flex Muscle Expansion (`flexBoost`).
 * Generates sculpted flat-vector upperArm, forearm, thigh, and calf silhouettes
 * with organic deltoid/bicep/quad/gastrocnemius tapering, seamless rounded joint overlaps,
 * and subtle +1.2px to +1.8px mid-belly swell during peak concentric contraction.
 */
export function buildTaperedLimbPath(a, b, limbType = 'upperArm', scale = 1, side = 1, flexBoost = 0) {
  const s = scale || 1;
  const flip = side < 0;
  const flex = clamp(Number(flexBoost) || 0, 0, 1.9) * s;

  if (limbType === 'thigh') {
    const bulgeA = (flip ? 1.55 : 2.35) * s + flex;
    const bulgeB = (flip ? 2.35 : 1.55) * s + flex * 0.55;
    return buildSculptedSegmentPath(a, b, 8.2 * s, 5.1 * s, {
      bulgePos: 0.36,
      bulgeA,
      bulgeB,
      taperT: 0.8,
      capStart: 0.9,
      capEnd: 0.88,
    });
  }

  if (limbType === 'calf') {
    const bulgeA = (flip ? 2.15 : 0.85) * s + flex * 0.85;
    const bulgeB = (flip ? 0.85 : 2.15) * s + flex * 0.85;
    return buildSculptedSegmentPath(a, b, 5.0 * s, 2.75 * s, {
      bulgePos: 0.3,
      bulgeA,
      bulgeB,
      taperT: 0.72,
      capStart: 0.86,
      capEnd: 0.78,
    });
  }

  if (limbType === 'forearm') {
    const bulgeA = (flip ? 0.85 : 1.25) * s + flex * 0.65;
    const bulgeB = (flip ? 1.25 : 0.85) * s + flex * 0.45;
    return buildSculptedSegmentPath(a, b, 4.05 * s, 2.55 * s, {
      bulgePos: 0.28,
      bulgeA,
      bulgeB,
      taperT: 0.74,
      capStart: 0.86,
      capEnd: 0.76,
    });
  }

  // Default: 'upperArm' (broader deltoid/bicep/tricep tapering cleanly to elbow)
  const bulgeA = (flip ? 1.15 : 1.65) * s + flex;
  const bulgeB = (flip ? 1.65 : 1.15) * s + flex * 0.75;
  return buildSculptedSegmentPath(a, b, 5.65 * s, 4.05 * s, {
    bulgePos: 0.38,
    bulgeA,
    bulgeB,
    taperT: 0.78,
    capStart: 0.9,
    capEnd: 0.86,
  });
}

/**
 * Builds a subtle inner anatomical contour line (e.g., quad sweep, bicep separation,
 * calf gastrocnemius curve) to give 2D illustrated depth without robotic joint outlines.
 */
export function buildInnerMuscleLine(a, b, rStart, rEnd, side = 1, bulge = 0.8, offsetRatio = 0.35) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 4) return '';
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy * side;
  const ny = ux * side;

  const s = [
    a[0] + ux * (len * 0.2) + nx * (rStart * offsetRatio),
    a[1] + uy * (len * 0.2) + ny * (rStart * offsetRatio),
  ];
  const m = [
    a[0] + ux * (len * 0.48) + nx * (lerp(rStart, rEnd, 0.48) * offsetRatio + bulge),
    a[1] + uy * (len * 0.48) + ny * (lerp(rStart, rEnd, 0.48) * offsetRatio + bulge),
  ];
  const e = [
    a[0] + ux * (len * 0.78) + nx * (rEnd * offsetRatio * 0.7),
    a[1] + uy * (len * 0.78) + ny * (rEnd * offsetRatio * 0.7),
  ];

  return `M ${fmt(s[0])} ${fmt(s[1])} Q ${fmt(m[0])} ${fmt(m[1])}, ${fmt(e[0])} ${fmt(e[1])}`;
}

/**
 * Builds a soft studio rim-light curve tracing the lit outer edge of a sculpted limb.
 */
export function buildLimbRimStroke(a, b, rStart, rEnd, side = 1, bulge = 1.1, bulgePos = 0.38) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 2) return '';
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy * side;
  const ny = ux * side;

  const s = [
    a[0] + ux * (len * 0.1) + nx * (rStart * 0.88),
    a[1] + uy * (len * 0.1) + ny * (rStart * 0.88),
  ];
  const e = [
    b[0] - ux * (len * 0.12) + nx * (rEnd * 0.88),
    b[1] - uy * (len * 0.12) + ny * (rEnd * 0.88),
  ];
  const midR = lerp(rStart, rEnd, bulgePos) * 0.88 + bulge * 0.8;
  const c1 = [
    a[0] + ux * (len * bulgePos) + nx * midR,
    a[1] + uy * (len * bulgePos) + ny * midR,
  ];
  const c2 = [
    a[0] + ux * (len * 0.74) + nx * (lerp(rStart, rEnd, 0.74) * 0.88),
    a[1] + uy * (len * 0.74) + ny * (lerp(rStart, rEnd, 0.74) * 0.88),
  ];

  return `M ${fmt(s[0])} ${fmt(s[1])} C ${fmt(c1[0])} ${fmt(c1[1])}, ${fmt(c2[0])} ${fmt(c2[1])}, ${fmt(e[0])} ${fmt(e[1])}`;
}

/**
 * Builds a seamless neck + trapezius bridge connecting the skull base smoothly
 * into the upper torso & shoulder line (eliminates floating lollipop neck).
 */
export function buildNeckTrapsPath(shoulder, head, scale = 1) {
  const dx = head[0] - shoulder[0];
  const dy = head[1] - shoulder[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const baseW = 6.8 * scale;
  const neckW = 4.2 * scale;

  const b1 = [shoulder[0] - ux * (3.5 * scale) + nx * baseW, shoulder[1] - uy * (3.5 * scale) + ny * baseW];
  const b2 = [shoulder[0] - ux * (3.5 * scale) - nx * baseW, shoulder[1] - uy * (3.5 * scale) - ny * baseW];
  const m1 = [shoulder[0] + ux * (len * 0.42) + nx * (neckW * 1.06), shoulder[1] + uy * (len * 0.42) + ny * (neckW * 1.06)];
  const m2 = [shoulder[0] + ux * (len * 0.42) - nx * (neckW * 1.06), shoulder[1] + uy * (len * 0.42) - ny * (neckW * 1.06)];
  const t1 = [head[0] - ux * (2.2 * scale) + nx * neckW, head[1] - uy * (2.2 * scale) + ny * neckW];
  const t2 = [head[0] - ux * (2.2 * scale) - nx * neckW, head[1] - uy * (2.2 * scale) - ny * neckW];

  return [
    `M ${fmt(b1[0])} ${fmt(b1[1])}`,
    `Q ${fmt(m1[0])} ${fmt(m1[1])}, ${fmt(t1[0])} ${fmt(t1[1])}`,
    `L ${fmt(t2[0])} ${fmt(t2[1])}`,
    `Q ${fmt(m2[0])} ${fmt(m2[1])}, ${fmt(b2[0])} ${fmt(b2[1])}`,
    'Z',
  ].join(' ');
}

/**
 * Builds sculpted Side / 3-4 Profile Athletic Torso + Compression Tank Top + Shorts.
 */
export function buildSideTorsoGeometry(shoulder, hip, chestDir = 1, breath = 0, scale = 1) {
  const dx = shoulder[0] - hip[0];
  const dy = shoulder[1] - hip[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const cx = -uy * chestDir;
  const cy = ux * chestDir;

  const s = scale;
  const breathExp = breath * 1.05 * s;
  const chestW = 10.6 * s + breathExp;
  const waistFront = 6.9 * s + breathExp * 0.3;
  const waistBack = 6.3 * s;
  const backUpperW = 9.3 * s;
  const gluteW = 9.6 * s;
  const hipFrontW = 7.4 * s;

  const pt = (t, fwd) => [
    hip[0] + ux * (len * t) + cx * fwd,
    hip[1] + uy * (len * t) + cy * fwd,
  ];

  const topFront = pt(1.04, 5.1 * s);
  const chestPeak = pt(0.76, chestW);
  const ribLower = pt(0.46, waistFront + 0.8 * s);
  const waistF = pt(0.24, waistFront);
  const pelvisF = pt(-0.04, hipFrontW);
  const pelvisBottom = pt(-0.14, 0.2 * s);
  const glutePeak = pt(-0.02, -gluteW);
  const lowBack = pt(0.28, -waistBack);
  const latPeak = pt(0.74, -backUpperW);
  const topBack = pt(1.03, -6.4 * s);
  const topCrown = pt(1.09, -0.5 * s);

  const torsoPath = [
    `M ${fmt(topFront[0])} ${fmt(topFront[1])}`,
    `C ${fmt(chestPeak[0])} ${fmt(chestPeak[1])}, ${fmt(ribLower[0])} ${fmt(ribLower[1])}, ${fmt(waistF[0])} ${fmt(waistF[1])}`,
    `L ${fmt(pelvisF[0])} ${fmt(pelvisF[1])}`,
    `Q ${fmt(pelvisBottom[0])} ${fmt(pelvisBottom[1])}, ${fmt(glutePeak[0])} ${fmt(glutePeak[1])}`,
    `C ${fmt(lowBack[0])} ${fmt(lowBack[1])}, ${fmt(latPeak[0])} ${fmt(latPeak[1])}, ${fmt(topBack[0])} ${fmt(topBack[1])}`,
    `Q ${fmt(topCrown[0])} ${fmt(topCrown[1])}, ${fmt(topFront[0])} ${fmt(topFront[1])}`,
    'Z',
  ].join(' ');

  const tankHemF = pt(0.14, waistFront + 0.4 * s);
  const tankHemB = pt(0.14, -(waistBack + 0.65 * s));
  const tankTopF = pt(1.0, 4.7 * s);
  const tankTopB = pt(0.99, -5.8 * s);
  const tankPath = [
    `M ${fmt(tankTopF[0])} ${fmt(tankTopF[1])}`,
    `C ${fmt(chestPeak[0])} ${fmt(chestPeak[1])}, ${fmt(ribLower[0])} ${fmt(ribLower[1])}, ${fmt(tankHemF[0])} ${fmt(tankHemF[1])}`,
    `L ${fmt(tankHemB[0])} ${fmt(tankHemB[1])}`,
    `C ${fmt(lowBack[0])} ${fmt(lowBack[1])}, ${fmt(latPeak[0])} ${fmt(latPeak[1])}, ${fmt(tankTopB[0])} ${fmt(tankTopB[1])}`,
    'Z',
  ].join(' ');

  // Subtle athletic tank rib side-contour shading
  const seamStart = pt(0.84, 0.8 * s);
  const seamMid = pt(0.5, -0.8 * s);
  const seamEnd = pt(0.14, -0.4 * s);
  const tankSeamPath = `M ${fmt(seamStart[0])} ${fmt(seamStart[1])} Q ${fmt(seamMid[0])} ${fmt(seamMid[1])}, ${fmt(seamEnd[0])} ${fmt(seamEnd[1])}`;

  const tankShadePath = [
    `M ${fmt(seamStart[0])} ${fmt(seamStart[1])}`,
    `Q ${fmt(seamMid[0])} ${fmt(seamMid[1])}, ${fmt(seamEnd[0])} ${fmt(seamEnd[1])}`,
    `L ${fmt(tankHemB[0])} ${fmt(tankHemB[1])}`,
    `C ${fmt(lowBack[0])} ${fmt(lowBack[1])}, ${fmt(latPeak[0])} ${fmt(latPeak[1])}, ${fmt(tankTopB[0])} ${fmt(tankTopB[1])}`,
    'Z',
  ].join(' ');

  // Generously fitted training shorts covering pelvis & upper hip cleanly (zero skin wedges)
  const shortTopF = pt(0.16, waistFront + 0.9 * s);
  const shortTopB = pt(0.16, -(waistBack + 1.15 * s));
  const shortPelvisF = pt(-0.04, hipFrontW + 1.1 * s);
  const shortGluteB = pt(-0.02, -(gluteW + 0.9 * s));
  const shortBotF = pt(-0.24, hipFrontW * 0.94);
  const shortBotB = pt(-0.24, -(gluteW * 0.94));
  const shortBottomMid = pt(-0.21, 0);
  const shortsPath = [
    `M ${fmt(shortTopF[0])} ${fmt(shortTopF[1])}`,
    `L ${fmt(shortPelvisF[0])} ${fmt(shortPelvisF[1])}`,
    `L ${fmt(shortBotF[0])} ${fmt(shortBotF[1])}`,
    `Q ${fmt(shortBottomMid[0])} ${fmt(shortBottomMid[1])}, ${fmt(shortBotB[0])} ${fmt(shortBotB[1])}`,
    `L ${fmt(shortGluteB[0])} ${fmt(shortGluteB[1])}`,
    `L ${fmt(shortTopB[0])} ${fmt(shortTopB[1])}`,
    'Z',
  ].join(' ');

  const rimPath = [
    `M ${fmt(topFront[0])} ${fmt(topFront[1])}`,
    `C ${fmt(chestPeak[0])} ${fmt(chestPeak[1])}, ${fmt(ribLower[0])} ${fmt(ribLower[1])}, ${fmt(waistF[0])} ${fmt(waistF[1])}`,
  ].join(' ');

  return {
    torsoPath,
    tankPath,
    tankSeamPath,
    tankShadePath,
    shortsPath,
    rimPath,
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
  const rx = -uy;
  const ry = ux;

  const sHalf = vecDist(lShoulder, rShoulder) * 0.5;
  const hHalf = vecDist(lHip, rHip) * 0.5;
  const chestExp = breath * 0.75;

  const pt = (t, lateral) => [
    midH[0] + ux * (len * t) + rx * lateral,
    midH[1] + uy * (len * t) + ry * lateral,
  ];

  const lCollar = pt(1.07, -(sHalf * 0.44));
  const rCollar = pt(1.07, sHalf * 0.44);
  const lTrap = pt(1.0, -(sHalf + 2.4));
  const rTrap = pt(1.0, sHalf + 2.4);
  const lLat = pt(0.68, -(sHalf * 0.88 + chestExp));
  const rLat = pt(0.68, sHalf * 0.88 + chestExp);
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

  const neckDip = pt(0.86, 0);
  const lStrapOut = pt(1.01, -(sHalf * 0.72));
  const rStrapOut = pt(1.01, sHalf * 0.72);
  const lArmpit = pt(0.7, -(sHalf * 0.88 + chestExp));
  const rArmpit = pt(0.7, sHalf * 0.88 + chestExp);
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

  // Subtle side-contour tank shading along outer ribcage
  const lShadeIn = pt(0.55, -(sHalf * 0.52));
  const rShadeIn = pt(0.55, sHalf * 0.52);
  const tankSideShadeLeft = `M ${fmt(lStrapOut[0])} ${fmt(lStrapOut[1])} Q ${fmt(lArmpit[0])} ${fmt(lArmpit[1])}, ${fmt(lWaist[0])} ${fmt(lWaist[1])} L ${fmt(lHem[0])} ${fmt(lHem[1])} L ${fmt(pt(0.12, -(hHalf * 0.62))[0])} ${fmt(pt(0.12, -(hHalf * 0.62))[1])} Q ${fmt(lShadeIn[0])} ${fmt(lShadeIn[1])}, ${fmt(lStrapOut[0])} ${fmt(lStrapOut[1])} Z`;
  const tankSideShadeRight = `M ${fmt(rStrapOut[0])} ${fmt(rStrapOut[1])} Q ${fmt(rArmpit[0])} ${fmt(rArmpit[1])}, ${fmt(rWaist[0])} ${fmt(rWaist[1])} L ${fmt(rHem[0])} ${fmt(rHem[1])} L ${fmt(pt(0.12, hHalf * 0.62)[0])} ${fmt(pt(0.12, hHalf * 0.62)[1])} Q ${fmt(rShadeIn[0])} ${fmt(rShadeIn[1])}, ${fmt(rStrapOut[0])} ${fmt(rStrapOut[1])} Z`;

  // Collarbone & sternum illustrated linework
  const lClavA = pt(0.97, -(sHalf * 0.54));
  const lClavB = pt(0.93, -3);
  const rClavA = pt(0.97, sHalf * 0.54);
  const rClavB = pt(0.93, 3);
  const claviclePath = `M ${fmt(lClavA[0])} ${fmt(lClavA[1])} Q ${fmt((lClavA[0] + lClavB[0]) * 0.5)} ${fmt(lClavA[1] + 1.5)}, ${fmt(lClavB[0])} ${fmt(lClavB[1])} M ${fmt(rClavA[0])} ${fmt(rClavA[1])} Q ${fmt((rClavA[0] + rClavB[0]) * 0.5)} ${fmt(rClavA[1] + 1.5)}, ${fmt(rClavB[0])} ${fmt(rClavB[1])}`;

  // Neatly fitted charcoal training shorts covering entire hip/pelvis & upper thighs (ZERO protruding skin wedges, including Pull-ups)
  const lShortWaist = pt(0.16, -(hHalf * 1.18));
  const rShortWaist = pt(0.16, hHalf * 1.18);
  const lShortHip = pt(-0.04, -(hHalf * 1.52));
  const rShortHip = pt(-0.04, hHalf * 1.52);
  const lLegOut = pt(-0.38, -(hHalf * 1.48));
  const rLegOut = pt(-0.38, hHalf * 1.48);
  const lLegIn = pt(-0.38, -(hHalf * 0.1));
  const rLegIn = pt(-0.38, hHalf * 0.1);
  const shortsPath = [
    `M ${fmt(lShortWaist[0])} ${fmt(lShortWaist[1])}`,
    `L ${fmt(rShortWaist[0])} ${fmt(rShortWaist[1])}`,
    `Q ${fmt(rShortHip[0])} ${fmt(rShortHip[1])}, ${fmt(rLegOut[0])} ${fmt(rLegOut[1])}`,
    `L ${fmt(rLegIn[0])} ${fmt(rLegIn[1])}`,
    `L ${fmt(crotch[0])} ${fmt(crotch[1])}`,
    `L ${fmt(lLegIn[0])} ${fmt(lLegIn[1])}`,
    `L ${fmt(lLegOut[0])} ${fmt(lLegOut[1])}`,
    `Q ${fmt(lShortHip[0])} ${fmt(lShortHip[1])}, ${fmt(lShortWaist[0])} ${fmt(lShortWaist[1])}`,
    'Z',
  ].join(' ');

  return {
    torsoPath,
    tankPath,
    tankSideShadeLeft,
    tankSideShadeRight,
    shortsPath,
    claviclePath,
  };
}

/**
 * Minimalist Modern Illustrated Head & Hair Silhouette with natural gaze pitch tracking.
 */
export function buildHeadContours(
  headCenter,
  neckBase,
  facingDir = 1,
  isFront = false,
  scale = 1,
  extraPitchDeg = 0
) {
  const baseAngle = isFront
    ? 0
    : deg(Math.atan2(headCenter[1] - neckBase[1], headCenter[0] - neckBase[0]) + Math.PI / 2);
  const angle = baseAngle + (Number(extraPitchDeg) || 0);

  if (isFront) {
    return {
      transform: `translate(${fmt(headCenter[0])}, ${fmt(headCenter[1])}) rotate(${fmt(angle)}) scale(${fmt(scale)})`,
      skullPath:
        'M -7.4 -1.4 C -7.6 -7.6, -4.5 -10.3, 0 -10.3 C 4.5 -10.3, 7.6 -7.6, 7.4 -1.4 C 7.1 4.1, 4.3 8.5, 0 9.3 C -4.3 8.5, -7.1 4.1, -7.4 -1.4 Z',
      hairPath:
        'M -7.8 -2.1 C -8.2 -8.4, -4.7 -11.3, 0 -11.3 C 5.1 -11.3, 8.3 -8.3, 7.8 -1.9 C 6.3 -5.3, 3.5 -6.7, 0 -6.7 C -3.5 -6.7, -6.4 -5.3, -7.8 -2.1 Z',
      jawShadePath: 'M -4.2 5.4 Q 0 8.5, 4.2 5.4',
      rimPath: 'M -5.8 -7.2 C -2.8 -9.5, 2.8 -9.5, 5.8 -7.2',
    };
  }

  const sx = (facingDir >= 0 ? 1 : -1) * scale;
  return {
    transform: `translate(${fmt(headCenter[0])}, ${fmt(headCenter[1])}) rotate(${fmt(angle)}) scale(${fmt(sx)}, ${fmt(scale)})`,
    skullPath:
      'M -6.6 -2.8 C -7.2 -8.2, -3.1 -10.5, 2.1 -10.0 C 6.6 -9.4, 8.2 -5.6, 8.0 -1.2 C 8.2 1.6, 8.0 4.6, 6.0 7.0 C 4.2 8.8, 0.9 9.0, -2.2 8.0 C -5.6 6.8, -7.2 2.4, -6.6 -2.8 Z',
    hairPath:
      'M -7.1 -1.9 C -8.2 -8.5, -3.3 -11.4, 2.7 -10.7 C 6.2 -10.3, 8.4 -7.8, 8.3 -5.1 C 5.8 -6.6, 2.4 -6.8, -0.5 -5.6 C -3.1 -4.4, -4.3 -1.4, -4.7 3.5 C -6.6 2.3, -7.4 0.1, -7.1 -1.9 Z',
    jawShadePath: 'M -1.5 6.4 Q 3.2 7.8, 5.8 5.2',
    rimPath: 'M 2.4 -9.5 C 6.2 -8.7, 7.8 -5.4, 7.6 -1.2 C 7.7 2.2, 7.0 5.0, 5.2 6.6',
  };
}

/**
 * Crisp sculpted athletic trainer/sneaker silhouette anchored at ankle.
 * Features charcoal upper, clean #F8FAFC midsole, and modern #2563EB accent stripe.
 */
export function buildSneakerGeometry(ankle, angleDeg = 0, facingDir = 1, scale = 1) {
  const sx = (facingDir >= 0 ? 1 : -1) * scale;
  return {
    transform: `translate(${fmt(ankle[0])}, ${fmt(ankle[1])}) rotate(${fmt(angleDeg)}) scale(${fmt(sx)}, ${fmt(scale)})`,
    upperPath:
      'M -5.2 -2.1 L 2.2 -2.4 C 5.6 -1.2, 9.2 -0.1, 11.1 1.6 C 11.8 2.4, 11.4 4.1, 9.8 4.3 L -5.0 4.3 C -6.4 4.1, -6.6 1.2, -5.2 -2.1 Z',
    solePath: 'M -6.0 3.0 L 11.1 3.0 C 11.3 4.5, 10.3 5.2, 9.2 5.2 L -5.2 5.2 C -6.2 5.2, -6.4 4.1, -6.0 3.0 Z',
    accentPath: 'M -2.6 1.9 Q 2.2 1.1, 7.6 2.1',
  };
}

/**
 * Sculpted gripping/planted athletic hand anchored at wrist.
 * Includes clean flat-palm finger spread contour for floor handstands/push-ups/planks.
 */
export function buildHandGeometry(wrist, angleDeg = 0, style = 'fist', facingDir = 1, scale = 1) {
  const sx = (facingDir >= 0 ? 1 : -1) * scale;
  if (style === 'flat') {
    return {
      transform: `translate(${fmt(wrist[0])}, ${fmt(wrist[1])}) rotate(${fmt(angleDeg)}) scale(${fmt(sx)}, ${fmt(scale)})`,
      path: 'M -3.5 -1.4 L 2.2 -1.5 C 5.8 -1.0, 9.2 0.2, 10.4 1.7 C 10.8 2.5, 9.8 3.1, 8.1 3.1 L -3.6 3.1 C -4.5 2.9, -4.5 0.4, -3.5 -1.4 Z',
      fingerDetailPath: 'M 2.8 1.6 L 8.2 2.2 M 4.4 0.5 L 9.0 1.4',
      isFlatPalm: true,
    };
  }
  if (style === 'open') {
    return {
      transform: `translate(${fmt(wrist[0])}, ${fmt(wrist[1])}) rotate(${fmt(angleDeg)}) scale(${fmt(sx)}, ${fmt(scale)})`,
      path: 'M -2.5 -2.1 C 1.1 -2.5, 5.2 -1.5, 6.5 0.4 C 6.9 1.5, 5.0 2.7, 1.7 2.7 L -2.7 2.1 Z',
      isFlatPalm: false,
    };
  }
  return {
    transform: `translate(${fmt(wrist[0])}, ${fmt(wrist[1])}) rotate(${fmt(angleDeg)}) scale(${fmt(sx)}, ${fmt(scale)})`,
    path: 'M -3.4 -2.8 C 0.2 -3.6, 3.6 -2.6, 4.0 0 C 3.8 2.6, 0.8 3.6, -3.0 2.8 C -4.0 1.3, -4.0 -1.3, -3.4 -2.8 Z',
    isFlatPalm: false,
  };
}

/**
 * Generates crisp, sculpted anatomical muscle-zone paths & fine striation lines
 * (replaces blurry radial red blotches with clean MuscleWiki-style illustrated highlights).
 */
export function buildAnatomicalMuscleShape(id, rx = 10, ry = 6) {
  const x = rx;
  const y = ry;

  if (id === 'chest') {
    // Fan-shaped pectoral contour
    return {
      path: `M ${fmt(-x * 0.92)} ${fmt(-y * 0.45)} C ${fmt(-x * 0.3)} ${fmt(-y * 1.05)}, ${fmt(x * 0.55)} ${fmt(-y * 0.95)}, ${fmt(x * 0.95)} ${fmt(-y * 0.12)} C ${fmt(x * 0.88)} ${fmt(y * 0.82)}, ${fmt(x * 0.05)} ${fmt(y * 1.02)}, ${fmt(-x * 0.78)} ${fmt(y * 0.62)} Q ${fmt(-x * 1.05)} ${fmt(y * 0.12)}, ${fmt(-x * 0.92)} ${fmt(-y * 0.45)} Z`,
      fibers: [
        `M ${fmt(-x * 0.65)} ${fmt(-y * 0.18)} Q 0 ${fmt(-y * 0.32)}, ${fmt(x * 0.65)} ${fmt(-y * 0.08)}`,
        `M ${fmt(-x * 0.62)} ${fmt(y * 0.22)} Q 0 ${fmt(y * 0.28)}, ${fmt(x * 0.62)} ${fmt(y * 0.22)}`,
      ],
    };
  }

  if (id === 'front_delts' || id === 'side_delts' || id === 'rear_delts') {
    // Teardrop deltoid cap
    return {
      path: `M 0 ${fmt(-y)} C ${fmt(x * 0.85)} ${fmt(-y * 0.92)}, ${fmt(x * 1.02)} ${fmt(-y * 0.05)}, ${fmt(x * 0.62)} ${fmt(y * 0.78)} Q 0 ${fmt(y * 1.12)}, ${fmt(-x * 0.62)} ${fmt(y * 0.78)} C ${fmt(-x * 1.02)} ${fmt(-y * 0.05)}, ${fmt(-x * 0.85)} ${fmt(-y * 0.92)}, 0 ${fmt(-y)} Z`,
      fibers: [
        `M ${fmt(-x * 0.35)} ${fmt(-y * 0.52)} Q ${fmt(-x * 0.18)} 0, 0 ${fmt(y * 0.68)}`,
        `M ${fmt(x * 0.35)} ${fmt(-y * 0.52)} Q ${fmt(x * 0.18)} 0, 0 ${fmt(y * 0.68)}`,
      ],
    };
  }

  if (id === 'core') {
    // Tapered sculpted abdominal wall with clean segment hints
    return {
      path: `M ${fmt(-x * 0.92)} ${fmt(-y * 0.62)} Q 0 ${fmt(-y * 1.02)}, ${fmt(x * 0.92)} ${fmt(-y * 0.62)} Q ${fmt(x * 1.04)} 0, ${fmt(x * 0.86)} ${fmt(y * 0.66)} Q 0 ${fmt(y * 0.98)}, ${fmt(-x * 0.86)} ${fmt(y * 0.66)} Q ${fmt(-x * 1.04)} 0, ${fmt(-x * 0.92)} ${fmt(-y * 0.62)} Z`,
      fibers: [
        `M ${fmt(-x * 0.5)} 0 L ${fmt(x * 0.5)} 0`,
        `M ${fmt(-x * 0.28)} ${fmt(-y * 0.52)} L ${fmt(-x * 0.28)} ${fmt(y * 0.52)}`,
        `M ${fmt(x * 0.28)} ${fmt(-y * 0.52)} L ${fmt(x * 0.28)} ${fmt(y * 0.52)}`,
      ],
    };
  }

  // Default sculpted spindle (quads, glutes, triceps, biceps, forearms, upper_back)
  return {
    path: `M ${fmt(-x)} 0 C ${fmt(-x * 0.72)} ${fmt(-y * 0.96)}, ${fmt(x * 0.58)} ${fmt(-y * 0.98)}, ${fmt(x)} 0 C ${fmt(x * 0.58)} ${fmt(y * 0.98)}, ${fmt(-x * 0.72)} ${fmt(y * 0.96)}, ${fmt(-x)} 0 Z`,
    fibers: [
      `M ${fmt(-x * 0.65)} ${fmt(-y * 0.14)} Q 0 ${fmt(-y * 0.28)}, ${fmt(x * 0.62)} ${fmt(-y * 0.08)}`,
      `M ${fmt(-x * 0.65)} ${fmt(y * 0.16)} Q 0 ${fmt(y * 0.28)}, ${fmt(x * 0.62)} ${fmt(y * 0.12)}`,
    ],
  };
}
