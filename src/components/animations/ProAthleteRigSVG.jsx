import { memo, useEffect, useId, useRef, useState } from 'react';
import { Gauge, Pause, Play } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../features/i18n/LanguageContext';
import {
  buildAnatomicalMuscleShape,
  buildFrontTorsoGeometry,
  buildHandGeometry,
  buildHeadContours,
  buildInnerMuscleLine,
  buildLimbRimStroke,
  buildNeckTrapsPath,
  buildSideTorsoGeometry,
  buildSneakerGeometry,
  buildTaperedLimbPath,
  clamp,
  evaluateHumanTempo,
  fmt,
} from './proRigEngine';
import { PRO_RIG_POSES, resolveProRigId } from './proRigPoses';

/* ======================= V8.5 PRO MOTION V3 HELPERS ======================= */

const PUSH_EXERCISES = new Set([
  'db_floor_press',
  'decline_pushups',
  'push-ups',
  'db_floor_flyes',
  'db_overhead_press',
  'heavy_overhead_tricep_ext',
  'pike_pushups',
  'scapular_pushups',
  'handstand_shrugs',
  'heavy_goblet_squat',
  'bulgarian_split_squat',
  'heavy_sumo_squat',
  'heavy_weighted_glute_bridge',
  'glute_bridge',
  'single_leg_weighted_calf_raise',
]);

const PULL_EXERCISES = new Set([
  'pullups_chinups',
  'heavy_single_arm_row',
  'heavy_db_pullover',
  'heavy_db_shrugs',
  'single_arm_rear_delt_fly',
  'toe_pulls',
  'heel_pulls',
]);

const INVERTED_STACK_IDS = new Set([
  'freestanding_attempts',
  'chest_to_wall_hold',
  'wall_shoulder_taps',
  'handstand_shrugs',
  'toe_pulls',
  'heel_pulls',
  'wall_walk',
  'back_to_wall_kickups',
  'kickups_away_from_wall',
  'pike_hold',
  'pike_pushups',
]);

const STRAIGHT_LINE_IDS = new Set([
  'plank',
  'hollow_hold',
  'hollow_rocks',
  'scapular_pushups',
  'wall_plank',
  'decline_pushups',
  'push-ups',
]);

const SPINE_ANGLE_IDS = new Set([
  'heavy_goblet_squat',
  'bulgarian_split_squat',
  'db_rdl',
  'heavy_weighted_glute_bridge',
  'glute_bridge',
  'heavy_sumo_squat',
  'weighted_back_extension',
]);

function computeHeadPitchDeg(exerciseId, tempo, viewMode) {
  const rep = tempo?.repProgress ?? 0;
  const breath = tempo?.breath ?? 0.5;
  if (exerciseId === 'pullups_chinups') return -4.5 * rep;
  if (SPINE_ANGLE_IDS.has(exerciseId)) return viewMode === 'side' ? 4.2 * rep : 0;
  if (INVERTED_STACK_IDS.has(exerciseId)) return (breath - 0.5) * 4.2;
  if (STRAIGHT_LINE_IDS.has(exerciseId)) return 2.8 * rep - 1.2;
  if (exerciseId === 'heavy_single_arm_row' || exerciseId === 'single_arm_rear_delt_fly') {
    return 3.5 * rep;
  }
  return (rep - 0.5) * 4.0;
}

function getBreathCueInfo(exerciseId, tempo, tempoMode, t) {
  const phase = tempo?.phaseName || tempo?.phase || 'hold';
  if (tempoMode === 'isometric-hold' || phase === 'hold' || phase === 'reset') {
    return {
      text: t('v85.breathSteadyBrace'),
      active: phase === 'hold' && tempo?.isPeak,
    };
  }
  if (phase === 'peak') {
    return {
      text: t('v85.breathSqueeze'),
      active: true,
    };
  }
  if (phase === 'eccentric') {
    return {
      text: t('v85.breathInhaleLower'),
      active: false,
    };
  }
  if (PUSH_EXERCISES.has(exerciseId)) {
    return { text: t('v85.breathExhalePush'), active: true };
  }
  if (PULL_EXERCISES.has(exerciseId)) {
    return { text: t('v85.breathExhalePull'), active: true };
  }
  return { text: t('v85.breathExhaleLift'), active: true };
}

function buildProAlignmentOverlay(exerciseId, pose, floorY, t) {
  const viewMode = pose.view || 'side';
  const lines = [];
  const nodes = [];
  let label = t('v85.alignTrack');

  if (INVERTED_STACK_IDS.has(exerciseId) && viewMode === 'side' && pose.frontArm && pose.frontLeg) {
    label = t('v85.alignStack');
    const wristX = pose.frontArm.end[0];
    lines.push({ x1: wristX, y1: 14, x2: wristX, y2: floorY, kind: 'plumb' });
    lines.push({
      x1: pose.frontArm.end[0],
      y1: pose.frontArm.end[1],
      x2: pose.shoulder[0],
      y2: pose.shoulder[1],
      kind: 'chain',
    });
    lines.push({
      x1: pose.shoulder[0],
      y1: pose.shoulder[1],
      x2: pose.hip[0],
      y2: pose.hip[1],
      kind: 'chain',
    });
    lines.push({
      x1: pose.hip[0],
      y1: pose.hip[1],
      x2: pose.frontLeg.end[0],
      y2: pose.frontLeg.end[1],
      kind: 'chain',
    });
    nodes.push(pose.frontArm.end, pose.shoulder, pose.hip, pose.frontLeg.end);
  } else if (STRAIGHT_LINE_IDS.has(exerciseId) && viewMode === 'side' && pose.shoulder && pose.hip && pose.frontLeg) {
    label = t('v85.alignStraight');
    lines.push({
      x1: pose.shoulder[0],
      y1: pose.shoulder[1],
      x2: pose.hip[0],
      y2: pose.hip[1],
      kind: 'chain',
    });
    lines.push({
      x1: pose.hip[0],
      y1: pose.hip[1],
      x2: pose.frontLeg.end[0],
      y2: pose.frontLeg.end[1],
      kind: 'chain',
    });
    nodes.push(pose.shoulder, pose.hip, pose.frontLeg.end);
    if (pose.frontArm?.end) nodes.push(pose.frontArm.end);
  } else if (SPINE_ANGLE_IDS.has(exerciseId)) {
    label = t('v85.alignSpine');
    if (viewMode === 'side' && pose.hip && pose.shoulder && pose.frontLeg) {
      const footX = pose.frontLeg.end[0];
      lines.push({ x1: footX, y1: 24, x2: footX, y2: floorY, kind: 'plumb' });
      lines.push({
        x1: pose.hip[0],
        y1: pose.hip[1],
        x2: pose.shoulder[0],
        y2: pose.shoulder[1],
        kind: 'chain',
      });
      nodes.push(pose.shoulder, pose.hip, pose.frontLeg.mid, pose.frontLeg.end);
    } else if (viewMode === 'front' && pose.leftShoulder && pose.rightShoulder) {
      lines.push({ x1: 160, y1: 22, x2: 160, y2: floorY, kind: 'plumb' });
      lines.push({
        x1: pose.leftShoulder[0],
        y1: pose.leftShoulder[1],
        x2: pose.rightShoulder[0],
        y2: pose.rightShoulder[1],
        kind: 'chain',
      });
      nodes.push(pose.leftShoulder, pose.rightShoulder, pose.leftHip, pose.rightHip);
    }
  } else if (viewMode === 'front' && pose.leftShoulder && pose.rightShoulder) {
    label = t('v85.alignTrack');
    lines.push({
      x1: pose.leftShoulder[0] - 12,
      y1: pose.leftShoulder[1],
      x2: pose.rightShoulder[0] + 12,
      y2: pose.rightShoulder[1],
      kind: 'plumb',
    });
    if (pose.leftArm?.end && pose.rightArm?.end) {
      lines.push({
        x1: pose.rightArm.end[0],
        y1: Math.max(16, pose.rightArm.end[1] - 32),
        x2: pose.rightArm.end[0],
        y2: Math.min(floorY - 6, pose.rightArm.end[1] + 24),
        kind: 'chain',
      });
      nodes.push(pose.leftShoulder, pose.rightShoulder, pose.leftArm.mid, pose.rightArm.mid);
    }
  } else if (viewMode === 'supine-front' && pose.leftShoulder && pose.rightShoulder) {
    label = t('v85.alignTrack');
    lines.push({
      x1: pose.leftShoulder[0] - 18,
      y1: pose.leftShoulder[1],
      x2: pose.rightShoulder[0] + 18,
      y2: pose.rightShoulder[1],
      kind: 'plumb',
    });
    nodes.push(pose.leftShoulder, pose.rightShoulder, pose.leftArm.mid, pose.rightArm.mid);
  } else if (pose.shoulder && pose.hip) {
    label = t('v85.alignTrack');
    lines.push({
      x1: pose.hip[0],
      y1: pose.hip[1],
      x2: pose.shoulder[0],
      y2: pose.shoulder[1],
      kind: 'chain',
    });
    if (pose.frontArm?.mid && pose.frontArm?.end) {
      lines.push({
        x1: pose.frontArm.end[0],
        y1: Math.max(16, pose.frontArm.end[1] - 28),
        x2: pose.frontArm.end[0],
        y2: Math.min(floorY - 4, pose.frontArm.end[1] + 28),
        kind: 'plumb',
      });
      nodes.push(pose.shoulder, pose.frontArm.mid, pose.frontArm.end, pose.hip);
    }
  }

  return { lines, nodes, label };
}

