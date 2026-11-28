/**
 * Pure geometric utilities for rendering an articulated athletic silhouette,
 * muscle highlight anchors, and form-alignment guides.
 */

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpPt(ptA, ptB, t) {
  return [lerp(ptA[0], ptB[0], t), lerp(ptA[1], ptB[1], t)];
}

export function interpolatePose(frameA, frameB, t, floorY = 126) {
  const keys = ['head', 'shoulder', 'elbow', 'hand', 'hip', 'knee', 'foot'];
  const pose = {};
  for (const k of keys) {
    const ptA = frameA[k] || [130, 75];
    const ptB = frameB[k] || ptA;
    pose[k] = lerpPt(ptA, ptB, t);
  }

  // Subtle depth perspective offset for far-side (back) limbs unless explicitly keyframed
  const offset = (pt, dx, dy) => [pt[0] + dx, Math.min(floorY, pt[1] + dy)];
  const backKeys = [
    ['backElbow', 'elbow', 4.5, -2.5],
    ['backHand', 'hand', 4.5, -1.5],
    ['backKnee', 'knee', 5, -2.5],
    ['backFoot', 'foot', 5.5, -1.5],
  ];

  for (const [bk, fk, dx, dy] of backKeys) {
    const ptA = frameA[bk] || offset(pose[fk], dx, dy);
    const ptB = frameB[bk] || offset(pose[fk], dx, dy);
    pose[bk] = lerpPt(ptA, ptB, t);
  }

  return pose;
}

export function buildTaperedLimbPath(ptA, ptB, rA, rB, midBulge = 0.8) {
  const [x1, y1] = ptA;
  const [x2, y2] = ptB;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const nx = -ty;
  const ny = tx;

  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5;
  const rMid = (rA + rB) * 0.5 + midBulge;

  const aL = [x1 + nx * rA, y1 + ny * rA];
  const mL = [mx + nx * rMid, my + ny * rMid];
  const bL = [x2 + nx * rB, y2 + ny * rB];
  const bTip = [x2 + tx * rB, y2 + ty * rB];
  const bR = [x2 - nx * rB, y2 - ny * rB];
  const mR = [mx - nx * rMid, my - ny * rMid];
  const aR = [x1 - nx * rA, y1 - ny * rA];
  const aTip = [x1 - tx * rA, y1 - ty * rA];

  return [
    `M ${aL[0].toFixed(1)} ${aL[1].toFixed(1)}`,
    `Q ${mL[0].toFixed(1)} ${mL[1].toFixed(1)} ${bL[0].toFixed(1)} ${bL[1].toFixed(1)}`,
    `Q ${bTip[0].toFixed(1)} ${bTip[1].toFixed(1)} ${bR[0].toFixed(1)} ${bR[1].toFixed(1)}`,
    `Q ${mR[0].toFixed(1)} ${mR[1].toFixed(1)} ${aR[0].toFixed(1)} ${aR[1].toFixed(1)}`,
    `Q ${aTip[0].toFixed(1)} ${aTip[1].toFixed(1)} ${aL[0].toFixed(1)} ${aL[1].toFixed(1)} Z`,
  ].join(' ');
}

export function buildTorsoPath(shoulder, hip) {
  const [sx, sy] = shoulder;
  const [hx, hy] = hip;
  const dx = hx - sx;
  const dy = hy - sy;
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const nx = -ty;
  const ny = tx;

  const rS = 8.4;
  const rWaist = 5.4;
  const rH = 6.9;

  const wx = lerp(sx, hx, 0.58);
  const wy = lerp(sy, hy, 0.58);

  const sL = [sx + nx * rS, sy + ny * rS];
  const wL = [wx + nx * rWaist, wy + ny * rWaist];
  const hL = [hx + nx * rH, hy + ny * rH];
  const hTip = [hx + tx * (rH * 0.75), hy + ty * (rH * 0.75)];
  const hR = [hx - nx * rH, hy - ny * rH];
  const wR = [wx - nx * rWaist, wy - ny * rWaist];
  const sR = [sx - nx * rS, sy - ny * rS];
  const sTip = [sx - tx * (rS * 0.6), sy - ty * (rS * 0.6)];

  return [
    `M ${sL[0].toFixed(1)} ${sL[1].toFixed(1)}`,
    `Q ${wL[0].toFixed(1)} ${wL[1].toFixed(1)} ${hL[0].toFixed(1)} ${hL[1].toFixed(1)}`,
    `Q ${hTip[0].toFixed(1)} ${hTip[1].toFixed(1)} ${hR[0].toFixed(1)} ${hR[1].toFixed(1)}`,
    `Q ${wR[0].toFixed(1)} ${wR[1].toFixed(1)} ${sR[0].toFixed(1)} ${sR[1].toFixed(1)}`,
    `Q ${sTip[0].toFixed(1)} ${sTip[1].toFixed(1)} ${sL[0].toFixed(1)} ${sL[1].toFixed(1)} Z`,
  ].join(' ');
}

export function buildExtremityPath(jointPt, endPt, len = 8, radius = 2.6, floorY = 126) {
  const onFloor = Math.abs(endPt[1] - floorY) < 3.5;
  const dx = endPt[0] - jointPt[0];
  const dy = endPt[1] - jointPt[1];
  const mag = Math.hypot(dx, dy) || 1;
  const dirX = onFloor ? (dx >= 0 ? 1 : -1) : dx / mag;
  const dirY = onFloor ? 0 : dy / mag;
  const tipPt = [endPt[0] + dirX * len, Math.min(floorY, endPt[1] + dirY * len)];
  return buildTaperedLimbPath(endPt, tipPt, radius, radius * 0.65, 0.2);
}

export function getMuscleTargets(pose, targetMuscles = []) {
  const midCore = lerpPt(pose.shoulder, pose.hip, 0.55);
  const upperBack = lerpPt(pose.shoulder, pose.hip, 0.25);

  const map = {
    wrists: { x: pose.hand[0], y: pose.hand[1], r: 13, color: '#22d3ee' },
    shoulders: { x: pose.shoulder[0], y: pose.shoulder[1], r: 16, color: '#39FF14' },
    core: { x: midCore[0], y: midCore[1], r: 17, color: '#39FF14' },
    glutes: { x: pose.hip[0], y: pose.hip[1], r: 15, color: '#22d3ee' },
    back: { x: upperBack[0], y: upperBack[1], r: 16, color: '#22d3ee' },
  };

  return (targetMuscles || []).map((key) => ({ key, ...map[key] })).filter((m) => m.x !== undefined);
}

export function getAlignmentGuide(pose, guideType, floorY = 126) {
  if (!guideType) return null;
  if (guideType === 'bodyLine') {
    return { kind: 'line', x1: pose.shoulder[0], y1: pose.shoulder[1], x2: pose.foot[0], y2: pose.foot[1] };
  }
  if (guideType === 'hipBridge') {
    return { kind: 'line', x1: pose.shoulder[0], y1: pose.shoulder[1], x2: pose.knee[0], y2: pose.knee[1] };
  }
  if (guideType === 'wristStack') {
    return { kind: 'line', x1: pose.hand[0], y1: pose.hand[1], x2: pose.hand[0], y2: Math.min(pose.shoulder[1] - 8, floorY - 40) };
  }
  if (guideType === 'lowBackFloor') {
    const startX = Math.min(pose.shoulder[0], pose.hip[0]) - 6;
    const endX = Math.max(pose.shoulder[0], pose.hip[0]) + 4;
    return { kind: 'floorContact', x1: startX, y1: floorY - 1, x2: endX, y2: floorY - 1 };
  }
  return null;
}
