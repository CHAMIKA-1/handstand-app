import { memo, useEffect, useId, useRef, useState } from 'react';
import { Play, Pause, Gauge } from 'lucide-react';
import {
  STRENGTH_ANIMATIONS,
  type FrontPoseFrame,
  type MuscleAnchorKey,
  type Point2D,
  type ProfilePoseFrame,
  type StrengthExerciseAnimationSpec,
} from './strengthAnimationsData';

export interface StrengthFormAnimationProps {
  exerciseId: string;
  exerciseName: string;
  cues?: string[];
  musclesLabel?: string;
  defaultPlaying?: boolean;
  compact?: boolean;
  primaryColor?: string;
  secondaryColor?: string;
}

const FLOOR_Y = 138;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Point2D, b: Point2D, t: number): Point2D {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function computeTempoState(
  progress: number,
  spec: StrengthExerciseAnimationSpec
): { frameT: number; phaseText: string; isPeak: boolean; phaseKind: 'active' | 'peak' | 'return' } {
  const p = ((progress % 1) + 1) % 1;

  if (spec.tempoMode === 'isometric') {
    const breath = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
    if (p < 0.34) {
      return { frameT: breath, phaseText: spec.phases.active, isPeak: false, phaseKind: 'active' };
    }
    if (p < 0.67) {
      return { frameT: breath, phaseText: spec.phases.peak, isPeak: true, phaseKind: 'peak' };
    }
    return { frameT: breath, phaseText: spec.phases.returnPhase, isPeak: false, phaseKind: 'return' };
  }

  if (spec.tempoMode === 'stretch') {
    const count = spec.frames.length;
    if (count >= 3) {
      if (p < 0.33) {
        const local = easeInOutCubic(p / 0.33);
        return { frameT: local, phaseText: spec.phases.active, isPeak: local > 0.75, phaseKind: 'active' };
      }
      if (p < 0.66) {
        const local = easeInOutCubic((p - 0.33) / 0.33);
        return { frameT: 1 + local, phaseText: spec.phases.peak, isPeak: true, phaseKind: 'peak' };
      }
      const local = easeInOutCubic((p - 0.66) / 0.34);
      return { frameT: 2 + local, phaseText: spec.phases.returnPhase, isPeak: false, phaseKind: 'return' };
    }
  }

  if (spec.tempoMode === 'eccentric-first') {
    // 0.00-0.42: Controlled descent (0 -> 1)
    // 0.42-0.54: Bottom pause / stretch (1)
    // 0.54-0.88: Drive / Press back up (1 -> 0)
    // 0.88-1.00: Lockout reset (0)
    if (p < 0.42) {
      return {
        frameT: easeInOutCubic(p / 0.42),
        phaseText: spec.phases.active,
        isPeak: false,
        phaseKind: 'return',
      };
    }
    if (p < 0.54) {
      return {
        frameT: 1,
        phaseText: spec.phases.peak,
        isPeak: true,
        phaseKind: 'peak',
      };
    }
    if (p < 0.88) {
      return {
        frameT: 1 - easeInOutCubic((p - 0.54) / 0.34),
        phaseText: spec.phases.returnPhase,
        isPeak: false,
        phaseKind: 'active',
      };
    }
    return {
      frameT: 0,
      phaseText: spec.phases.returnPhase,
      isPeak: false,
      phaseKind: 'active',
    };
  }

  // Default: 'concentric-first'
  // 0.00-0.36: Concentric lift/push/pull (0 -> 1)
  // 0.36-0.52: Peak isometric squeeze (1)
  // 0.52-0.90: Controlled eccentric lowering (1 -> 0)
  // 0.90-1.00: Brief reset (0)
  if (p < 0.36) {
    return {
      frameT: easeInOutCubic(p / 0.36),
      phaseText: spec.phases.active,
      isPeak: false,
      phaseKind: 'active',
    };
  }
  if (p < 0.52) {
    return {
      frameT: 1,
      phaseText: spec.phases.peak,
      isPeak: true,
      phaseKind: 'peak',
    };
  }
  if (p < 0.9) {
    return {
      frameT: 1 - easeInOutCubic((p - 0.52) / 0.38),
      phaseText: spec.phases.returnPhase,
      isPeak: false,
      phaseKind: 'return',
    };
  }
  return {
    frameT: 0,
    phaseText: spec.phases.returnPhase,
    isPeak: false,
    phaseKind: 'return',
  };
}

function buildCapsuleLimb(ptA: Point2D, ptB: Point2D, rA: number, rB: number, bulge = 0.65): string {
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
  const rMid = (rA + rB) * 0.5 + bulge;

  const aL: Point2D = [x1 + nx * rA, y1 + ny * rA];
  const mL: Point2D = [mx + nx * rMid, my + ny * rMid];
  const bL: Point2D = [x2 + nx * rB, y2 + ny * rB];
  const bTip: Point2D = [x2 + tx * rB, y2 + ty * rB];
  const bR: Point2D = [x2 - nx * rB, y2 - ny * rB];
  const mR: Point2D = [mx - nx * rMid, my - ny * rMid];
  const aR: Point2D = [x1 - nx * rA, y1 - ny * rA];
  const aTip: Point2D = [x1 - tx * rA, y1 - ty * rA];

  return [
    `M ${aL[0].toFixed(1)} ${aL[1].toFixed(1)}`,
    `Q ${mL[0].toFixed(1)} ${mL[1].toFixed(1)} ${bL[0].toFixed(1)} ${bL[1].toFixed(1)}`,
    `Q ${bTip[0].toFixed(1)} ${bTip[1].toFixed(1)} ${bR[0].toFixed(1)} ${bR[1].toFixed(1)}`,
    `Q ${mR[0].toFixed(1)} ${mR[1].toFixed(1)} ${aR[0].toFixed(1)} ${aR[1].toFixed(1)}`,
    `Q ${aTip[0].toFixed(1)} ${aTip[1].toFixed(1)} ${aL[0].toFixed(1)} ${aL[1].toFixed(1)} Z`,
  ].join(' ');
}

function buildProfileTorso(shoulder: Point2D, hip: Point2D): string {
  const [sx, sy] = shoulder;
  const [hx, hy] = hip;
  const dx = hx - sx;
  const dy = hy - sy;
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const nx = -ty;
  const ny = tx;

  const rS = 8.6;
  const rW = 5.6;
  const rH = 7.0;
  const wx = lerp(sx, hx, 0.58);
  const wy = lerp(sy, hy, 0.58);

  const sL: Point2D = [sx + nx * rS, sy + ny * rS];
  const wL: Point2D = [wx + nx * rW, wy + ny * rW];
  const hL: Point2D = [hx + nx * rH, hy + ny * rH];
  const hTip: Point2D = [hx + tx * (rH * 0.72), hy + ty * (rH * 0.72)];
  const hR: Point2D = [hx - nx * rH, hy - ny * rH];
  const wR: Point2D = [wx - nx * rW, wy - ny * rW];
  const sR: Point2D = [sx - nx * rS, sy - ny * rS];
  const sTip: Point2D = [sx - tx * (rS * 0.58), sy - ty * (rS * 0.58)];

  return [
    `M ${sL[0].toFixed(1)} ${sL[1].toFixed(1)}`,
    `Q ${wL[0].toFixed(1)} ${wL[1].toFixed(1)} ${hL[0].toFixed(1)} ${hL[1].toFixed(1)}`,
    `Q ${hTip[0].toFixed(1)} ${hTip[1].toFixed(1)} ${hR[0].toFixed(1)} ${hR[1].toFixed(1)}`,
    `Q ${wR[0].toFixed(1)} ${wR[1].toFixed(1)} ${sR[0].toFixed(1)} ${sR[1].toFixed(1)}`,
    `Q ${sTip[0].toFixed(1)} ${sTip[1].toFixed(1)} ${sL[0].toFixed(1)} ${sL[1].toFixed(1)} Z`,
  ].join(' ');
}

function buildFrontTorso(
  lS: Point2D,
  rS: Point2D,
  lH: Point2D,
  rH: Point2D
): string {
  const lWaist: Point2D = [lerp(lS[0], lH[0], 0.65) + 2.2, lerp(lS[1], lH[1], 0.65)];
  const rWaist: Point2D = [lerp(rS[0], rH[0], 0.65) - 2.2, lerp(rS[1], rH[1], 0.65)];
  const neckMid: Point2D = [(lS[0] + rS[0]) * 0.5, (lS[1] + rS[1]) * 0.5 - 4.5];
  const pelvisMid: Point2D = [(lH[0] + rH[0]) * 0.5, (lH[1] + rH[1]) * 0.5 + 4.5];

  return [
    `M ${(lS[0] - 4).toFixed(1)} ${(lS[1] - 2).toFixed(1)}`,
    `Q ${neckMid[0].toFixed(1)} ${neckMid[1].toFixed(1)} ${(rS[0] + 4).toFixed(1)} ${(rS[1] - 2).toFixed(1)}`,
    `Q ${rWaist[0].toFixed(1)} ${rWaist[1].toFixed(1)} ${(rH[0] + 3).toFixed(1)} ${(rH[1] + 1).toFixed(1)}`,
    `Q ${pelvisMid[0].toFixed(1)} ${pelvisMid[1].toFixed(1)} ${(lH[0] - 3).toFixed(1)} ${(lH[1] + 1).toFixed(1)}`,
    `Q ${lWaist[0].toFixed(1)} ${lWaist[1].toFixed(1)} ${(lS[0] - 4).toFixed(1)} ${(lS[1] - 2).toFixed(1)} Z`,
  ].join(' ');
}

function buildFootCap(knee: Point2D, foot: Point2D, floorY = FLOOR_Y): string {
  const onFloor = Math.abs(foot[1] - floorY) < 4.5;
  const dx = foot[0] - knee[0];
  const dy = foot[1] - knee[1];
  const mag = Math.hypot(dx, dy) || 1;
  const dirX = onFloor ? (dx >= -2 ? 1 : -1) : dx / mag;
  const dirY = onFloor ? 0 : dy / mag;
  const tip: Point2D = [foot[0] + dirX * 9.5, Math.min(floorY, foot[1] + dirY * 8.5)];
  return buildCapsuleLimb(foot, tip, 2.7, 1.9, 0.2);
}

function interpolateProfile(frames: ProfilePoseFrame[], frameT: number): Required<ProfilePoseFrame> {
  const n = frames.length;
  let a: ProfilePoseFrame;
  let b: ProfilePoseFrame;
  let localT: number;

  if (n >= 3) {
    const idx = Math.floor(frameT) % n;
    const nextIdx = (idx + 1) % n;
    a = frames[idx];
    b = frames[nextIdx];
    localT = frameT - Math.floor(frameT);
  } else {
    a = frames[0];
    b = frames[Math.min(1, n - 1)];
    localT = Math.max(0, Math.min(1, frameT));
  }

  const head = lerpPt(a.head, b.head, localT);
  const shoulder = lerpPt(a.shoulder, b.shoulder, localT);
  const elbow = lerpPt(a.elbow, b.elbow, localT);
  const hand = lerpPt(a.hand, b.hand, localT);
  const hip = lerpPt(a.hip, b.hip, localT);
  const knee = lerpPt(a.knee, b.knee, localT);
  const foot = lerpPt(a.foot, b.foot, localT);

  const offset = (pt: Point2D, dx: number, dy: number): Point2D => [pt[0] + dx, Math.min(FLOOR_Y, pt[1] + dy)];
  const backElbow = lerpPt(a.backElbow ?? offset(a.elbow, 5, -2), b.backElbow ?? offset(b.elbow, 5, -2), localT);
  const backHand = lerpPt(a.backHand ?? offset(a.hand, 5, -1), b.backHand ?? offset(b.hand, 5, -1), localT);
  const backKnee = lerpPt(a.backKnee ?? offset(a.knee, 5, -2), b.backKnee ?? offset(b.knee, 5, -2), localT);
  const backFoot = lerpPt(a.backFoot ?? offset(a.foot, 5, -1), b.backFoot ?? offset(b.foot, 5, -1), localT);

  return { head, shoulder, elbow, hand, hip, knee, foot, backElbow, backHand, backKnee, backFoot };
}

function interpolateFront(frames: FrontPoseFrame[], frameT: number): FrontPoseFrame {
  const a = frames[0];
  const b = frames[Math.min(1, frames.length - 1)];
  const t = Math.max(0, Math.min(1, frameT));

  return {
    head: lerpPt(a.head, b.head, t),
    leftShoulder: lerpPt(a.leftShoulder, b.leftShoulder, t),
    rightShoulder: lerpPt(a.rightShoulder, b.rightShoulder, t),
    leftElbow: lerpPt(a.leftElbow, b.leftElbow, t),
    rightElbow: lerpPt(a.rightElbow, b.rightElbow, t),
    leftHand: lerpPt(a.leftHand, b.leftHand, t),
    rightHand: lerpPt(a.rightHand, b.rightHand, t),
    leftHip: lerpPt(a.leftHip, b.leftHip, t),
    rightHip: lerpPt(a.rightHip, b.rightHip, t),
    leftKnee: lerpPt(a.leftKnee, b.leftKnee, t),
    rightKnee: lerpPt(a.rightKnee, b.rightKnee, t),
    leftFoot: lerpPt(a.leftFoot, b.leftFoot, t),
    rightFoot: lerpPt(a.rightFoot, b.rightFoot, t),
  };
}

/**
 * Crisp realistic 6.5 kg dumbbell SVG prop with beveled dark slate plates,
 * metallic knurled grip handle, and subtle Electric Amber collar accent.
 */
function DumbbellProp({
  x,
  y,
  orientation = 'horizontal',
  scale = 1,
  dimmed = false,
  accentColor = '#F59E0B',
}: {
  x: number;
  y: number;
  orientation?: 'horizontal' | 'vertical';
  scale?: number;
  dimmed?: boolean;
  accentColor?: string;
}) {
  const rot = orientation === 'vertical' ? 90 : 0;
  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot}) scale(${scale})`}
      opacity={dimmed ? 0.72 : 1}
    >
      {/* Knurled steel bar */}
      <rect x="-11.5" y="-1.9" width="23" height="3.8" rx="1.5" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.6" />
      {/* Left inner + outer 6.5 kg plates */}
      <rect x="-14" y="-6" width="4" height="12" rx="1.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.75" />
      <rect x="-9.8" y="-7.2" width="4.6" height="14.4" rx="1.6" fill="#0f172a" stroke={accentColor} strokeWidth="1.05" />
      {/* Right inner + outer 6.5 kg plates */}
      <rect x="5.2" y="-7.2" width="4.6" height="14.4" rx="1.6" fill="#0f172a" stroke={accentColor} strokeWidth="1.05" />
      <rect x="10" y="-6" width="4" height="12" rx="1.5" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.75" />
      {/* Center accent weight stripe */}
      <line x1="-7.5" y1="-4.5" x2="-7.5" y2="4.5" stroke={accentColor} strokeWidth="1.15" strokeOpacity="0.95" />
      <line x1="7.5" y1="-4.5" x2="7.5" y2="4.5" stroke={accentColor} strokeWidth="1.15" strokeOpacity="0.95" />
    </g>
  );
}

function getProfileMuscleAnchors(
  pose: Required<ProfilePoseFrame>,
  keys: MuscleAnchorKey[]
): { key: string; x: number; y: number; r: number; tone: 'amber' | 'cyan' }[] {
  const chest = lerpPt(pose.shoulder, pose.hip, 0.24);
  const core = lerpPt(pose.shoulder, pose.hip, 0.56);
  const upperArmMid = lerpPt(pose.shoulder, pose.elbow, 0.52);
  const forearmMid = lerpPt(pose.elbow, pose.hand, 0.48);
  const thighMid = lerpPt(pose.hip, pose.knee, 0.52);
  const calfMid = lerpPt(pose.knee, pose.foot, 0.46);
  const backMid = lerpPt(pose.shoulder, pose.hip, 0.35);

  const map: Partial<Record<MuscleAnchorKey, { x: number; y: number; r: number; tone: 'amber' | 'cyan' }>> = {
    chest: { x: chest[0] + 4, y: chest[1], r: 16, tone: 'amber' },
    shoulders: { x: pose.shoulder[0], y: pose.shoulder[1], r: 15, tone: 'amber' },
    triceps: { x: upperArmMid[0] - 2, y: upperArmMid[1], r: 13, tone: 'amber' },
    bicep: { x: upperArmMid[0] + 2, y: upperArmMid[1], r: 14, tone: 'cyan' },
    forearm: { x: forearmMid[0], y: forearmMid[1], r: 12, tone: 'amber' },
    back: { x: backMid[0] - 4, y: backMid[1] - 3, r: 17, tone: 'cyan' },
    rearDelt: { x: pose.shoulder[0] - 3, y: pose.shoulder[1] - 2, r: 13, tone: 'amber' },
    quads: { x: thighMid[0] + 4, y: thighMid[1], r: 16, tone: 'amber' },
    hamstrings: { x: thighMid[0] - 4, y: thighMid[1] + 2, r: 16, tone: 'amber' },
    glutes: { x: pose.hip[0] - 4, y: pose.hip[1] + 2, r: 16, tone: 'cyan' },
    calves: { x: calfMid[0] - 3, y: calfMid[1], r: 14, tone: 'amber' },
    core: { x: core[0], y: core[1], r: 18, tone: 'cyan' },
    wrists: { x: pose.hand[0], y: pose.hand[1], r: 13, tone: 'cyan' },
  };

  return keys
    .map((k) => {
      const m = map[k];
      return m ? { key: k, ...m } : null;
    })
    .filter((v): v is { key: string; x: number; y: number; r: number; tone: 'amber' | 'cyan' } => Boolean(v));
}

function getFrontMuscleAnchors(
  pose: FrontPoseFrame,
  keys: MuscleAnchorKey[]
): { key: string; x: number; y: number; r: number; tone: 'amber' | 'cyan' }[] {
  const lLat = lerpPt(pose.leftShoulder, pose.leftHip, 0.36);
  const rLat = lerpPt(pose.rightShoulder, pose.rightHip, 0.36);
  const lBicep = lerpPt(pose.leftShoulder, pose.leftElbow, 0.52);
  const rBicep = lerpPt(pose.rightShoulder, pose.rightElbow, 0.52);
  const upperBack: Point2D = [
    (pose.leftShoulder[0] + pose.rightShoulder[0]) * 0.5,
    (pose.leftShoulder[1] + pose.rightShoulder[1]) * 0.5 + 8,
  ];

  const map: Partial<Record<MuscleAnchorKey, { x: number; y: number; r: number; tone: 'amber' | 'cyan' }>> = {
    leftShoulder: { x: pose.leftShoulder[0] - 2, y: pose.leftShoulder[1], r: 15, tone: 'amber' },
    rightShoulder: { x: pose.rightShoulder[0] + 2, y: pose.rightShoulder[1], r: 15, tone: 'amber' },
    triceps: { x: (lBicep[0] + rBicep[0]) * 0.5, y: lBicep[1], r: 14, tone: 'cyan' },
    leftLat: { x: lLat[0] - 2, y: lLat[1], r: 15, tone: 'cyan' },
    rightLat: { x: rLat[0] + 2, y: rLat[1], r: 15, tone: 'cyan' },
    upperBack: { x: upperBack[0], y: upperBack[1], r: 18, tone: 'amber' },
    leftBicep: { x: lBicep[0], y: lBicep[1], r: 13, tone: 'amber' },
    rightBicep: { x: rBicep[0], y: rBicep[1], r: 13, tone: 'amber' },
  };

  return keys
    .map((k) => {
      const m = map[k];
      return m ? { key: k, ...m } : null;
    })
    .filter((v): v is { key: string; x: number; y: number; r: number; tone: 'amber' | 'cyan' } => Boolean(v));
}

export const StrengthFormAnimation = memo(function StrengthFormAnimation({
  exerciseId,
  exerciseName,
  cues = [],
  musclesLabel = '',
  defaultPlaying = true,
  compact = false,
  primaryColor = '#F59E0B',
  secondaryColor = '#06B6D4',
}: StrengthFormAnimationProps) {
  const uid = useId().replace(/:/g, '');
  const spec = STRENGTH_ANIMATIONS[exerciseId] || STRENGTH_ANIMATIONS['push-ups'];

  const [isPlaying, setIsPlaying] = useState(defaultPlaying);
  const [speed, setSpeed] = useState<1 | 0.5>(1);
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastTickRef = useRef<number | null>(null);

  // Pause animation loop automatically when scrolled offscreen to save mobile battery
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsVisible(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setProgress(0);
    lastTickRef.current = null;
  }, [exerciseId]);

  useEffect(() => {
    if (!isPlaying || !isVisible || typeof window === 'undefined') {
      lastTickRef.current = null;
      return undefined;
    }

    const effectiveCycleMs = spec.cycleMs / speed;
    let rafId = 0;

    const tick = (now: number) => {
      if (lastTickRef.current !== null) {
        const dt = Math.min(now - lastTickRef.current, 120);
        setProgress((prev) => (prev + dt / effectiveCycleMs) % 1);
      }
      lastTickRef.current = now;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, isVisible, speed, spec.cycleMs]);

  const tempo = computeTempoState(progress, spec);
  const isFront = spec.view === 'front';

  const profilePose = !isFront
    ? interpolateProfile(spec.frames as ProfilePoseFrame[], tempo.frameT)
    : null;
  const frontPose = isFront
    ? interpolateFront(spec.frames as FrontPoseFrame[], tempo.frameT)
    : null;

  const muscleAnchors = profilePose
    ? getProfileMuscleAnchors(profilePose, spec.targetMuscles)
    : frontPose
      ? getFrontMuscleAnchors(frontPose, spec.targetMuscles)
      : [];

  const phaseBadgeClasses = !isPlaying
    ? 'bg-zinc-900/90 border-zinc-700 text-zinc-300'
    : tempo.phaseKind === 'peak'
      ? 'bg-amber-500/20 border-amber-400/70 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
      : tempo.phaseKind === 'active'
        ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-300'
        : 'bg-slate-900/90 border-amber-500/40 text-amber-200';

  const phaseDotColor = !isPlaying
    ? 'bg-zinc-500'
    : tempo.phaseKind === 'peak'
      ? 'bg-[#F59E0B] animate-ping'
      : 'bg-[#06B6D4] animate-pulse';

  const gradTorso = `strTorso_${uid}`;
  const gradLimb = `strLimb_${uid}`;
  const gradAmber = `strAmber_${uid}`;
  const gradCyan = `strCyan_${uid}`;
  const gradFloor = `strFloor_${uid}`;
  const arrowId = `strArrow_${uid}`;

  return (
    <div ref={containerRef} className="space-y-2.5">
      {/* Dark Slate Vector Stage */}
      <div className="relative rounded-xl overflow-hidden bg-[#060A10] border border-white/10 shadow-inner">
        <svg
          viewBox="0 -10 280 176"
          className={`w-full block ${compact ? 'h-40' : 'h-44 sm:h-48'}`}
          role="img"
          aria-label={`${exerciseName} animated exercise form guide`}
        >
          <defs>
            <linearGradient id={gradTorso} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id={gradLimb} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <radialGradient id={gradAmber} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={primaryColor} stopOpacity={tempo.isPeak ? '0.94' : '0.68'} />
              <stop offset="60%" stopColor={primaryColor} stopOpacity="0.26" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={gradCyan} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={secondaryColor} stopOpacity={tempo.isPeak ? '0.92' : '0.65'} />
              <stop offset="60%" stopColor={secondaryColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={secondaryColor} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={gradFloor} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.22" />
              <stop offset="55%" stopColor={secondaryColor} stopOpacity="0.1" />
              <stop offset="100%" stopColor="#060A10" stopOpacity="0" />
            </radialGradient>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="4.8"
              markerHeight="4.8"
              orient="auto-start-reverse"
            >
              <path d="M 1 2 L 8 5 L 1 8 z" fill={secondaryColor} />
            </marker>
          </defs>

          {/* Subtle Studio Backdrop Grid */}
          <g stroke="#1e293b" strokeWidth="0.55" opacity="0.48">
            {[36, 70, 104].map((y) => (
              <line key={y} x1="12" y1={y} x2="268" y2={y} strokeDasharray="2 5" />
            ))}
            {[60, 140, 220].map((x) => (
              <line key={x} x1={x} y1="12" x2={x} y2={FLOOR_Y} strokeDasharray="2 5" />
            ))}
          </g>

          {/* Perspective Slate Grid Floor */}
          <polygon points={`16,${FLOOR_Y} 264,${FLOOR_Y} 276,162 4,162`} fill="#0c131d" opacity="0.95" />
          <g stroke="#1e293b" strokeWidth="0.7" opacity="0.85">
            <line x1="12" y1={FLOOR_Y + 8} x2="268" y2={FLOOR_Y + 8} />
            <line x1="6" y1={FLOOR_Y + 17} x2="274" y2={FLOOR_Y + 17} />
            {[46, 92, 140, 188, 234].map((x) => (
              <line
                key={x}
                x1={x}
                y1={FLOOR_Y}
                x2={140 + (x - 140) * 1.18}
                y2={162}
              />
            ))}
          </g>
          <ellipse cx="140" cy={FLOOR_Y} rx="102" ry="8" fill={`url(#${gradFloor})`} />
          <line x1="16" y1={FLOOR_Y} x2="264" y2={FLOOR_Y} stroke="#334155" strokeWidth="1.5" />

          {/* Floor Exercise Mat Prop */}
          {spec.mat && (
            <g>
              <rect
                x="44"
                y={FLOOR_Y - 2.5}
                width="192"
                height="5"
                rx="2.5"
                fill="#1e293b"
                stroke="#06B6D4"
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
            </g>
          )}

          {/* Sturdy Chair Prop */}
          {spec.chair && (
            <g>
              {/* Chair backrest */}
              <rect
                x={spec.chair.backSide === 'left' ? spec.chair.x : spec.chair.x + spec.chair.width - 5}
                y={spec.chair.seatY - 38}
                width="5.5"
                height="40"
                rx="2.5"
                fill="#334155"
                stroke="#64748b"
                strokeWidth="0.8"
              />
              {/* Chair legs */}
              <line
                x1={spec.chair.x + 4}
                y1={spec.chair.seatY + 3}
                x2={spec.chair.x + 2}
                y2={FLOOR_Y}
                stroke="#475569"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <line
                x1={spec.chair.x + spec.chair.width - 4}
                y1={spec.chair.seatY + 3}
                x2={spec.chair.x + spec.chair.width - 2}
                y2={FLOOR_Y}
                stroke="#475569"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* Cross brace */}
              <line
                x1={spec.chair.x + 4}
                y1={(spec.chair.seatY + FLOOR_Y) * 0.56}
                x2={spec.chair.x + spec.chair.width - 4}
                y2={(spec.chair.seatY + FLOOR_Y) * 0.56}
                stroke="#334155"
                strokeWidth="2"
              />
              {/* Seat pad */}
              <rect
                x={spec.chair.x - 1}
                y={spec.chair.seatY - 2}
                width={spec.chair.width + 2}
                height="6.5"
                rx="2.5"
                fill="#1e293b"
                stroke="#94a3b8"
                strokeOpacity="0.65"
                strokeWidth="0.9"
              />
            </g>
          )}

          {/* Overhead Pull-up Bar Prop */}
          {spec.pullupBar && (
            <g>
              {/* Vertical support uprights */}
              <rect x="44" y="10" width="5" height={FLOOR_Y - 10} fill="#1e293b" stroke="#334155" strokeWidth="0.8" />
              <rect x="231" y="10" width="5" height={FLOOR_Y - 10} fill="#1e293b" stroke="#334155" strokeWidth="0.8" />
              {/* Horizontal steel pull-up bar */}
              <rect
                x="42"
                y={spec.pullupBar.y - 3}
                width="196"
                height="6"
                rx="3"
                fill="#475569"
                stroke="#94a3b8"
                strokeWidth="0.9"
              />
              {/* Knurled grip sleeves (Amber highlight for wide/narrow placement) */}
              {spec.pullupBar.grip === 'wide' ? (
                <>
                  <rect x="82" y={spec.pullupBar.y - 3.6} width="20" height="7.2" rx="2" fill="#0f172a" stroke="#F59E0B" strokeWidth="0.9" />
                  <rect x="178" y={spec.pullupBar.y - 3.6} width="20" height="7.2" rx="2" fill="#0f172a" stroke="#F59E0B" strokeWidth="0.9" />
                </>
              ) : (
                <>
                  <rect x="111" y={spec.pullupBar.y - 3.6} width="18" height="7.2" rx="2" fill="#0f172a" stroke="#06B6D4" strokeWidth="0.9" />
                  <rect x="151" y={spec.pullupBar.y - 3.6} width="18" height="7.2" rx="2" fill="#0f172a" stroke="#06B6D4" strokeWidth="0.9" />
                </>
              )}
            </g>
          )}

          {/* Subtle Motion Guide Arc */}
          {spec.motionArc && (
            <path
              d={spec.motionArc}
              fill="none"
              stroke={secondaryColor}
              strokeOpacity="0.82"
              strokeWidth="1.6"
              strokeDasharray="3.5 3"
              strokeLinecap="round"
              markerEnd={`url(#${arrowId})`}
            />
          )}

          {/* Alignment Guides (Plank spine, RDL flat back, Leg Raise low back contact) */}
          {profilePose && spec.alignmentGuide === 'bodyLine' && (
            <line
              x1={profilePose.shoulder[0]}
              y1={profilePose.shoulder[1]}
              x2={profilePose.foot[0]}
              y2={profilePose.foot[1]}
              stroke="#06B6D4"
              strokeWidth="1.3"
              strokeDasharray="4 3"
              opacity="0.72"
            />
          )}
          {profilePose && spec.alignmentGuide === 'flatSpine' && (
            <line
              x1={profilePose.shoulder[0]}
              y1={profilePose.shoulder[1]}
              x2={profilePose.hip[0]}
              y2={profilePose.hip[1]}
              stroke="#F59E0B"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              opacity="0.82"
            />
          )}
          {profilePose && spec.alignmentGuide === 'lowBackFloor' && (
            <line
              x1={profilePose.shoulder[0] - 4}
              y1={FLOOR_Y - 3}
              x2={profilePose.hip[0] + 4}
              y2={FLOOR_Y - 3}
              stroke="#06B6D4"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="5 3"
              opacity="0.85"
            />
          )}

          {/* Core Stability / Breathing Ring (Plank & Rest Stretching) */}
          {profilePose && spec.coreStabilityRing && (
            <g opacity="0.8">
              <circle
                cx={lerp(profilePose.shoulder[0], profilePose.hip[0], 0.52)}
                cy={lerp(profilePose.shoulder[1], profilePose.hip[1], 0.52)}
                r={22 + tempo.frameT * 5}
                fill="none"
                stroke="#06B6D4"
                strokeWidth="1.4"
                strokeDasharray="5 4"
                strokeOpacity="0.6"
              />
              <circle
                cx={lerp(profilePose.shoulder[0], profilePose.hip[0], 0.52)}
                cy={lerp(profilePose.shoulder[1], profilePose.hip[1], 0.52)}
                r={15 + tempo.frameT * 3}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.1"
                strokeOpacity="0.45"
              />
            </g>
          )}

          {/* ==================== PROFILE ATHLETE RIG ==================== */}
          {profilePose && (
            <g>
              {/* Far-side / Back Limbs */}
              <g fill="#334155" stroke="#1e293b" strokeWidth="0.65" opacity="0.86">
                <path d={buildCapsuleLimb(profilePose.hip, profilePose.backKnee, 6.2, 4.1, 0.7)} />
                <path d={buildCapsuleLimb(profilePose.backKnee, profilePose.backFoot, 4.1, 2.5, 0.8)} />
                <path d={buildFootCap(profilePose.backKnee, profilePose.backFoot)} />
                <path d={buildCapsuleLimb(profilePose.shoulder, profilePose.backElbow, 4.8, 3.4, 0.45)} />
                <path d={buildCapsuleLimb(profilePose.backElbow, profilePose.backHand, 3.4, 2.3, 0.35)} />
              </g>

              {/* Back-hand Dumbbell when dual */}
              {spec.dumbbell === 'both-horizontal' && (
                <DumbbellProp x={profilePose.backHand[0]} y={profilePose.backHand[1]} orientation="horizontal" scale={0.92} dimmed accentColor={primaryColor} />
              )}
              {spec.dumbbell === 'both-vertical' && (
                <DumbbellProp x={profilePose.backHand[0]} y={profilePose.backHand[1]} orientation="vertical" scale={0.92} dimmed accentColor={primaryColor} />
              )}

              {/* Torso, Neck & Head */}
              <g stroke="#1e293b" strokeWidth="0.75">
                <path d={buildCapsuleLimb(profilePose.shoulder, profilePose.head, 4.2, 3.6, 0)} fill="#64748b" />
                <path d={buildProfileTorso(profilePose.shoulder, profilePose.hip)} fill={`url(#${gradTorso})`} />
                <circle
                  cx={profilePose.head[0]}
                  cy={profilePose.head[1]}
                  r="8.4"
                  fill={`url(#${gradTorso})`}
                  stroke="#94a3b8"
                  strokeWidth="1"
                />
              </g>

              {/* Foreground / Near Limbs */}
              <g fill={`url(#${gradLimb})`} stroke="#f8fafc" strokeOpacity="0.28" strokeWidth="0.65">
                <path d={buildCapsuleLimb(profilePose.hip, profilePose.knee, 6.8, 4.5, 0.9)} />
                <path d={buildCapsuleLimb(profilePose.knee, profilePose.foot, 4.5, 2.7, 1.0)} />
                {spec.calfToeAnchor ? (
                  <path d={buildCapsuleLimb(profilePose.foot, spec.calfToeAnchor, 2.8, 2.2, 0.2)} />
                ) : (
                  <path d={buildFootCap(profilePose.knee, profilePose.foot)} />
                )}
                <path d={buildCapsuleLimb(profilePose.shoulder, profilePose.elbow, 5.2, 3.7, 0.55)} />
                <path d={buildCapsuleLimb(profilePose.elbow, profilePose.hand, 3.7, 2.5, 0.4)} />
              </g>

              {/* Joint Pivot Highlights */}
              <g fill="#0f172a" stroke="#94a3b8" strokeWidth="0.7" opacity="0.75">
                <circle cx={profilePose.shoulder[0]} cy={profilePose.shoulder[1]} r="2.2" />
                <circle cx={profilePose.elbow[0]} cy={profilePose.elbow[1]} r="1.9" />
                <circle cx={profilePose.hip[0]} cy={profilePose.hip[1]} r="2.2" />
                <circle cx={profilePose.knee[0]} cy={profilePose.knee[1]} r="2" />
              </g>

              {/* Foreground Dumbbell Props */}
              {(spec.dumbbell === 'both-horizontal' || spec.dumbbell === 'front-horizontal') && (
                <DumbbellProp x={profilePose.hand[0]} y={profilePose.hand[1]} orientation="horizontal" accentColor={primaryColor} />
              )}
              {(spec.dumbbell === 'both-vertical' ||
                spec.dumbbell === 'front-vertical' ||
                spec.dumbbell === 'goblet-vertical' ||
                spec.dumbbell === 'overhead-vertical') && (
                <DumbbellProp
                  x={profilePose.hand[0]}
                  y={profilePose.hand[1]}
                  orientation="vertical"
                  scale={spec.dumbbell === 'goblet-vertical' ? 1.05 : 1}
                  accentColor={primaryColor}
                />
              )}
            </g>
          )}

          {/* ==================== FRONT BILATERAL ATHLETE RIG ==================== */}
          {frontPose && (
            <g>
              {/* Legs */}
              <g fill={`url(#${gradLimb})`} stroke="#f8fafc" strokeOpacity="0.24" strokeWidth="0.65">
                <path d={buildCapsuleLimb(frontPose.leftHip, frontPose.leftKnee, 6.2, 4.3, 0.75)} />
                <path d={buildCapsuleLimb(frontPose.leftKnee, frontPose.leftFoot, 4.2, 2.6, 0.85)} />
                <path d={buildCapsuleLimb(frontPose.rightHip, frontPose.rightKnee, 6.2, 4.3, 0.75)} />
                <path d={buildCapsuleLimb(frontPose.rightKnee, frontPose.rightFoot, 4.2, 2.6, 0.85)} />
                <ellipse cx={frontPose.leftFoot[0] - 2} cy={frontPose.leftFoot[1]} rx="5" ry="2.2" />
                <ellipse cx={frontPose.rightFoot[0] + 2} cy={frontPose.rightFoot[1]} rx="5" ry="2.2" />
              </g>

              {/* Athletic V-Taper Torso & Head */}
              <g stroke="#1e293b" strokeWidth="0.75">
                <path
                  d={buildFrontTorso(
                    frontPose.leftShoulder,
                    frontPose.rightShoulder,
                    frontPose.leftHip,
                    frontPose.rightHip
                  )}
                  fill={`url(#${gradTorso})`}
                />
                <circle
                  cx={frontPose.head[0]}
                  cy={frontPose.head[1]}
                  r="8.8"
                  fill={`url(#${gradTorso})`}
                  stroke="#94a3b8"
                  strokeWidth="1"
                />
              </g>

              {/* Left & Right Articulated Arms */}
              <g fill={`url(#${gradLimb})`} stroke="#f8fafc" strokeOpacity="0.28" strokeWidth="0.65">
                <path d={buildCapsuleLimb(frontPose.leftShoulder, frontPose.leftElbow, 5.0, 3.6, 0.55)} />
                <path d={buildCapsuleLimb(frontPose.leftElbow, frontPose.leftHand, 3.6, 2.5, 0.4)} />
                <path d={buildCapsuleLimb(frontPose.rightShoulder, frontPose.rightElbow, 5.0, 3.6, 0.55)} />
                <path d={buildCapsuleLimb(frontPose.rightElbow, frontPose.rightHand, 3.6, 2.5, 0.4)} />
              </g>

              {/* Bilateral Joint Pivot Markers */}
              <g fill="#0f172a" stroke="#94a3b8" strokeWidth="0.7" opacity="0.75">
                <circle cx={frontPose.leftShoulder[0]} cy={frontPose.leftShoulder[1]} r="2" />
                <circle cx={frontPose.rightShoulder[0]} cy={frontPose.rightShoulder[1]} r="2" />
                <circle cx={frontPose.leftElbow[0]} cy={frontPose.leftElbow[1]} r="1.8" />
                <circle cx={frontPose.rightElbow[0]} cy={frontPose.rightElbow[1]} r="1.8" />
              </g>

              {/* Bilateral 6.5 kg Dumbbells */}
              {spec.dumbbell === 'both-horizontal' && (
                <>
                  <DumbbellProp x={frontPose.leftHand[0]} y={frontPose.leftHand[1]} orientation="horizontal" accentColor={primaryColor} />
                  <DumbbellProp x={frontPose.rightHand[0]} y={frontPose.rightHand[1]} orientation="horizontal" accentColor={primaryColor} />
                </>
              )}
              {spec.dumbbell === 'both-vertical' && (
                <>
                  <DumbbellProp x={frontPose.leftHand[0]} y={frontPose.leftHand[1]} orientation="vertical" accentColor={primaryColor} />
                  <DumbbellProp x={frontPose.rightHand[0]} y={frontPose.rightHand[1]} orientation="vertical" accentColor={primaryColor} />
                </>
              )}
            </g>
          )}

          {/* Pulsing Target Muscle Glows */}
          <g pointerEvents="none">
            {muscleAnchors.map((m) => (
              <circle
                key={m.key}
                cx={m.x}
                cy={m.y}
                r={tempo.isPeak ? m.r * 1.18 : m.r}
                fill={`url(#${m.tone === 'amber' ? gradAmber : gradCyan})`}
                className="athlete-muscle-glow"
                style={{ animationPlayState: isPlaying && isVisible ? 'running' : 'paused' }}
              />
            ))}
          </g>
        </svg>

        {/* Top-Left Live Phase Indicator Pill */}
        <div
          className={`absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider transition-colors ${phaseBadgeClasses}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${phaseDotColor}`} />
          <span>{isPlaying ? tempo.phaseText : 'Paused'}</span>
        </div>

        {/* Top-Right Interactive Controls: Play/Pause & 1x / 0.5x Slow-Mo */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
            aria-label={speed === 1 ? 'Switch to 0.5x slow motion' : 'Switch to 1x normal speed'}
            className={`min-h-[28px] px-2 py-1 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 transition-transform duration-150 ease-out active:scale-95 ${
              speed === 0.5
                ? 'bg-cyan-950/90 border-cyan-400/60 text-cyan-300'
                : 'bg-slate-950/90 border-white/15 text-zinc-300 hover:border-amber-400/50'
            }`}
          >
            <Gauge size={11} />
            <span>{speed === 0.5 ? '0.5x' : '1x'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause form animation' : 'Play form animation'}
            className={`min-h-[28px] min-w-[28px] px-2 py-1 rounded-lg border flex items-center justify-center transition-transform duration-150 ease-out active:scale-95 ${
              isPlaying
                ? 'bg-slate-950/90 border-white/15 text-amber-400 hover:border-amber-400/60'
                : 'bg-amber-950/90 border-amber-400/60 text-amber-300'
            }`}
          >
            {isPlaying ? <Pause size={12} /> : <Play size={12} />}
          </button>
        </div>

        {/* Bottom-Left Target Muscle Tag & Equipment Pill */}
        {musclesLabel && (
          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="text-[10px] font-medium text-zinc-300/90 bg-slate-950/90 border border-white/10 px-2 py-0.5 rounded-md truncate">
              {musclesLabel}
            </span>
            {spec.dumbbell !== 'none' && (
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/40 text-amber-300 shrink-0">
                6.5 kg DB
              </span>
            )}
          </div>
        )}
      </div>

      {/* Concise Form Cues right under the stage */}
      {cues.length > 0 && (
        <ul className="space-y-1 px-1">
          {cues.slice(0, 3).map((cue, idx) => (
            <li key={idx} className="flex items-start gap-2 text-[11px] leading-snug text-zinc-300/90">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400/90 shrink-0 shadow-[0_0_6px_rgba(245,158,11,0.7)]" />
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

export default StrengthFormAnimation;