/**
 * Clean Matte Charcoal Flat-Vector Hex Dumbbell Prop — pinned strictly to IK hand center.
 * Scaled naturally for `heavy` (13kg), `pair` (6.5kg), and `light` (5kg), with an optional
 * precision gripping finger wrap so the steel handle sits cleanly behind the closed fingers.
 */
function StudioDumbbellProp({
  x,
  y,
  tier = 'pair',
  orientation = 'horizontal',
  angle = 0,
  layer = 'front',
  showGripCap = true,
}) {
  const plateW = tier === 'heavy' ? 5.6 : tier === 'light' ? 3.6 : 4.4;
  const plateH = tier === 'heavy' ? 16.4 : tier === 'light' ? 10.6 : 13.0;
  const span = tier === 'heavy' ? 10.4 : tier === 'light' ? 7.6 : 8.8;
  const rot = (orientation === 'vertical' ? 90 : 0) + (Number(angle) || 0);
  const isBack = layer === 'back';

  return (
    <g transform={`translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(rot)})`} opacity={isBack ? '0.88' : '1'}>
      {/* Clean brushed steel handle */}
      <rect
        x={-span}
        y="-1.85"
        width={span * 2}
        height="3.7"
        rx="1.5"
        fill="#94A3B8"
      />
      {/* Subtle collar sleeves */}
      <rect x={-span + 1.4} y="-2.8" width="2.0" height="5.6" rx="0.8" fill="#64748B" />
      <rect x={span - 3.4} y="-2.8" width="2.0" height="5.6" rx="0.8" fill="#64748B" />

      {/* Left matte charcoal hex plate + crisp bevel highlight */}
      <rect
        x={-span - plateW + 1.4}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="1.8"
        fill={isBack ? '#1E293B' : '#334155'}
      />
      <rect
        x={-span - plateW + 2.0}
        y={-plateH / 2 + 1.4}
        width="1.4"
        height={plateH - 2.8}
        rx="0.6"
        fill="#475569"
      />

      {/* Right matte charcoal hex plate + crisp bevel highlight */}
      <rect
        x={span - 1.4}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="1.8"
        fill={isBack ? '#1E293B' : '#334155'}
      />
      <rect
        x={span - 0.6}
        y={-plateH / 2 + 1.4}
        width="1.4"
        height={plateH - 2.8}
        rx="0.6"
        fill="#475569"
      />

      {/* Precision gripping finger & knuckle wrap in front of steel handle */}
      {showGripCap && !isBack && (
        <g>
          <rect
            x="-3.3"
            y="-2.75"
            width="6.6"
            height="5.5"
            rx="2.3"
            fill="#F2B191"
            stroke="#D58B6B"
            strokeWidth="0.5"
          />
          <line x1="-1.1" y1="-2.2" x2="-1.1" y2="2.2" stroke="#D58B6B" strokeWidth="0.45" opacity="0.7" />
          <line x1="1.1" y1="-2.2" x2="1.1" y2="2.2" stroke="#D58B6B" strokeWidth="0.45" opacity="0.7" />
        </g>
      )}
    </g>
  );
}

/**
 * Minimalist Matte Charcoal Circular 2 kg Weight Plate Prop.
 * Supports single-plate face view (`plate_wrist_curls`) and dual-plate edge pinch (`double_plate_pinch_hold`).
 */
function StudioPlateProp({
  x,
  y,
  doubleStack = false,
  orientation = 'face',
  angle = 0,
  radius = 9.4,
}) {
  if (doubleStack || orientation === 'edge') {
    const h = radius * 2.12;
    return (
      <g transform={`translate(${fmt(x)}, ${fmt(y + h * 0.42)}) rotate(${fmt(angle)})`}>
        <rect
          x="-4.3"
          y={fmt(-h / 2)}
          width="3.7"
          height={fmt(h)}
          rx="1.4"
          fill="#334155"
        />
        <rect
          x="0.6"
          y={fmt(-h / 2)}
          width="3.7"
          height={fmt(h)}
          rx="1.4"
          fill="#475569"
        />
        <line
          x1="0"
          y1={fmt(-h / 2 + 2)}
          x2="0"
          y2={fmt(h / 2 - 2)}
          stroke="#94A3B8"
          strokeWidth="0.7"
        />
      </g>
    );
  }

  return (
    <g transform={`translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)})`}>
      <circle cx="0" cy="0" r={fmt(radius)} fill="#334155" />
      <circle
        cx="0"
        cy="0"
        r={fmt(radius * 0.68)}
        fill="none"
        stroke="#64748B"
        strokeWidth="0.9"
      />
      <circle
        cx="0"
        cy="0"
        r={fmt(radius * 0.26)}
        fill="#F8FAFC"
        stroke="#94A3B8"
        strokeWidth="0.9"
      />
    </g>
  );
}

/**
 * Clean Architectural Flat-Vector Studio Pull-Up Bar & Frame
 */
function StudioPullupBarProp({ pullupBar }) {
  if (!pullupBar) return null;
  const barY = pullupBar.y ?? 26;
  const floorY = pullupBar.floorY ?? 178;
  const leftX = pullupBar.leftX ?? 60;
  const rightX = pullupBar.rightX ?? 260;

  return (
    <g>
      {/* Clean slate vertical uprights */}
      <rect
        x={fmt(leftX - 3.2)}
        y="8"
        width="6.4"
        height={fmt(floorY - 8)}
        rx="1.6"
        fill="#CBD5E1"
      />
      <rect
        x={fmt(rightX - 3.2)}
        y="8"
        width="6.4"
        height={fmt(floorY - 8)}
        rx="1.6"
        fill="#CBD5E1"
      />
      {/* Corner gusset braces */}
      <path
        d={`M ${fmt(leftX + 3.2)} ${fmt(barY + 2.8)} L ${fmt(leftX + 15)} ${fmt(barY + 2.8)} L ${fmt(leftX + 3.2)} ${fmt(barY + 14)} Z`}
        fill="#94A3B8"
        opacity="0.6"
      />
      <path
        d={`M ${fmt(rightX - 3.2)} ${fmt(barY + 2.8)} L ${fmt(rightX - 15)} ${fmt(barY + 2.8)} L ${fmt(rightX - 3.2)} ${fmt(barY + 14)} Z`}
        fill="#94A3B8"
        opacity="0.6"
      />
      {/* Matte charcoal overhead pull-up bar */}
      <rect
        x={fmt(leftX - 5)}
        y={fmt(barY - 2.8)}
        width={fmt(rightX - leftX + 10)}
        height="5.6"
        rx="2.8"
        fill="#334155"
      />
      {/* Subtle steel top edge highlight */}
      <line
        x1={fmt(leftX + 4)}
        y1={fmt(barY - 1.2)}
        x2={fmt(rightX - 4)}
        y2={fmt(barY - 1.2)}
        stroke="#94A3B8"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      {/* Grip sleeves */}
      <rect x="106" y={fmt(barY - 3.1)} width="22" height="6.2" rx="1.8" fill="#1F2937" />
      <rect x="192" y={fmt(barY - 3.1)} width="22" height="6.2" rx="1.8" fill="#1F2937" />
    </g>
  );
}

/**
 * Clean Minimalist Studio Bench / Elevated Box Prop
 */
function StudioBenchProp({ bench }) {
  if (!bench) return null;
  const { x, width, topY, floorY } = bench;
  const legH = floorY - topY - 10;
  return (
    <g>
      <ellipse
        cx={x + width * 0.5}
        cy={floorY + 1}
        rx={width * 0.52}
        ry="3.8"
        fill="#CBD5E1"
        opacity="0.7"
      />
      <rect
        x={x + 7}
        y={topY + 9}
        width="5"
        height={legH}
        rx="1.5"
        fill="#94A3B8"
      />
      <rect
        x={x + width - 12}
        y={topY + 9}
        width="5"
        height={legH}
        rx="1.5"
        fill="#94A3B8"
      />
      <rect
        x={x + 12}
        y={topY + 24}
        width={width - 24}
        height="2.8"
        rx="1"
        fill="#CBD5E1"
      />
      {/* Matte charcoal bench cushion */}
      <rect
        x={x}
        y={topY}
        width={width}
        height="10"
        rx="3.2"
        fill="#334155"
      />
      <line
        x1={x + 5}
        y1={topY + 1.6}
        x2={x + width - 5}
        y2={topY + 1.6}
        stroke="#64748B"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Clean Light Architectural Studio Vertical Wall Edge (Wall Handstand Drills)
 */
function StudioWallProp({ wall, isDark = false }) {
  if (!wall) return null;
  const side = wall.side === 'right' ? 'right' : 'left';
  const floorY = wall.floorY ?? 174;
  const x = wall.x ?? (side === 'left' ? 76 : 244);
  const panelX = side === 'left' ? 0 : x;
  const panelW = side === 'left' ? x : 320 - x;
  const edgeX = x;

  return (
    <g>
      <rect
        x={fmt(panelX)}
        y="0"
        width={fmt(panelW)}
        height={fmt(floorY)}
        fill={isDark ? '#1E2B42' : '#E2E8F0'}
      />
      {/* Subtle architectural panel lines */}
      <g stroke={isDark ? '#2B3C59' : '#CBD5E1'} strokeWidth="0.8" opacity="0.7">
        <line x1={fmt(panelX + 4)} y1="46" x2={fmt(panelX + panelW - 4)} y2="46" />
        <line x1={fmt(panelX + 4)} y1="96" x2={fmt(panelX + panelW - 4)} y2="96" />
        <line x1={fmt(panelX + 4)} y1="144" x2={fmt(panelX + panelW - 4)} y2="144" />
      </g>
      {/* Clean crisp wall contact edge */}
      <line
        x1={fmt(edgeX)}
        y1="0"
        x2={fmt(edgeX)}
        y2={fmt(floorY)}
        stroke={isDark ? '#475569' : '#94A3B8'}
        strokeWidth="2.2"
      />
      {/* Baseboard trim */}
      <rect
        x={fmt(side === 'left' ? edgeX - 5 : edgeX)}
        y={fmt(floorY - 8)}
        width="5"
        height="8"
        fill={isDark ? '#334155' : '#CBD5E1'}
      />
    </g>
  );
}

/**
 * Minimalist Slate Studio Floor Mat (side profile OR wide perspective mat)
 */
function StudioMatProp({ mat, isDark = false }) {
  if (!mat) return null;
  if (mat.perspective) {
    const { topY, bottomY, topW, bottomW, cx = 160 } = mat;
    const pts = [
      `${fmt(cx - topW / 2)},${fmt(topY)}`,
      `${fmt(cx + topW / 2)},${fmt(topY)}`,
      `${fmt(cx + bottomW / 2)},${fmt(bottomY)}`,
      `${fmt(cx - bottomW / 2)},${fmt(bottomY)}`,
    ].join(' ');
    return (
      <g>
        <polygon
          points={pts}
          fill={isDark ? '#243450' : '#E2E8F0'}
          stroke={isDark ? '#334769' : '#CBD5E1'}
          strokeWidth="1"
        />
        <line
          x1={fmt(cx - topW * 0.44)}
          y1={fmt(topY + 3)}
          x2={fmt(cx + topW * 0.44)}
          y2={fmt(topY + 3)}
          stroke="#FFFFFF"
          strokeOpacity={isDark ? '0.18' : '0.65'}
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>
    );
  }
  return (
    <g>
      <rect
        x={mat.x}
        y={mat.y}
        width={mat.width}
        height="4.4"
        rx="2.2"
        fill={isDark ? '#334155' : '#475569'}
      />
      <line
        x1={mat.x + 6}
        y1={mat.y + 1.2}
        x2={mat.x + mat.width - 6}
        y2={mat.y + 1.2}
        stroke="#64748B"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * V8 Play Store Flat-Vector Studio Anatomical Athlete Renderer (51/51 Exercises).
 * - Pure bright studio canvas (`#F8FAFC`) with soft `#EFF3F8` floor plane & `#CBD5E1` contact shadows
 * - Natural warm flat skin (`#EFA989` front / `#DC9272` back depth)
 * - Sky-Royal athletic tank top (`#3B9EE8` / `#257DC5`), charcoal shorts (`#1F2937`), hair (`#374151`), sneakers (`#4B5563` + `#E5E7EB` sole)
 * - Crisp `#38BDF8` directional motion arrows & clean low-opacity `#EF4444` target-muscle tint
 * - ZERO text labels, watermarks, or cluttered badges overlaid on the athlete
 */
export const ProAthleteRigSVG = memo(function ProAthleteRigSVG({
  exerciseId,
  exerciseName,
  variant = 'strength',
  isPlaying: externalPlaying = true,
  isRest = false,
  defaultSpeed = 1,
  slowTempo = false,
  showControls = true,
  minimal = false,
  showBreathCue = false,
  showAlignment = false,
  cues = [],
  compact = false,
  videoSrc = null,
}) {
  const uid = useId().replace(/:/g, '');
  const { isDark } = useTheme();
  const { t } = useLanguage();
  const resolvedId = resolveProRigId(exerciseId);
  const rigSpec = resolvedId ? PRO_RIG_POSES[resolvedId] : null;

  const [localPlaying, setLocalPlaying] = useState(externalPlaying);
  const [speed, setSpeed] = useState(defaultSpeed === 0.5 ? 0.5 : 1);
  const [isVisible, setIsVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [progress, setProgress] = useState(() => (prefersReducedMotion ? 0.42 : 0));

  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const lastTickRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setPrefersReducedMotion(Boolean(e.matches));
    setPrefersReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    setLocalPlaying(externalPlaying);
  }, [externalPlaying]);

  useEffect(() => {
    setSpeed(defaultSpeed === 0.5 ? 0.5 : 1);
  }, [defaultSpeed, exerciseId]);

  useEffect(() => {
    setProgress(prefersReducedMotion ? 0.42 : 0);
    lastTickRef.current = null;
  }, [exerciseId, prefersReducedMotion]);

  // Auto-pause offscreen animations cleanly via IntersectionObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const effectivePlaying = localPlaying && isVisible && !prefersReducedMotion;

  useEffect(() => {
    const v = videoRef.current;
    if (!videoSrc || !v) return;
    v.playbackRate = speed;
    if (effectivePlaying) {
      v.play?.().catch(() => {});
    } else {
      v.pause?.();
    }
  }, [videoSrc, effectivePlaying, speed]);

  const baseCycleMs = rigSpec?.cycleMs || 3200;
  const tempoMultiplier = slowTempo ? 1.38 : 1;
  const restMultiplier = isRest ? 1.55 : 1;
  const effectiveCycleMs = (baseCycleMs * tempoMultiplier * restMultiplier) / speed;

  useEffect(() => {
    if (videoSrc || !rigSpec || !effectivePlaying || typeof window === 'undefined') {
      lastTickRef.current = null;
      return undefined;
    }

    let rafId;
    const tick = (timestamp) => {
      if (lastTickRef.current !== null) {
        const dt = Math.min(timestamp - lastTickRef.current, 110);
        setProgress((prev) => (prev + dt / effectiveCycleMs) % 1);
      }
      lastTickRef.current = timestamp;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [videoSrc, rigSpec, effectivePlaying, effectiveCycleMs]);

  if (!rigSpec && !videoSrc) return null;

  const tempo = rigSpec
    ? evaluateHumanTempo(progress, rigSpec.tempoProfile, slowTempo)
    : {
        repProgress: 0,
        phaseLabel: 'LIVE FORM',
        phaseKind: 'active',
        muscleActivation: 0.7,
        breath: 0.5,
        isPeak: false,
      };
  const pose = rigSpec ? rigSpec.evaluatePose(tempo) : null;

  const renderAthleteSVG = () => {
    if (!pose) return null;
    const viewMode = pose.view || 'side';
    const limScale = pose.scaleLimb || 1;
    const floorY = pose.floorY || rigSpec.floorY || 174;
    const act = clamp(tempo.intensity ?? tempo.muscleActivation ?? 0.6, 0, 1);

    const backProps = (pose.props || []).filter((p) => p.layer === 'back');
    const frontProps = (pose.props || []).filter((p) => p.layer !== 'back');

    /* --------- V8.5 Living Secondary Kinematics & Peak Flex Boost --------- */
    const activeMuscleSet = new Set((pose.muscles || []).map((m) => m.id));
    const armFlexBoost =
      activeMuscleSet.has('biceps') || activeMuscleSet.has('triceps') ? act * 1.55 : act * 0.35;
    const forearmFlexBoost = activeMuscleSet.has('forearms') ? act * 1.0 : 0;
    const thighFlexBoost =
      activeMuscleSet.has('quads') || activeMuscleSet.has('hamstrings') ? act * 1.75 : act * 0.3;
    const calfFlexBoost = activeMuscleSet.has('calves') ? act * 1.35 : 0;
    const torsoFlexBoost =
      activeMuscleSet.has('chest') || activeMuscleSet.has('upper_back') || activeMuscleSet.has('core')
        ? act * 0.45
        : 0;

    // Thoracic breathing expansion (~1.0%–1.5%) + organic peak shimmer
    const breathWave = 0.5 - 0.5 * Math.cos(progress * Math.PI * 2);
    const livingBreath = (pose.breath ?? 0) + breathWave * 0.42 + torsoFlexBoost;
    const headPitchDeg = computeHeadPitchDeg(resolvedId, tempo, viewMode);
    const peakShimmerY = (tempo.shimmer || 0) * 0.65;
    const hasPullupBar = Boolean(rigSpec.stage?.pullupBar);

    /* --------- Precompute Exact View Geometry (shared with Zero-Overflow <clipPath>) --------- */
    let geom = null;
    if (viewMode === 'supine-front') {
      geom = {
        lUpper: buildTaperedLimbPath(pose.leftArm.root, pose.leftArm.mid, 'upperArm', 0.96, 1, armFlexBoost),
        lFore: buildTaperedLimbPath(pose.leftArm.mid, pose.leftArm.end, 'forearm', 0.96, 1, forearmFlexBoost),
        rUpper: buildTaperedLimbPath(pose.rightArm.root, pose.rightArm.mid, 'upperArm', 0.96, -1, armFlexBoost),
        rFore: buildTaperedLimbPath(pose.rightArm.mid, pose.rightArm.end, 'forearm', 0.96, -1, forearmFlexBoost),
        lHand: buildHandGeometry(pose.leftArm.end, 0, 'fist', -1, 0.96),
        rHand: buildHandGeometry(pose.rightArm.end, 0, 'fist', 1, 0.96),
        lThigh: buildTaperedLimbPath(pose.leftHip, pose.leftKnee, 'thigh', 0.96, -1, thighFlexBoost * 0.5),
        lShin: buildTaperedLimbPath(pose.leftKnee, pose.leftAnkle, 'calf', 0.98, 1, calfFlexBoost),
        rThigh: buildTaperedLimbPath(pose.rightHip, pose.rightKnee, 'thigh', 0.96, 1, thighFlexBoost * 0.5),
        rShin: buildTaperedLimbPath(pose.rightKnee, pose.rightAnkle, 'calf', 0.98, -1, calfFlexBoost),
        headGeom: buildHeadContours(pose.head, [160, 134], 1, true, 0.92, headPitchDeg * 0.4),
      };
    } else if (viewMode === 'front') {
      const shimmerHead = [pose.head[0], pose.head[1] + peakShimmerY];
      geom = {
        torso: buildFrontTorsoGeometry(
          pose.leftShoulder,
          pose.rightShoulder,
          pose.leftHip,
          pose.rightHip,
          livingBreath
        ),
        headGeom: buildHeadContours(shimmerHead, pose.neckBase, 1, true, 1, headPitchDeg * 0.35),
        neckTraps: buildNeckTrapsPath(pose.neckBase, shimmerHead, 1.04),
        lThigh: buildTaperedLimbPath(pose.leftLeg.root, pose.leftLeg.mid, 'thigh', 0.95, -1, thighFlexBoost),
        lCalf: buildTaperedLimbPath(pose.leftLeg.mid, pose.leftLeg.end, 'calf', 0.98, 1, calfFlexBoost),
        rThigh: buildTaperedLimbPath(pose.rightLeg.root, pose.rightLeg.mid, 'thigh', 0.95, 1, thighFlexBoost),
        rCalf: buildTaperedLimbPath(pose.rightLeg.mid, pose.rightLeg.end, 'calf', 0.98, -1, calfFlexBoost),
        lUpper: buildTaperedLimbPath(pose.leftArm.root, pose.leftArm.mid, 'upperArm', 0.96, 1, armFlexBoost),
        lFore: buildTaperedLimbPath(pose.leftArm.mid, pose.leftArm.end, 'forearm', 0.96, 1, forearmFlexBoost),
        rUpper: buildTaperedLimbPath(pose.rightArm.root, pose.rightArm.mid, 'upperArm', 0.98, -1, armFlexBoost),
        rFore: buildTaperedLimbPath(pose.rightArm.mid, pose.rightArm.end, 'forearm', 0.98, -1, forearmFlexBoost),
        lHand: buildHandGeometry(pose.leftArm.end, pose.leftHandAngle ?? 0, pose.leftHandStyle ?? 'open', -1),
        rHand: buildHandGeometry(pose.rightArm.end, pose.rightHandAngle ?? 0, pose.rightHandStyle ?? 'fist', 1),
        isHangingFeet: pose.frontViewSneakers === 'hanging',
        isSeatedFeet: pose.frontViewSneakers === 'seated',
      };
    } else {
      const shimmerHead = [pose.head[0], pose.head[1] + peakShimmerY];
      geom = {
        torso: buildSideTorsoGeometry(
          pose.shoulder,
          pose.hip,
          pose.chestDir ?? 1,
          livingBreath,
          limScale
        ),
        headGeom: buildHeadContours(
          shimmerHead,
          pose.neckBase,
          pose.headFacing ?? 1,
          false,
          limScale,
          headPitchDeg
        ),
        neckTraps: buildNeckTrapsPath(pose.neckBase, shimmerHead, limScale),
        // Far-side / Background Limbs
        bThigh: buildTaperedLimbPath(pose.backLeg.root, pose.backLeg.mid, 'thigh', 0.93 * limScale, 1, thighFlexBoost * 0.6),
        bCalf: buildTaperedLimbPath(pose.backLeg.mid, pose.backLeg.end, 'calf', 0.93 * limScale, 1, calfFlexBoost * 0.6),
        bUpper: buildTaperedLimbPath(pose.backArm.root, pose.backArm.mid, 'upperArm', 0.92 * limScale, 1, armFlexBoost * 0.6),
        bFore: buildTaperedLimbPath(pose.backArm.mid, pose.backArm.end, 'forearm', 0.92 * limScale, 1, forearmFlexBoost * 0.6),
        bSneaker: buildSneakerGeometry(
          pose.backLeg.end,
          pose.backSneaker?.angle ?? 0,
          pose.backSneaker?.facing ?? 1,
          pose.backSneaker?.scale ?? 0.9
        ),
        bHand: buildHandGeometry(
          pose.backArm.end,
          pose.backHandAngle ?? 0,
          pose.backHandStyle ?? 'fist',
          pose.backHandFacing ?? pose.headFacing ?? 1,
          limScale
        ),
        // Near-side / Foreground Limbs (full peak-flex belly expansion!)
        fThigh: buildTaperedLimbPath(pose.frontLeg.root, pose.frontLeg.mid, 'thigh', limScale, 1, thighFlexBoost),
        fCalf: buildTaperedLimbPath(pose.frontLeg.mid, pose.frontLeg.end, 'calf', limScale, 1, calfFlexBoost),
        fUpper: buildTaperedLimbPath(pose.frontArm.root, pose.frontArm.mid, 'upperArm', limScale, 1, armFlexBoost),
        fFore: buildTaperedLimbPath(pose.frontArm.mid, pose.frontArm.end, 'forearm', limScale, 1, forearmFlexBoost),
        fSneaker: buildSneakerGeometry(
          pose.frontLeg.end,
          pose.frontSneaker?.angle ?? 0,
          pose.frontSneaker?.facing ?? 1,
          pose.frontSneaker?.scale ?? 0.96
        ),
        fHand: buildHandGeometry(
          pose.frontArm.end,
          pose.frontHandAngle ?? 0,
          pose.frontHandStyle ?? 'fist',
          pose.frontHandFacing ?? pose.headFacing ?? 1,
          limScale
        ),
      };
    }

    /* --------- Phase-Synced Living Arrow Telemetry --------- */
    const arrowDir = tempo.phaseName === 'eccentric' ? 1 : -1;
    const liveDashOffset = fmt(((progress * 48) % 17) * arrowDir);
    const liveArrowOpacity = fmt(clamp(0.45 + act * 0.55, 0.45, 1.0));
    const liveArrowColor = isDark ? '#38BDF8' : act > 0.72 ? '#0D5BFF' : '#38BDF8';
    const isIsoHold = (rigSpec.tempoProfile?.mode || '') === 'isometric-hold';

    /* --------- Optional Pro Alignment Overlay (Full Player & Form Guide ONLY) --------- */
    const alignmentOverlay =
      showAlignment && !compact
        ? buildProAlignmentOverlay(resolvedId, pose, floorY, t)
        : null;

    /* --------- Dynamic Ground Contact Shadow Physics --------- */
    const contactYs = [];
    if (viewMode === 'front') {
      if (pose.leftLeg?.end) contactYs.push(pose.leftLeg.end[1] + 4.8);
      if (pose.rightLeg?.end) contactYs.push(pose.rightLeg.end[1] + 4.8);
    } else if (viewMode === 'supine-front') {
      if (pose.leftAnkle) contactYs.push(pose.leftAnkle[1] + 4.5);
      if (pose.rightAnkle) contactYs.push(pose.rightAnkle[1] + 4.5);
    } else {
      if (pose.frontLeg?.end) contactYs.push(pose.frontLeg.end[1] + 4.5);
      if (pose.backLeg?.end) contactYs.push(pose.backLeg.end[1] + 4.5);
      if (pose.frontArm?.end) contactYs.push(pose.frontArm.end[1] + 3.0);
      if (pose.backArm?.end) contactYs.push(pose.backArm.end[1] + 3.0);
      if (pose.hip) contactYs.push(pose.hip[1] + 8.0);
    }
    const lowestContactY = contactYs.length ? Math.max(...contactYs) : floorY;
    const airborneElevation = Math.max(0, floorY - lowestContactY);
    const elevationRxFactor = airborneElevation > 6 ? clamp(1 - airborneElevation / 135, 0.54, 0.96) : 1;
    const elevationOpacityFactor = airborneElevation > 6 ? clamp(1 - airborneElevation / 80, 0.24, 0.92) : 1;

    const computedShadow = pose.shadow
      ? {
          cx: pose.shadow.cx,
          cy: pose.shadow.cy ?? floorY + 1.2,
          rx: pose.shadow.rx * elevationRxFactor,
          ry: pose.shadow.ry * (airborneElevation > 6 ? 0.84 : 1),
          opacity: clamp((pose.shadow.opacity ?? 0.55) * 1.12 * elevationOpacityFactor, 0.16, 0.72),
        }
      : null;

    return (
      <svg
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`${exerciseName || exerciseId} exercise form animation`}
      >
        <defs>
          {/* Warm Flat-Vector Athletic Skin — Foreground (#F2B191 / #F0AD8C) */}
          <linearGradient id={`stSkinF_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F2B191" />
            <stop offset="56%" stopColor="#F0AD8C" />
            <stop offset="100%" stopColor="#E49A7A" />
          </linearGradient>

          {/* Warm Flat-Vector Athletic Skin — Far-Side Depth (#D68D6D) */}
          <linearGradient id={`stSkinB_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D68D6D" />
            <stop offset="100%" stopColor="#C77E5E" />
          </linearGradient>

          {/* Clean Royal-Sky Athletic Tank Top (#2E8BE8 -> #1D6FD1) */}
          <linearGradient id={`stTank_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2E8BE8" />
            <stop offset="68%" stopColor="#247DDD" />
            <stop offset="100%" stopColor="#1D6FD1" />
          </linearGradient>

          {/* Matte Charcoal Training Shorts — Foreground (#1E293B) */}
          <linearGradient id={`stShorts_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#273449" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>

          {/* Crisp Phase-Synced Motion Arrowhead */}
          <marker
            id={`stArrow_${uid}`}
            viewBox="0 0 10 10"
            refX="6"
            refY="5"
            markerWidth="5.2"
            markerHeight="5.2"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={liveArrowColor} />
          </marker>

          {/* ZERO-OVERFLOW BODY SILHOUETTE CLIP PATH FOR TARGET MUSCLE HIGHLIGHTS */}
          <clipPath id={`bodyClip_${uid}`}>
            {viewMode === 'supine-front' ? (
              <>
                <path d={pose.torsoBasePath} />
                <path d={pose.tankPath} />
                <path d={pose.shortsPath} />
                <path d={geom.lThigh} />
                <path d={geom.rThigh} />
                <path d={geom.lShin} />
                <path d={geom.rShin} />
                <circle cx={fmt(pose.leftShoulder[0])} cy={fmt(pose.leftShoulder[1])} r="6.2" />
                <circle cx={fmt(pose.rightShoulder[0])} cy={fmt(pose.rightShoulder[1])} r="6.2" />
                <path d={geom.lUpper} />
                <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="4.0" />
                <path d={geom.lFore} />
                <path d={geom.rUpper} />
                <circle cx={fmt(pose.rightArm.mid[0])} cy={fmt(pose.rightArm.mid[1])} r="4.0" />
                <path d={geom.rFore} />
              </>
            ) : viewMode === 'front' ? (
              <>
                <path d={geom.neckTraps} />
                <path d={geom.torso.torsoPath} />
                <path d={geom.torso.tankPath} />
                <path d={geom.torso.shortsPath} />
                <path d={geom.lThigh} />
                <circle cx={fmt(pose.leftLeg.mid[0])} cy={fmt(pose.leftLeg.mid[1])} r="5.0" />
                <path d={geom.lCalf} />
                <path d={geom.rThigh} />
                <circle cx={fmt(pose.rightLeg.mid[0])} cy={fmt(pose.rightLeg.mid[1])} r="5.0" />
                <path d={geom.rCalf} />
                <circle cx={fmt(pose.leftShoulder[0])} cy={fmt(pose.leftShoulder[1])} r="6.5" />
                <circle cx={fmt(pose.rightShoulder[0])} cy={fmt(pose.rightShoulder[1])} r="6.5" />
                <path d={geom.lUpper} />
                <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="4.1" />
                <path d={geom.lFore} />
                <path d={geom.rUpper} />
                <circle cx={fmt(pose.rightArm.mid[0])} cy={fmt(pose.rightArm.mid[1])} r="4.1" />
                <path d={geom.rFore} />
              </>
            ) : (
              <>
                <path d={geom.neckTraps} />
                <path d={geom.torso.torsoPath} />
                <path d={geom.torso.tankPath} />
                <path d={geom.torso.shortsPath} />
                <path d={geom.bThigh} />
                <path d={geom.bCalf} />
                <path d={geom.bUpper} />
                <path d={geom.bFore} />
                <path d={geom.fThigh} />
                <circle cx={fmt(pose.frontLeg.mid[0])} cy={fmt(pose.frontLeg.mid[1])} r={fmt(5.0 * limScale)} />
                <path d={geom.fCalf} />
                <circle cx={fmt(pose.shoulder[0])} cy={fmt(pose.shoulder[1])} r={fmt(6.0 * limScale)} />
                <path d={geom.fUpper} />
                <circle cx={fmt(pose.frontArm.mid[0])} cy={fmt(pose.frontArm.mid[1])} r={fmt(4.0 * limScale)} />
                <path d={geom.fFore} />
              </>
            )}
          </clipPath>
        </defs>

        {/* 1. CLEAN STUDIO BACKDROP & FLOOR PLANE (Light #F8FAFC / Night Midnight Slate #162033) */}
        <rect x="0" y="0" width="320" height="200" fill={isDark ? '#162033' : '#F8FAFC'} />
        <rect x="0" y={floorY} width="320" height={200 - floorY} fill={isDark ? '#1E2B42' : '#EFF3F8'} />
        <line x1="0" y1={floorY} x2="320" y2={floorY} stroke={isDark ? '#283754' : '#E2E8F0'} strokeWidth="1" />

        {/* Stage Wall, Pull-Up Bar, Bench & Mat */}
        <StudioWallProp wall={rigSpec.stage?.wall} isDark={isDark} />
        <StudioPullupBarProp pullupBar={rigSpec.stage?.pullupBar} />
        <StudioBenchProp bench={rigSpec.stage?.bench} />
        <StudioMatProp mat={rigSpec.stage?.mat} isDark={isDark} />

        {/* 2. DYNAMIC GROUND CONTACT SHADOW (#CBD5E1 Light / #0B1120 Night — auto-softens when airborne) */}
        {computedShadow && (
          <ellipse
            cx={fmt(computedShadow.cx)}
            cy={fmt(computedShadow.cy)}
            rx={fmt(computedShadow.rx)}
            ry={fmt(computedShadow.ry)}
            fill={isDark ? '#0B1120' : '#CBD5E1'}
            opacity={fmt(isDark ? clamp(computedShadow.opacity * 1.1, 0.22, 0.72) : computedShadow.opacity)}
          />
        )}

        {/* 3. PHASE-SYNCED LIVING DIRECTIONAL ARROWS (GLIDING FLOW + BREATH PULSE) */}
        {(pose.guides || []).map((g, idx) => {
          if (g.type === 'line') {
            return (
              <line
                key={idx}
                x1={fmt(g.x1)}
                y1={fmt(g.y1)}
                x2={fmt(g.x2)}
                y2={fmt(g.y2)}
                stroke={liveArrowColor}
                strokeOpacity={fmt(clamp(0.32 + breathWave * 0.25, 0.3, 0.62))}
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
            );
          }
          if (g.type === 'arrow') {
            return (
              <line
                key={idx}
                x1={fmt(g.x1)}
                y1={fmt(g.y1)}
                x2={fmt(g.x2)}
                y2={fmt(g.y2)}
                stroke={liveArrowColor}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeDasharray="5.5 3"
                strokeDashoffset={liveDashOffset}
                markerStart={`url(#stArrow_${uid})`}
                markerEnd={`url(#stArrow_${uid})`}
                opacity={liveArrowOpacity}
              />
            );
          }
          if (g.type === 'arc') {
            return (
              <path
                key={idx}
                d={g.d}
                fill="none"
                stroke={liveArrowColor}
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeDasharray="5.5 3"
                strokeDashoffset={liveDashOffset}
                markerStart={g.bidirectional ? `url(#stArrow_${uid})` : undefined}
                markerEnd={g.noMarker ? undefined : `url(#stArrow_${uid})`}
                opacity={liveArrowOpacity}
              />
            );
          }
          return null;
        })}

        {/* Serene opposing stabilization cue for isometric holds without directional arrows */}
        {isIsoHold && !(pose.guides || []).some((g) => g.type === 'arrow' || g.type === 'arc') && (
          <line
            x1="286"
            y1="96"
            x2="286"
            y2="68"
            stroke={liveArrowColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="4 3"
            strokeDashoffset={fmt(-((progress * 32) % 14))}
            markerEnd={`url(#stArrow_${uid})`}
            opacity={fmt(clamp(0.4 + breathWave * 0.45, 0.38, 0.85))}
          />
        )}

        {/* 4 & 5. STRICT 2.5D DEPTH-LAYERED ANATOMICAL VECTOR V2 ATHLETE */}
        {viewMode === 'supine-front' ? (
          /* ========= ELEVATED SUPINE FRONT VIEW (e.g., Dumbbell Floor Chest Flyes) ========= */
          <g>
            {/* Back Props (if any) */}
            {backProps.map((prop, idx) =>
              prop.type === 'dumbbell' ? (
                <StudioDumbbellProp key={`bp-${idx}`} {...prop} />
              ) : prop.type === 'plate' ? (
                <StudioPlateProp key={`bp-${idx}`} {...prop} />
              ) : null
            )}

            {/* Head */}
            <g transform={geom.headGeom.transform}>
              <path d={geom.headGeom.skullPath} fill={`url(#stSkinF_${uid})`} />
              <path d={geom.headGeom.hairPath} fill="#1F2937" />
            </g>

            {/* Seamless Upper Chest, Shoulders & Torso Base */}
            <path d={pose.torsoBasePath} fill={`url(#stSkinF_${uid})`} />
            {/* Royal-Sky Athletic Tank */}
            <path d={pose.tankPath} fill={`url(#stTank_${uid})`} />

            {/* Bent Knees & Shins */}
            <g fill={`url(#stSkinB_${uid})`}>
              <path d={geom.lThigh} />
              <path d={geom.rThigh} />
            </g>
            {/* Charcoal Training Shorts layered cleanly over hip/thigh seam */}
            <path d={pose.shortsPath} fill={`url(#stShorts_${uid})`} />

            <g fill={`url(#stSkinF_${uid})`}>
              <path d={geom.lShin} />
              <path d={geom.rShin} />
              <circle cx={fmt(pose.leftKnee[0])} cy={fmt(pose.leftKnee[1])} r="5.5" />
              <circle cx={fmt(pose.rightKnee[0])} cy={fmt(pose.rightKnee[1])} r="5.5" />
            </g>

            {/* Modern Athletic Sneakers (#374151 upper + #F8FAFC midsole + #2563EB stripe) */}
            <g transform={`translate(${fmt(pose.leftAnkle[0])}, ${fmt(pose.leftAnkle[1])})`}>
              <ellipse cx="-1" cy="2" rx="6.8" ry="3.8" fill="#374151" />
              <rect x="-7.5" y="4" width="13" height="2.1" rx="1" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.4" />
              <line x1="-4.5" y1="2.4" x2="2.5" y2="2.4" stroke="#2563EB" strokeWidth="0.9" strokeLinecap="round" />
            </g>
            <g transform={`translate(${fmt(pose.rightAnkle[0])}, ${fmt(pose.rightAnkle[1])})`}>
              <ellipse cx="1" cy="2" rx="6.8" ry="3.8" fill="#374151" />
              <rect x="-5.5" y="4" width="13" height="2.1" rx="1" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.4" />
              <line x1="-2.5" y1="2.4" x2="4.5" y2="2.4" stroke="#2563EB" strokeWidth="0.9" strokeLinecap="round" />
            </g>

            {/* Smooth Tapered Sweeping Arms */}
            <g fill={`url(#stSkinF_${uid})`}>
              <ellipse
                cx={fmt(pose.leftShoulder[0] + 1)}
                cy={fmt(pose.leftShoulder[1] + 0.5)}
                rx="6.2"
                ry="5.2"
                transform={`rotate(-18 ${fmt(pose.leftShoulder[0])} ${fmt(pose.leftShoulder[1])})`}
              />
              <path d={geom.lUpper} />
              <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="4.0" />
              <path d={geom.lFore} />
              <g transform={geom.lHand.transform}>
                <path d={geom.lHand.path} />
              </g>

              <ellipse
                cx={fmt(pose.rightShoulder[0] - 1)}
                cy={fmt(pose.rightShoulder[1] + 0.5)}
                rx="6.2"
                ry="5.2"
                transform={`rotate(18 ${fmt(pose.rightShoulder[0])} ${fmt(pose.rightShoulder[1])})`}
              />
              <path d={geom.rUpper} />
              <circle cx={fmt(pose.rightArm.mid[0])} cy={fmt(pose.rightArm.mid[1])} r="4.0" />
              <path d={geom.rFore} />
              <g transform={geom.rHand.transform}>
                <path d={geom.rHand.path} />
              </g>
            </g>

            {/* Subtle Inner Arm Contour Linework */}
            <g fill="none" stroke="#C87E5E" strokeOpacity="0.26" strokeWidth="0.8" strokeLinecap="round">
              <path d={buildInnerMuscleLine(pose.leftArm.root, pose.leftArm.mid, 5.2, 4.0, -1, 0.7, 0.3)} />
              <path d={buildInnerMuscleLine(pose.rightArm.root, pose.rightArm.mid, 5.2, 4.0, 1, 0.7, 0.3)} />
            </g>
          </g>
        ) : viewMode === 'front' ? (
          /* ================= STANDING / HANGING FRONT ATHLETIC VIEW ================= */
          <g>
            {/* Back Props (if any) */}
            {backProps.map((prop, idx) =>
              prop.type === 'dumbbell' ? (
                <StudioDumbbellProp key={`bp-${idx}`} {...prop} />
              ) : prop.type === 'plate' ? (
                <StudioPlateProp key={`bp-${idx}`} {...prop} />
              ) : null
            )}

            {/* Grounded / Hanging Tapered Legs */}
            <g fill={`url(#stSkinB_${uid})`}>
              <path d={geom.lThigh} />
              <circle cx={fmt(pose.leftLeg.mid[0])} cy={fmt(pose.leftLeg.mid[1])} r="4.9" />
              <path d={geom.lCalf} />
            </g>
            <g fill={`url(#stSkinF_${uid})`}>
              <path d={geom.rThigh} />
              <circle cx={fmt(pose.rightLeg.mid[0])} cy={fmt(pose.rightLeg.mid[1])} r="4.9" />
              <path d={geom.rCalf} />
            </g>

            {/* Subtle Inner Quad Shading */}
            <g fill="none" stroke="#C87E5E" strokeOpacity="0.24" strokeWidth="0.8" strokeLinecap="round">
              <path d={buildInnerMuscleLine(pose.leftLeg.root, pose.leftLeg.mid, 7.4, 5.0, -1, 0.9, 0.25)} />
              <path d={buildInnerMuscleLine(pose.rightLeg.root, pose.rightLeg.mid, 7.4, 5.0, 1, 0.9, 0.25)} />
            </g>

            {/* Modern Athletic Sneakers (#374151 upper + #F8FAFC midsole + #2563EB stripe) */}
            {geom.isSeatedFeet ? (
              <g>
                <ellipse cx={fmt(pose.leftLeg.end[0])} cy={fmt(pose.leftLeg.end[1])} rx="6.2" ry="3.2" fill="#374151" />
                <ellipse cx={fmt(pose.rightLeg.end[0])} cy={fmt(pose.rightLeg.end[1])} rx="6.2" ry="3.2" fill="#374151" />
              </g>
            ) : (
              <g>
                <g
                  transform={`translate(${fmt(pose.leftLeg.end[0])}, ${fmt(pose.leftLeg.end[1])}) ${
                    geom.isHangingFeet ? 'rotate(-10)' : ''
                  }`}
                >
                  <path d="M -7.4 1.5 C -7.4 -2.2, -3 -3.1, 1.5 -2.1 C 4.4 -1.4, 5.5 1.2, 5.1 3.7 L -7.1 3.7 Z" fill="#334155" />
                  <rect x="-7.3" y="3.0" width="12.6" height="2.1" rx="1" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.35" />
                  <line x1="-5.2" y1="2.0" x2="2.6" y2="2.0" stroke="#2563EB" strokeWidth="0.9" strokeLinecap="round" />
                </g>
                <g
                  transform={`translate(${fmt(pose.rightLeg.end[0])}, ${fmt(pose.rightLeg.end[1])}) ${
                    geom.isHangingFeet ? 'rotate(10)' : ''
                  }`}
                >
                  <path d="M -5.1 3.7 C -5.5 1.2, -4.4 -1.4, -1.5 -2.1 C 3 -3.1, 7.4 -2.2, 7.4 1.5 L 7.1 3.7 Z" fill="#374151" />
                  <rect x="-5.3" y="3.0" width="12.6" height="2.1" rx="1" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.35" />
                  <line x1="-2.6" y1="2.0" x2="5.2" y2="2.0" stroke="#2563EB" strokeWidth="0.9" strokeLinecap="round" />
                </g>
              </g>
            )}

            {/* Seamless Neck, Traps, Torso & Tapered Arms */}
            <g fill={`url(#stSkinF_${uid})`}>
              <path d={geom.neckTraps} />
              <path d={geom.torso.torsoPath} />
              <circle cx={fmt(pose.leftShoulder[0])} cy={fmt(pose.leftShoulder[1])} r="6.4" />
              <circle cx={fmt(pose.rightShoulder[0])} cy={fmt(pose.rightShoulder[1])} r="6.6" />
              <path d={geom.lUpper} />
              <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="4.0" />
              <path d={geom.lFore} />
              <g transform={geom.lHand.transform}>
                <path d={geom.lHand.path} />
              </g>
              <path d={geom.rUpper} />
              <circle cx={fmt(pose.rightArm.mid[0])} cy={fmt(pose.rightArm.mid[1])} r="4.0" />
              <path d={geom.rFore} />
              <g transform={geom.rHand.transform}>
                <path d={geom.rHand.path} />
              </g>
            </g>

            {/* Royal-Sky Tank Top with 2-Tone Cel-Shading + Fitted Charcoal Shorts */}
            <path d={geom.torso.tankPath} fill={`url(#stTank_${uid})`} />
            <path
              d={geom.torso.tankPath}
              fill="none"
              stroke="#54A8F5"
              strokeOpacity="0.55"
              strokeWidth="0.9"
            />
            {geom.torso.tankSideShadeLeft && (
              <path d={geom.torso.tankSideShadeLeft} fill="#1D6FD1" opacity="0.34" />
            )}
            {geom.torso.tankSideShadeRight && (
              <path d={geom.torso.tankSideShadeRight} fill="#1D6FD1" opacity="0.34" />
            )}
            <path d={geom.torso.shortsPath} fill={`url(#stShorts_${uid})`} />
            <path
              d={geom.torso.shortsPath}
              fill="none"
              stroke="#334155"
              strokeOpacity="0.6"
              strokeWidth="0.7"
            />

            {/* Subtle 2-Tone Cel Rim & Clavicle Contours */}
            <g fill="none" stroke="#D58B6B" strokeOpacity="0.32" strokeWidth="0.8" strokeLinecap="round">
              <path d={geom.torso.claviclePath} />
              <path d={buildInnerMuscleLine(pose.rightArm.root, pose.rightArm.mid, 5.4, 4.0, 1, 0.7, 0.28)} />
            </g>
            <g fill="none" stroke="#F8C9B0" strokeOpacity="0.62" strokeWidth="0.9" strokeLinecap="round">
              <path d={buildLimbRimStroke(pose.leftArm.root, pose.leftArm.mid, 5.4, 4.0, -1, 1.1, 0.38)} />
              <path d={buildLimbRimStroke(pose.rightLeg.root, pose.rightLeg.mid, 7.4, 5.0, -1, 1.3, 0.36)} />
            </g>

            {/* Clean Head & Neat Hair Cap (#1F2937) + Top Studio Rim */}
            <g transform={geom.headGeom.transform}>
              <path d={geom.headGeom.skullPath} fill={`url(#stSkinF_${uid})`} />
              <path d={geom.headGeom.jawShadePath} fill="none" stroke="#D58B6B" strokeOpacity="0.32" strokeWidth="0.75" strokeLinecap="round" />
              <path d={geom.headGeom.hairPath} fill="#1F2937" />
              {geom.headGeom.rimPath && (
                <path d={geom.headGeom.rimPath} fill="none" stroke="#475569" strokeOpacity="0.45" strokeWidth="0.8" strokeLinecap="round" />
              )}
            </g>

            {/* Precision Pull-Up Bar Front Thumb & Knuckle Wraps (solid grip IN FRONT of horizontal bar) */}
            {hasPullupBar && pose.leftArm?.end && pose.rightArm?.end && (
              <g>
                {[pose.leftArm.end, pose.rightArm.end].map((pt, idx) => (
                  <g key={`bar-grip-${idx}`} transform={`translate(${fmt(pt[0])}, ${fmt(pt[1])})`}>
                    <rect
                      x="-4.2"
                      y="-3.3"
                      width="8.4"
                      height="6.4"
                      rx="2.6"
                      fill="#F2B191"
                      stroke="#D58B6B"
                      strokeWidth="0.55"
                    />
                    <line x1="-1.4" y1="-2.5" x2="-1.4" y2="2.4" stroke="#D58B6B" strokeWidth="0.5" opacity="0.75" />
                    <line x1="1.4" y1="-2.5" x2="1.4" y2="2.4" stroke="#D58B6B" strokeWidth="0.5" opacity="0.75" />
                    <line x1="-3.0" y1="-2.4" x2="2.8" y2="-2.4" stroke="#F8C9B0" strokeWidth="0.6" strokeLinecap="round" opacity="0.75" />
                  </g>
                ))}
              </g>
            )}
          </g>
        ) : (
          /* ================= SIDE / 3-4 PROFILE STRICT 2.5D ATHLETE ================= */
          <g>
            {/* LAYER 1: Far-Side / Background Limbs (#D68D6D skin, #334155 sneaker) */}
            <g>
              <g fill={`url(#stSkinB_${uid})`}>
                <path d={geom.bThigh} />
                <circle cx={fmt(pose.backLeg.mid[0])} cy={fmt(pose.backLeg.mid[1])} r={fmt(4.6 * limScale)} />
                <path d={geom.bCalf} />
                <path d={geom.bUpper} />
                <circle cx={fmt(pose.backArm.mid[0])} cy={fmt(pose.backArm.mid[1])} r={fmt(3.7 * limScale)} />
                <path d={geom.bFore} />
                <g transform={geom.bHand.transform}>
                  <path d={geom.bHand.path} />
                </g>
              </g>
              <g transform={geom.bSneaker.transform}>
                <path d={geom.bSneaker.upperPath} fill="#334155" />
                <path d={geom.bSneaker.solePath} fill="#E2E8F0" />
                {geom.bSneaker.accentPath && (
                  <path d={geom.bSneaker.accentPath} fill="none" stroke="#2563EB" strokeOpacity="0.65" strokeWidth="0.8" strokeLinecap="round" />
                )}
              </g>
            </g>

            {/* LAYER 2: Back Equipment Props (between far limb and torso!) */}
            {backProps.map((prop, idx) =>
              prop.type === 'dumbbell' ? (
                <StudioDumbbellProp key={`bp-${idx}`} {...prop} />
              ) : prop.type === 'plate' ? (
                <StudioPlateProp key={`bp-${idx}`} {...prop} />
              ) : null
            )}

            {/* LAYER 3: Seamless Neck + Torso + 2-Tone Cel-Shaded Royal-Sky Tank + Head */}
            <g fill={`url(#stSkinF_${uid})`}>
              <path d={geom.neckTraps} />
              <path d={geom.torso.torsoPath} />
            </g>
            <path d={geom.torso.tankPath} fill={`url(#stTank_${uid})`} />
            {geom.torso.tankShadePath && (
              <path d={geom.torso.tankShadePath} fill="#1D6FD1" opacity="0.34" />
            )}
            {geom.torso.rimPath && (
              <path d={geom.torso.rimPath} fill="none" stroke="#54A8F5" strokeOpacity="0.7" strokeWidth="1.0" strokeLinecap="round" />
            )}
            <path d={geom.torso.tankSeamPath} fill="none" stroke="#1D6FD1" strokeOpacity="0.45" strokeWidth="0.85" strokeLinecap="round" />
            <path d={geom.torso.shortsPath} fill="#0F172A" />

            <g transform={geom.headGeom.transform}>
              <path d={geom.headGeom.skullPath} fill={`url(#stSkinF_${uid})`} />
              <path d={geom.headGeom.jawShadePath} fill="none" stroke="#D58B6B" strokeOpacity="0.32" strokeWidth="0.75" strokeLinecap="round" />
              {geom.headGeom.rimPath && (
                <path d={geom.headGeom.rimPath} fill="none" stroke="#F8C9B0" strokeOpacity="0.65" strokeWidth="0.85" strokeLinecap="round" />
              )}
              <path d={geom.headGeom.hairPath} fill="#1F2937" />
            </g>

            {/* LAYER 4: Near-Side Leg + Fitted Charcoal Shorts Cuff + Modern Sneaker */}
            <g fill={`url(#stSkinF_${uid})`}>
              <path d={geom.fThigh} />
              <circle cx={fmt(pose.frontLeg.mid[0])} cy={fmt(pose.frontLeg.mid[1])} r={fmt(5.0 * limScale)} />
              <path d={geom.fCalf} />
            </g>
            <path d={geom.torso.shortsPath} fill={`url(#stShorts_${uid})`} />
            <path d={geom.torso.shortsPath} fill="none" stroke="#334155" strokeOpacity="0.65" strokeWidth="0.7" />

            <g transform={geom.fSneaker.transform}>
              <path d={geom.fSneaker.upperPath} fill="#374151" />
              <path d={geom.fSneaker.solePath} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.35" />
              {geom.fSneaker.accentPath && (
                <path d={geom.fSneaker.accentPath} fill="none" stroke="#2563EB" strokeWidth="0.95" strokeLinecap="round" />
              )}
            </g>

            {/* Subtle grounded palm contact shadow for flat floor hands */}
            {geom.fHand.isFlatPalm && (
              <ellipse
                cx={fmt(pose.frontArm.end[0] + 2)}
                cy={fmt(pose.frontArm.end[1] + 3.2)}
                rx="7.5"
                ry="1.8"
                fill={isDark ? '#0B1120' : '#94A3B8'}
                opacity="0.45"
              />
            )}

            {/* LAYER 5: Near-Side Shoulder + Tapered Arm + Precision Contoured Hand */}
            <g fill={`url(#stSkinF_${uid})`}>
              <circle cx={fmt(pose.shoulder[0])} cy={fmt(pose.shoulder[1])} r={fmt(6.0 * limScale)} />
              <path d={geom.fUpper} />
              <circle cx={fmt(pose.frontArm.mid[0])} cy={fmt(pose.frontArm.mid[1])} r={fmt(4.0 * limScale)} />
              <path d={geom.fFore} />
              <g transform={geom.fHand.transform}>
                <path d={geom.fHand.path} />
                {geom.fHand.fingerDetailPath && (
                  <path
                    d={geom.fHand.fingerDetailPath}
                    fill="none"
                    stroke="#D58B6B"
                    strokeOpacity="0.6"
                    strokeWidth="0.55"
                    strokeLinecap="round"
                  />
                )}
              </g>
            </g>

            {/* Crisp 2-Tone Inner Shadow Contours (#D58B6B) */}
            <g fill="none" stroke="#D58B6B" strokeOpacity="0.34" strokeWidth="0.85" strokeLinecap="round">
              <path d={buildInnerMuscleLine(pose.frontLeg.root, pose.frontLeg.mid, 7.8 * limScale, 4.9 * limScale, 1, 0.9, 0.25)} />
              <path d={buildInnerMuscleLine(pose.frontLeg.mid, pose.frontLeg.end, 4.8 * limScale, 2.8 * limScale, -1, 0.9, 0.24)} />
              <path d={buildInnerMuscleLine(pose.frontArm.root, pose.frontArm.mid, 5.2 * limScale, 3.9 * limScale, -1, 0.6, 0.24)} />
            </g>

            {/* Crisp Directional Studio Rim-Light Edge (#F8C9B0) */}
            <g fill="none" stroke="#F8C9B0" strokeOpacity="0.68" strokeWidth="0.95" strokeLinecap="round">
              <path d={buildLimbRimStroke(pose.frontLeg.root, pose.frontLeg.mid, 7.8 * limScale, 4.9 * limScale, 1, 1.9, 0.38)} />
              <path d={buildLimbRimStroke(pose.frontArm.root, pose.frontArm.mid, 5.2 * limScale, 3.9 * limScale, 1, 1.3, 0.4)} />
            </g>
          </g>
        )}

        {/* 6. DYNAMIC PEAK-TENSION MUSCLE PULSE (STRICTLY INSIDE bodyClip: 0.14 rest -> 0.48 peak) */}
        <g clipPath={`url(#bodyClip_${uid})`} pointerEvents="none">
          {(pose.muscles || []).map((m, idx) => {
            const intensity = clamp(act * (m.weight ?? 1), 0, 1);
            const opacity = clamp(0.14 + intensity * 0.34, 0.14, 0.48);
            const scale = 0.96 + intensity * 0.06;
            const shape = buildAnatomicalMuscleShape(m.id, m.rx, m.ry);
            return (
              <g
                key={`${m.id}-${idx}`}
                transform={`translate(${fmt(m.x)}, ${fmt(m.y)}) rotate(${fmt(m.rot || 0)}) scale(${fmt(scale)})`}
                opacity={fmt(opacity)}
              >
                <path d={shape.path} fill="#EF4444" />
                {shape.fibers.map((d, fIdx) => (
                  <path
                    key={fIdx}
                    d={d}
                    fill="none"
                    stroke="#DC2626"
                    strokeOpacity="0.4"
                    strokeWidth="0.55"
                    strokeLinecap="round"
                  />
                ))}
              </g>
            );
          })}
        </g>

        {/* 7. FOREGROUND EQUIPMENT PROPS & SUBTLE CONTACT INDICATORS */}
        {frontProps.map((prop, idx) =>
          prop.type === 'dumbbell' ? (
            <StudioDumbbellProp key={`fp-${idx}`} {...prop} />
          ) : prop.type === 'plate' ? (
            <StudioPlateProp key={`fp-${idx}`} {...prop} />
          ) : null
        )}

        {(pose.contactDots || []).map((dot, idx) => (
          <g key={`cd-${idx}`} pointerEvents="none" opacity={dot.opacity !== undefined ? fmt(dot.opacity) : 0.75}>
            <circle
              cx={fmt(dot.x)}
              cy={fmt(dot.y)}
              r={fmt(dot.r || 4.2)}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.1"
              strokeDasharray="2 2"
            />
            <circle cx={fmt(dot.x)} cy={fmt(dot.y)} r="1.6" fill="#0D5BFF" />
          </g>
        ))}

        {/* 8. OPTIONAL 1-TAP "PRO ALIGNMENT LINE" BIOMECHANICAL OVERLAY (Full Player & Form Guide ONLY) */}
        {alignmentOverlay && (
          <g pointerEvents="none">
            {alignmentOverlay.lines.map((ln, idx) => (
              <line
                key={`al-ln-${idx}`}
                x1={fmt(ln.x1)}
                y1={fmt(ln.y1)}
                x2={fmt(ln.x2)}
                y2={fmt(ln.y2)}
                stroke={isDark ? '#60A5FA' : '#0D5BFF'}
                strokeWidth={ln.kind === 'chain' ? '1.6' : '1.25'}
                strokeDasharray={ln.kind === 'chain' ? '4 3' : '3 3'}
                strokeOpacity={ln.kind === 'chain' ? '0.92' : '0.68'}
                strokeLinecap="round"
              />
            ))}
            {alignmentOverlay.nodes.map((pt, idx) =>
              pt ? (
                <g key={`al-nd-${idx}`}>
                  <circle
                    cx={fmt(pt[0])}
                    cy={fmt(pt[1])}
                    r="3.5"
                    fill="#FFFFFF"
                    stroke={isDark ? '#60A5FA' : '#0D5BFF'}
                    strokeWidth="1.6"
                  />
                </g>
              ) : null
            )}
            {/* Compact Corner Alignment Tag (bottom-right, never overlaps athlete) */}
            <g transform="translate(226, 180)">
              <rect
                x="0"
                y="0"
                width="86"
                height="14"
                rx="7"
                fill={isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.88)'}
                stroke={isDark ? '#3B82F6' : '#0D5BFF'}
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
              <text
                x="43"
                y="9.6"
                textAnchor="middle"
                fill={isDark ? '#93C5FD' : '#0D5BFF'}
                fontSize="6.6"
                fontWeight="800"
                letterSpacing="0.6"
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                {alignmentOverlay.label}
              </text>
            </g>
          </g>
        )}
      </svg>
    );
  };

  /* ======================= LIVE BREATH CUE MICRO-PILL (FULL VIEWS ONLY) ======================= */
  const renderBreathPill = () => {
    if (!showBreathCue || compact || !rigSpec) return null;
    const info = getBreathCueInfo(resolvedId, tempo, rigSpec.tempoProfile?.mode, t);
    return (
      <div
        className={`pointer-events-none absolute bottom-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide shadow-sm backdrop-blur-sm border transition-colors ${
          isDark
            ? 'bg-[#0F172A]/80 border-[#22304A] text-[#E2E8F0]'
            : 'bg-white/85 border-[#E2E8F0] text-[#1E293B]'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full bg-[#0D5BFF] shrink-0 transition-transform duration-200 ${
            info.active ? 'scale-125 opacity-100' : 'scale-95 opacity-60'
          }`}
        />
        <span className="whitespace-nowrap">{info.text}</span>
      </div>
    );
  };

  /* ======================= MINIMAL / THUMBNAIL / FULL-STAGE MODE ======================= */
  const stageBgClass = isDark ? 'bg-[#162033]' : 'bg-[#F8FAFC]';

  if (minimal) {
    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full flex items-center justify-center ${stageBgClass} select-none overflow-hidden transition-colors duration-200`}
      >
        {videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            loop
            muted
            playsInline
            className="w-full h-full object-contain"
          />
        ) : (
          renderAthleteSVG()
        )}
        {renderBreathPill()}
      </div>
    );
  }

  /* ======================= HANDSTAND VARIANT WRAPPER ======================= */
  if (variant === 'handstand') {
    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full flex items-center justify-center ${stageBgClass} select-none overflow-hidden transition-colors duration-200`}
      >
        {videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            loop
            muted
            playsInline
            className="w-full h-full object-contain"
          />
        ) : (
          renderAthleteSVG()
        )}
        {renderBreathPill()}

        {showControls && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
              aria-label={speed === 1 ? 'Switch to 0.5x slow motion' : 'Switch to 1x normal speed'}
              className={`h-7 px-2 rounded-full border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                speed === 0.5
                  ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                  : 'bg-white/90 border-[#E8EDF5] text-[#111827] hover:bg-white'
              }`}
            >
              <Gauge size={11} />
              <span className="tabular-nums">{speed === 0.5 ? '0.5x' : '1x'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocalPlaying((p) => !p)}
              aria-label={localPlaying ? 'Pause animation' : 'Play animation'}
              className="w-7 h-7 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] hover:bg-white flex items-center justify-center transition-colors"
            >
              {localPlaying ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
            </button>
          </div>
        )}
      </div>
    );
  }

  /* ======================= STRENGTH VARIANT WRAPPER ======================== */
  return (
    <div ref={containerRef} className="space-y-2.5 select-none">
      <div
        className={`relative rounded-2xl overflow-hidden border border-[var(--app-border,#E8EDF5)] ${stageBgClass} transition-colors duration-200 ${
          compact ? 'h-44' : 'h-[196px] sm:h-[214px]'
        }`}
      >
        {videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            loop
            muted
            playsInline
            className="w-full h-full object-contain"
          />
        ) : (
          renderAthleteSVG()
        )}
        {renderBreathPill()}

        {showControls && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
              aria-label={speed === 1 ? 'Switch to 0.5x slow motion' : 'Switch to 1x normal speed'}
              className={`h-7 px-2 rounded-full border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                speed === 0.5
                  ? 'bg-[#0D5BFF] border-[#0D5BFF] text-white'
                  : 'bg-white/90 border-[#E8EDF5] text-[#111827] hover:bg-white'
              }`}
            >
              <Gauge size={11} />
              <span className="tabular-nums">{speed === 0.5 ? '0.5x' : '1x'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocalPlaying((p) => !p)}
              aria-label={localPlaying ? 'Pause form animation' : 'Play form animation'}
              className="w-7 h-7 rounded-full bg-white/90 border border-[#E8EDF5] text-[#111827] hover:bg-white flex items-center justify-center transition-colors"
            >
              {localPlaying ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
            </button>
          </div>
        )}
      </div>

      {cues.length > 0 && (
        <ul className="space-y-1 px-1">
          {cues.slice(0, 3).map((cue, idx) => (
            <li key={idx} className="flex items-start gap-2 text-xs leading-snug text-[#6B7280]">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0D5BFF] shrink-0" />
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

export default ProAthleteRigSVG;
