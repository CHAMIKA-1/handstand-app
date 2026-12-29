import { memo, useEffect, useId, useRef, useState } from 'react';
import { Gauge, Pause, Play } from 'lucide-react';
import {
  buildAnatomicalMuscleShape,
  buildFrontTorsoGeometry,
  buildHandGeometry,
  buildHeadContours,
  buildInnerMuscleLine,
  buildLimbRimStroke,
  buildNeckTrapsPath,
  buildSculptedSegmentPath,
  buildSideTorsoGeometry,
  buildSneakerGeometry,
  clamp,
  evaluateHumanTempo,
  fmt,
} from './proRigEngine';
import { PRO_RIG_POSES, resolveProRigId } from './proRigPoses';

/**
 * Proportionally Scaled Gold & Obsidian Pro Dumbbell Prop — pinned strictly to IK wrist coordinates.
 * Cleanly sized for `heavy` (13kg), `pair` (6.5kg), and `light` (5kg) relative to human hands.
 */
function ProDumbbellProp({ x, y, tier = 'pair', orientation = 'horizontal', angle = 0, uid }) {
  const plateW = tier === 'heavy' ? 5.4 : tier === 'light' ? 3.5 : 4.3;
  const plateH = tier === 'heavy' ? 16.5 : tier === 'light' ? 10.8 : 13.2;
  const span = tier === 'heavy' ? 10.4 : tier === 'light' ? 7.6 : 8.8;
  const rot = (orientation === 'vertical' ? 90 : 0) + (Number(angle) || 0);

  return (
    <g transform={`translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(rot)})`}>
      {/* Knurled metallic steel handle */}
      <rect
        x={-span}
        y="-1.9"
        width={span * 2}
        height="3.8"
        rx="1.5"
        fill="#CBD5E1"
        stroke="#0F172A"
        strokeWidth="0.55"
      />
      {/* Brushed Gold lock collars */}
      <rect x={-span + 1.5} y="-3.1" width="2.1" height="6.2" rx="0.8" fill={`url(#proGold_${uid})`} />
      <rect x={span - 3.6} y="-3.1" width="2.1" height="6.2" rx="0.8" fill={`url(#proGold_${uid})`} />

      {/* Left chamfered obsidian plate */}
      <rect
        x={-span - plateW + 1.4}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="1.8"
        fill={`url(#proPlate_${uid})`}
        stroke="#F59E0B"
        strokeOpacity="0.62"
        strokeWidth="0.7"
      />
      <line
        x1={-span - plateW + 2.8}
        y1={-plateH / 2 + 1.8}
        x2={-span - plateW + 2.8}
        y2={plateH / 2 - 1.8}
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="0.7"
        strokeLinecap="round"
      />

      {/* Right chamfered obsidian plate */}
      <rect
        x={span - 1.4}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="1.8"
        fill={`url(#proPlate_${uid})`}
        stroke="#F59E0B"
        strokeOpacity="0.62"
        strokeWidth="0.7"
      />
      <line
        x1={span + 0.1}
        y1={-plateH / 2 + 1.8}
        x2={span + 0.1}
        y2={plateH / 2 - 1.8}
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Shaded Circular 2 kg Obsidian/Gold Weight Plate Prop
 * Supports single-plate face view (`plate_wrist_curls`) and dual-plate edge pinch (`double_plate_pinch_hold`).
 */
function ProPlateProp({
  x,
  y,
  doubleStack = false,
  orientation = 'face',
  angle = 0,
  radius = 9.5,
  uid,
}) {
  if (doubleStack || orientation === 'edge') {
    const h = radius * 2.15;
    return (
      <g transform={`translate(${fmt(x)}, ${fmt(y + h * 0.42)}) rotate(${fmt(angle)})`}>
        {/* Left pinched 2 kg obsidian plate */}
        <rect
          x="-4.4"
          y={fmt(-h / 2)}
          width="3.8"
          height={fmt(h)}
          rx="1.4"
          fill={`url(#proPlate_${uid})`}
          stroke="#F59E0B"
          strokeOpacity="0.65"
          strokeWidth="0.65"
        />
        {/* Right pinched 2 kg obsidian plate */}
        <rect
          x="0.6"
          y={fmt(-h / 2)}
          width="3.8"
          height={fmt(h)}
          rx="1.4"
          fill={`url(#proPlate_${uid})`}
          stroke="#F59E0B"
          strokeOpacity="0.65"
          strokeWidth="0.65"
        />
        {/* Brushed gold pinch-lip specular edge */}
        <line
          x1="-2.5"
          y1={fmt(-h / 2 + 2.5)}
          x2="-2.5"
          y2={fmt(h / 2 - 2.5)}
          stroke="#FFFFFF"
          strokeOpacity="0.28"
          strokeWidth="0.7"
          strokeLinecap="round"
        />
        <line
          x1="2.5"
          y1={fmt(-h / 2 + 2.5)}
          x2="2.5"
          y2={fmt(h / 2 - 2.5)}
          stroke="#FFFFFF"
          strokeOpacity="0.28"
          strokeWidth="0.7"
          strokeLinecap="round"
        />
      </g>
    );
  }

  return (
    <g transform={`translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(angle)})`}>
      {/* Outer sculpted dark iron disc with raised gold bevel */}
      <circle
        cx="0"
        cy="0"
        r={fmt(radius)}
        fill={`url(#proPlate_${uid})`}
        stroke="#F59E0B"
        strokeOpacity="0.75"
        strokeWidth="1.05"
      />
      {/* Recessed inner plate ring */}
      <circle
        cx="0"
        cy="0"
        r={fmt(radius * 0.66)}
        fill="none"
        stroke="#64748B"
        strokeOpacity="0.45"
        strokeWidth="0.75"
      />
      {/* Metallic center bore */}
      <circle
        cx="0"
        cy="0"
        r={fmt(radius * 0.25)}
        fill="#0B111C"
        stroke={`url(#proGold_${uid})`}
        strokeWidth="0.85"
      />
      {/* Subtle studio top-rim sheen */}
      <path
        d={`M ${fmt(-radius * 0.62)} ${fmt(-radius * 0.56)} A ${fmt(radius * 0.84)} ${fmt(radius * 0.84)} 0 0 1 ${fmt(radius * 0.62)} ${fmt(-radius * 0.56)}`}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.34"
        strokeWidth="0.85"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Architectural Obsidian Studio Pull-Up Bar & Power Rack Frame
 */
function ProPullupBarProp({ pullupBar, uid }) {
  if (!pullupBar) return null;
  const barY = pullupBar.y ?? 26;
  const floorY = pullupBar.floorY ?? 178;
  const leftX = pullupBar.leftX ?? 60;
  const rightX = pullupBar.rightX ?? 260;

  return (
    <g>
      {/* Left & Right matte-obsidian vertical rack uprights */}
      <rect
        x={fmt(leftX - 3.5)}
        y="8"
        width="7"
        height={fmt(floorY - 8)}
        rx="1.5"
        fill={`url(#proRack_${uid})`}
        stroke="#334155"
        strokeOpacity="0.55"
        strokeWidth="0.7"
      />
      <rect
        x={fmt(rightX - 3.5)}
        y="8"
        width="7"
        height={fmt(floorY - 8)}
        rx="1.5"
        fill={`url(#proRack_${uid})`}
        stroke="#334155"
        strokeOpacity="0.55"
        strokeWidth="0.7"
      />
      {/* Subtle top corner gusset brackets */}
      <path
        d={`M ${fmt(leftX + 3.5)} ${fmt(barY + 3)} L ${fmt(leftX + 16)} ${fmt(barY + 3)} L ${fmt(leftX + 3.5)} ${fmt(barY + 15)} Z`}
        fill="#1E293B"
        opacity="0.78"
      />
      <path
        d={`M ${fmt(rightX - 3.5)} ${fmt(barY + 3)} L ${fmt(rightX - 16)} ${fmt(barY + 3)} L ${fmt(rightX - 3.5)} ${fmt(barY + 15)} Z`}
        fill="#1E293B"
        opacity="0.78"
      />
      {/* Horizontal matte-obsidian knurled overhead pull-up bar */}
      <rect
        x={fmt(leftX - 5)}
        y={fmt(barY - 3)}
        width={fmt(rightX - leftX + 10)}
        height="6"
        rx="3"
        fill={`url(#proBar_${uid})`}
        stroke="#64748B"
        strokeOpacity="0.55"
        strokeWidth="0.7"
      />
      {/* Brushed metallic specular top sheen */}
      <line
        x1={fmt(leftX + 4)}
        y1={fmt(barY - 1.4)}
        x2={fmt(rightX - 4)}
        y2={fmt(barY - 1.4)}
        stroke="#FFFFFF"
        strokeOpacity="0.34"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      {/* Subtle gold knurling grip zones */}
      <rect x="106" y={fmt(barY - 3.2)} width="22" height="6.4" rx="1.6" fill="#0F172A" stroke="#F59E0B" strokeOpacity="0.58" strokeWidth="0.7" />
      <rect x="192" y={fmt(barY - 3.2)} width="22" height="6.4" rx="1.6" fill="#0F172A" stroke="#F59E0B" strokeOpacity="0.58" strokeWidth="0.7" />
    </g>
  );
}

/**
 * Dark Pro Studio Bench / Elevated Box Prop
 */
function ProBenchProp({ bench, uid }) {
  if (!bench) return null;
  const { x, width, topY, floorY } = bench;
  const legH = floorY - topY - 10;
  return (
    <g>
      <ellipse
        cx={x + width * 0.5}
        cy={floorY + 1}
        rx={width * 0.54}
        ry="4.2"
        fill="#000000"
        opacity="0.62"
      />
      <rect
        x={x + 7}
        y={topY + 9}
        width="5.2"
        height={legH}
        rx="1.4"
        fill="#1E293B"
        stroke="#475569"
        strokeWidth="0.65"
      />
      <rect
        x={x + width - 12.2}
        y={topY + 9}
        width="5.2"
        height={legH}
        rx="1.4"
        fill="#1E293B"
        stroke="#475569"
        strokeWidth="0.65"
      />
      <rect
        x={x + 12}
        y={topY + 24}
        width={width - 24}
        height="3"
        rx="1"
        fill="#0F172A"
        stroke="#334155"
        strokeWidth="0.55"
      />
      <rect
        x={x}
        y={topY}
        width={width}
        height="10"
        rx="3"
        fill={`url(#proBench_${uid})`}
        stroke="#64748B"
        strokeOpacity="0.5"
        strokeWidth="0.8"
      />
      <line
        x1={x + 4}
        y1={topY + 1.3}
        x2={x + width - 4}
        y2={topY + 1.3}
        stroke="#38BDF8"
        strokeOpacity="0.42"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Architectural Obsidian Studio Vertical Wall Prop (Chest-to-Wall & Back-to-Wall Handstand Drills)
 */
function ProWallProp({ wall, uid, accentHex }) {
  if (!wall) return null;
  const side = wall.side === 'right' ? 'right' : 'left';
  const floorY = wall.floorY ?? 174;
  const x = wall.x ?? (side === 'left' ? 76 : 244);
  const panelX = side === 'left' ? 0 : x;
  const panelW = side === 'left' ? x : 320 - x;
  const edgeX = x;

  return (
    <g>
      {/* Architectural dark slate wall mass */}
      <rect
        x={fmt(panelX)}
        y="0"
        width={fmt(panelW)}
        height={fmt(floorY)}
        fill={`url(#proWall_${uid})`}
      />
      {/* Subtle architectural concrete seam lines */}
      <g stroke="#334155" strokeOpacity="0.22" strokeWidth="0.7">
        <line x1={fmt(panelX + 4)} y1="44" x2={fmt(panelX + panelW - 4)} y2="44" />
        <line x1={fmt(panelX + 4)} y1="92" x2={fmt(panelX + panelW - 4)} y2="92" />
        <line x1={fmt(panelX + 4)} y1="140" x2={fmt(panelX + panelW - 4)} y2="140" />
      </g>
      {/* Crisp contact wall edge with studio accent trim */}
      <line
        x1={fmt(edgeX)}
        y1="0"
        x2={fmt(edgeX)}
        y2={fmt(floorY)}
        stroke="#475569"
        strokeWidth="2.2"
      />
      <line
        x1={fmt(edgeX + (side === 'left' ? 1.2 : -1.2))}
        y1="10"
        x2={fmt(edgeX + (side === 'left' ? 1.2 : -1.2))}
        y2={fmt(floorY - 2)}
        stroke={accentHex}
        strokeOpacity="0.48"
        strokeWidth="1"
      />
      {/* Baseboard anchor block */}
      <rect
        x={fmt(side === 'left' ? edgeX - 5 : edgeX)}
        y={fmt(floorY - 8)}
        width="5"
        height="8"
        fill="#0F172A"
        stroke="#334155"
        strokeWidth="0.6"
      />
    </g>
  );
}

/**
 * Sleek Obsidian Studio Floor Mat (supports side profile strip OR wide perspective mat)
 */
function ProMatProp({ mat, accentHex }) {
  if (!mat) return null;
  if (mat.perspective) {
    // Wide perspective mat for elevated supine views (e.g., db_floor_flyes)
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
          fill="#0E1626"
          stroke={accentHex}
          strokeOpacity="0.34"
          strokeWidth="1"
        />
        <line
          x1={fmt(cx - topW * 0.44)}
          y1={fmt(topY + 3)}
          x2={fmt(cx + topW * 0.44)}
          y2={fmt(topY + 3)}
          stroke="#FFFFFF"
          strokeOpacity="0.1"
          strokeWidth="0.9"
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
        height="4.6"
        rx="2.3"
        fill="#0F172A"
        stroke={accentHex}
        strokeOpacity="0.4"
        strokeWidth="0.8"
      />
      <line
        x1={mat.x + 8}
        y1={mat.y + 1.1}
        x2={mat.x + mat.width - 8}
        y2={mat.y + 1.1}
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="0.75"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Seamless 2D Illustrated Anatomical Athlete Renderer (MuscleWiki Dark Pro / Home Workout Pro).
 * - Continuous tapered anatomical silhouettes with zero harsh black joint seams
 * - Warm athletic skin tones with soft inner muscle linework & crisp rim highlights
 * - Sculpted anatomical muscle-fiber highlights synced smoothly to live exertion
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
  cues = [],
  musclesLabel,
  gearBadgeLabel,
  compact = false,
  primaryColor = '#F59E0B',
  secondaryColor = '#06B6D4',
  videoSrc = null,
}) {
  const uid = useId().replace(/:/g, '');
  const resolvedId = resolveProRigId(exerciseId);
  const rigSpec = resolvedId ? PRO_RIG_POSES[resolvedId] : null;

  const [localPlaying, setLocalPlaying] = useState(externalPlaying);
  const [speed, setSpeed] = useState(defaultSpeed === 0.5 ? 0.5 : 1);
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const lastTickRef = useRef(null);

  useEffect(() => {
    setLocalPlaying(externalPlaying);
  }, [externalPlaying]);

  useEffect(() => {
    setSpeed(defaultSpeed === 0.5 ? 0.5 : 1);
  }, [defaultSpeed, exerciseId]);

  useEffect(() => {
    setProgress(0);
    lastTickRef.current = null;
  }, [exerciseId]);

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

  const effectivePlaying = localPlaying && isVisible;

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
  const restMultiplier = isRest ? 1.85 : 1;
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

  const isHandstandVariant = variant === 'handstand';
  const accentPrimary = isHandstandVariant ? '#39FF14' : primaryColor;
  const accentSecondary = secondaryColor || '#06B6D4';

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

  const displayMuscles = musclesLabel || rigSpec?.defaultMusclesLabel || '';
  const displayGear = gearBadgeLabel || rigSpec?.defaultGearTag || '';

  const phasePillText = !localPlaying
    ? 'PAUSED'
    : isRest
      ? 'SLOW-MO PREVIEW'
      : speed === 0.5
        ? `0.5x • ${tempo.phaseLabel}`
        : tempo.phaseLabel;

  const phasePillClasses = !localPlaying
    ? 'bg-zinc-950/92 border-white/15 text-zinc-400'
    : tempo.isPeak
      ? 'bg-rose-950/88 border-rose-400/65 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.28)]'
      : isHandstandVariant
        ? 'bg-slate-950/90 border-emerald-400/45 text-emerald-200'
        : 'bg-slate-950/90 border-amber-400/45 text-amber-200';

  const phaseDotClasses = !localPlaying
    ? 'bg-zinc-500'
    : tempo.isPeak
      ? 'bg-rose-400 animate-pulse shadow-[0_0_8px_#F43F5E]'
      : isHandstandVariant
        ? 'bg-[#39FF14] animate-pulse'
        : 'bg-amber-400 animate-pulse';

  const renderAthleteSVG = () => {
    if (!pose) return null;
    const viewMode = pose.view || 'side';
    const limScale = pose.scaleLimb || 1;
    const floorY = pose.floorY || rigSpec.floorY || 174;
    const act = clamp(tempo.muscleActivation ?? 0.6, 0, 1);

    const backProps = (pose.props || []).filter((p) => p.layer === 'back');
    const frontProps = (pose.props || []).filter((p) => p.layer !== 'back');

    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={`${exerciseName || exerciseId} pro anatomical 2D form animation`}
      >
        <defs>
          {/* Obsidian Studio Radial Backdrop */}
          <radialGradient id={`proBg_${uid}`} cx="50%" cy="46%" r="64%">
            <stop offset="0%" stopColor="#141F32" />
            <stop offset="58%" stopColor="#090F1A" />
            <stop offset="100%" stopColor="#04070D" />
          </radialGradient>

          {/* Subtle Floor Deck Reflection */}
          <linearGradient id={`proFloor_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E293B" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#04070D" stopOpacity="0" />
          </linearGradient>

          {/* Warm Illustrated Athletic Skin — Foreground (100% sunlit studio tone) */}
          <linearGradient id={`proSkinF_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EAC6A8" />
            <stop offset="52%" stopColor="#CC9978" />
            <stop offset="100%" stopColor="#9A6B51" />
          </linearGradient>

          {/* Warm Illustrated Athletic Skin — Background Limbs (~72% shaded depth) */}
          <linearGradient id={`proSkinB_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9C735C" />
            <stop offset="55%" stopColor="#7A5643" />
            <stop offset="100%" stopColor="#563B2E" />
          </linearGradient>

          {/* Matte Obsidian Compression Athletic Apparel */}
          <linearGradient id={`proTank_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#25334C" />
            <stop offset="55%" stopColor="#131C2D" />
            <stop offset="100%" stopColor="#0A0F1A" />
          </linearGradient>
          <linearGradient id={`proShorts_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1C273B" />
            <stop offset="100%" stopColor="#0B111E" />
          </linearGradient>

          {/* Architectural Vertical Wall Shader */}
          <linearGradient id={`proWall_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#090E18" />
            <stop offset="72%" stopColor="#121C2E" />
            <stop offset="100%" stopColor="#1B283E" />
          </linearGradient>

          {/* Pull-Up Rack & Bar Metallic Shaders */}
          <linearGradient id={`proRack_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0D1422" />
            <stop offset="50%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090E18" />
          </linearGradient>
          <linearGradient id={`proBar_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="45%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090E18" />
          </linearGradient>

          {/* Athletic Bench Cushion */}
          <linearGradient id={`proBench_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#263348" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>

          {/* Gold & Obsidian Pro Dumbbell Shaders */}
          <linearGradient id={`proGold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`proPlate_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#111827" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          {/* Crisp Illustrated Anatomical Muscle Fill (refined crimson-coral, NOT blurry blotch) */}
          <linearGradient id={`proMuscleFill_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="48%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>

          {/* Directional Motion Arrowhead */}
          <marker
            id={`proArrow_${uid}`}
            viewBox="0 0 10 10"
            refX="6"
            refY="5"
            markerWidth="5.2"
            markerHeight="5.2"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={accentSecondary} opacity="0.88" />
          </marker>
        </defs>

        {/* 1. STUDIO BACKDROP & PERSPECTIVE FLOOR */}
        <rect x="0" y="0" width="320" height="200" fill={`url(#proBg_${uid})`} />
        <line x1="20" y1={floorY} x2="300" y2={floorY} stroke="#334155" strokeOpacity="0.48" strokeWidth="1" />
        <rect x="0" y={floorY} width="320" height={200 - floorY} fill={`url(#proFloor_${uid})`} />

        {/* Stage Wall, Pull-Up Bar, Bench & Mat */}
        <ProWallProp wall={rigSpec.stage?.wall} uid={uid} accentHex={accentSecondary} />
        <ProPullupBarProp pullupBar={rigSpec.stage?.pullupBar} uid={uid} />
        <ProBenchProp bench={rigSpec.stage?.bench} uid={uid} />
        <ProMatProp mat={rigSpec.stage?.mat} accentHex={accentPrimary} />

        {/* 2. DYNAMIC GROUND CONTACT SHADOW */}
        {pose.shadow && (
          <ellipse
            cx={fmt(pose.shadow.cx)}
            cy={fmt(pose.shadow.cy ?? floorY + 1.2)}
            rx={fmt(pose.shadow.rx)}
            ry={fmt(pose.shadow.ry)}
            fill="#000000"
            opacity={fmt(pose.shadow.opacity)}
          />
        )}

        {/* 3. SUBTLE ALIGNMENT & MOTION PATH GUIDES */}
        {(pose.guides || []).map((g, idx) => {
          if (g.type === 'line') {
            return (
              <g key={idx} opacity="0.52">
                <line
                  x1={fmt(g.x1)}
                  y1={fmt(g.y1)}
                  x2={fmt(g.x2)}
                  y2={fmt(g.y2)}
                  stroke={accentSecondary}
                  strokeWidth="1.1"
                  strokeDasharray="4 4"
                />
                {g.label && (
                  <text
                    x={fmt(g.x2 + 6)}
                    y={fmt(g.y1 + 9)}
                    fill={accentSecondary}
                    fontSize="6.8"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontWeight="700"
                    opacity="0.82"
                  >
                    {g.label}
                  </text>
                )}
              </g>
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
                stroke={accentSecondary}
                strokeWidth="1.4"
                strokeLinecap="round"
                markerStart={`url(#proArrow_${uid})`}
                markerEnd={`url(#proArrow_${uid})`}
                className="athlete-motion-arrow"
                opacity="0.68"
              />
            );
          }
          if (g.type === 'arc') {
            return (
              <path
                key={idx}
                d={g.d}
                fill="none"
                stroke={accentSecondary}
                strokeWidth="1.35"
                strokeLinecap="round"
                markerStart={g.bidirectional ? `url(#proArrow_${uid})` : undefined}
                markerEnd={g.noMarker ? undefined : `url(#proArrow_${uid})`}
                className="athlete-motion-arrow"
                opacity="0.66"
              />
            );
          }
          return null;
        })}

        {/* 4. BACK EQUIPMENT PROPS */}
        {backProps.map((prop, idx) =>
          prop.type === 'dumbbell' ? (
            <ProDumbbellProp key={`bp-${idx}`} {...prop} uid={uid} />
          ) : prop.type === 'plate' ? (
            <ProPlateProp key={`bp-${idx}`} {...prop} uid={uid} />
          ) : null
        )}

        {/* 5. SEAMLESS 2D ILLUSTRATED ATHLETE FIGURE */}
        {viewMode === 'supine-front' ? (
          /* ========= ELEVATED SUPINE FRONT VIEW (e.g., Dumbbell Floor Chest Flyes) ========= */
          (() => {
            const lUpper = buildSculptedSegmentPath(pose.leftArm.root, pose.leftArm.mid, 5.4, 4.1, {
              bulgePos: 0.42,
              bulgeA: 1.4,
              bulgeB: 1.2,
            });
            const lFore = buildSculptedSegmentPath(pose.leftArm.mid, pose.leftArm.end, 3.9, 2.6, {
              bulgePos: 0.32,
              bulgeA: 1.0,
              bulgeB: 0.8,
            });
            const rUpper = buildSculptedSegmentPath(pose.rightArm.root, pose.rightArm.mid, 5.4, 4.1, {
              bulgePos: 0.42,
              bulgeA: 1.2,
              bulgeB: 1.4,
            });
            const rFore = buildSculptedSegmentPath(pose.rightArm.mid, pose.rightArm.end, 3.9, 2.6, {
              bulgePos: 0.32,
              bulgeA: 0.8,
              bulgeB: 1.0,
            });
            const lHand = buildHandGeometry(pose.leftArm.end, 0, 'fist', -1, 0.96);
            const rHand = buildHandGeometry(pose.rightArm.end, 0, 'fist', 1, 0.96);

            // Foreshortened bent legs resting stably on mat
            const lThigh = buildSculptedSegmentPath(pose.leftHip, pose.leftKnee, 7.6, 5.8, {
              bulgeA: 1.5,
              bulgeB: 1.5,
            });
            const lShin = buildSculptedSegmentPath(pose.leftKnee, pose.leftAnkle, 5.0, 3.2, {
              bulgeA: 1.1,
              bulgeB: 1.1,
            });
            const rThigh = buildSculptedSegmentPath(pose.rightHip, pose.rightKnee, 7.6, 5.8, {
              bulgeA: 1.5,
              bulgeB: 1.5,
            });
            const rShin = buildSculptedSegmentPath(pose.rightKnee, pose.rightAnkle, 5.0, 3.2, {
              bulgeA: 1.1,
              bulgeB: 1.1,
            });
            const headGeom = buildHeadContours(pose.head, [160, 134], 1, true, 0.92);

            return (
              <g>
                {/* Head resting calmly on upper mat */}
                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#proSkinF_${uid})`} />
                  <path d={headGeom.hairPath} fill="#101726" />
                  <path d={headGeom.rimPath} fill="none" stroke="#FFF1E6" strokeOpacity="0.34" strokeWidth="0.8" strokeLinecap="round" />
                </g>

                {/* Seamless Upper Chest, Shoulders & Torso Base resting on mat */}
                <path
                  d={pose.torsoBasePath}
                  fill={`url(#proSkinF_${uid})`}
                />
                {/* Matte Compression Tank */}
                <path
                  d={pose.tankPath}
                  fill={`url(#proTank_${uid})`}
                  stroke="#38BDF8"
                  strokeOpacity="0.22"
                  strokeWidth="0.65"
                />
                {/* Compression Shorts */}
                <path
                  d={pose.shortsPath}
                  fill={`url(#proShorts_${uid})`}
                />

                {/* Bent Knees & Shins (subtle depth shaded) */}
                <g fill={`url(#proSkinB_${uid})`}>
                  <path d={lThigh} />
                  <path d={rThigh} />
                </g>
                <g fill={`url(#proSkinF_${uid})`}>
                  <path d={lShin} />
                  <path d={rShin} />
                  <circle cx={fmt(pose.leftKnee[0])} cy={fmt(pose.leftKnee[1])} r="5.6" />
                  <circle cx={fmt(pose.rightKnee[0])} cy={fmt(pose.rightKnee[1])} r="5.6" />
                </g>
                {/* Planted Athletic Sneakers */}
                <g transform={`translate(${fmt(pose.leftAnkle[0])}, ${fmt(pose.leftAnkle[1])})`}>
                  <ellipse cx="-1" cy="2" rx="6.8" ry="3.8" fill="#182234" />
                  <rect x="-7.5" y="4" width="13" height="2" rx="1" fill="#E2E8F0" />
                </g>
                <g transform={`translate(${fmt(pose.rightAnkle[0])}, ${fmt(pose.rightAnkle[1])})`}>
                  <ellipse cx="1" cy="2" rx="6.8" ry="3.8" fill="#182234" />
                  <rect x="-5.5" y="4" width="13" height="2" rx="1" fill="#E2E8F0" />
                </g>

                {/* Seamless Sculpted Left & Right Sweeping Fly Arms (soft organic deltoid blend, ZERO blocky corners) */}
                <g fill={`url(#proSkinF_${uid})`}>
                  <ellipse
                    cx={fmt(pose.leftShoulder[0] + 1)}
                    cy={fmt(pose.leftShoulder[1] + 0.5)}
                    rx="6.2"
                    ry="5.2"
                    transform={`rotate(-18 ${fmt(pose.leftShoulder[0])} ${fmt(pose.leftShoulder[1])})`}
                  />
                  <path d={lUpper} />
                  <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="3.8" />
                  <path d={lFore} />
                  <g transform={lHand.transform}>
                    <path d={lHand.path} />
                  </g>

                  <ellipse
                    cx={fmt(pose.rightShoulder[0] - 1)}
                    cy={fmt(pose.rightShoulder[1] + 0.5)}
                    rx="6.2"
                    ry="5.2"
                    transform={`rotate(18 ${fmt(pose.rightShoulder[0])} ${fmt(pose.rightShoulder[1])})`}
                  />
                  <path d={rUpper} />
                  <circle cx={fmt(pose.rightArm.mid[0])} cy={fmt(pose.rightArm.mid[1])} r="3.8" />
                  <path d={rFore} />
                  <g transform={rHand.transform}>
                    <path d={rHand.path} />
                  </g>
                </g>

                {/* Delicate Inner Illustrated Muscle Linework */}
                <g fill="none" stroke="#6E4836" strokeOpacity="0.26" strokeWidth="0.85" strokeLinecap="round">
                  <path d={buildInnerMuscleLine(pose.leftArm.root, pose.leftArm.mid, 5.2, 4.0, -1, 0.7, 0.3)} />
                  <path d={buildInnerMuscleLine(pose.rightArm.root, pose.rightArm.mid, 5.2, 4.0, 1, 0.7, 0.3)} />
                </g>

                {/* Soft Studio Rim Highlights */}
                <g fill="none" stroke="#FFF1E6" strokeOpacity="0.42" strokeWidth="0.85" strokeLinecap="round">
                  <path d={buildLimbRimStroke(pose.leftArm.root, pose.leftArm.mid, 5.2, 4.0, 1, 1.1, 0.4)} />
                  <path d={buildLimbRimStroke(pose.rightArm.root, pose.rightArm.mid, 5.2, 4.0, -1, 1.1, 0.4)} />
                </g>
              </g>
            );
          })()
        ) : viewMode === 'front' ? (
          /* ================= STANDING FRONT ATHLETIC VIEW ================= */
          (() => {
            const torso = buildFrontTorsoGeometry(
              pose.leftShoulder,
              pose.rightShoulder,
              pose.leftHip,
              pose.rightHip,
              pose.breath
            );
            const headGeom = buildHeadContours(pose.head, pose.neckBase, 1, true);
            const neckTraps = buildNeckTrapsPath(pose.neckBase, pose.head, 1.04);

            const lThigh = buildSculptedSegmentPath(pose.leftLeg.root, pose.leftLeg.mid, 7.6, 5.1, {
              bulgePos: 0.38,
              bulgeA: 1.8,
              bulgeB: 1.6,
            });
            const lCalf = buildSculptedSegmentPath(pose.leftLeg.mid, pose.leftLeg.end, 5.0, 2.9, {
              bulgePos: 0.34,
              bulgeA: 1.5,
              bulgeB: 1.3,
            });
            const rThigh = buildSculptedSegmentPath(pose.rightLeg.root, pose.rightLeg.mid, 7.6, 5.1, {
              bulgePos: 0.38,
              bulgeA: 1.6,
              bulgeB: 1.8,
            });
            const rCalf = buildSculptedSegmentPath(pose.rightLeg.mid, pose.rightLeg.end, 5.0, 2.9, {
              bulgePos: 0.34,
              bulgeA: 1.3,
              bulgeB: 1.5,
            });

            const lUpper = buildSculptedSegmentPath(pose.leftArm.root, pose.leftArm.mid, 5.4, 4.0, {
              bulgePos: 0.4,
              bulgeA: 1.3,
              bulgeB: 1.1,
            });
            const lFore = buildSculptedSegmentPath(pose.leftArm.mid, pose.leftArm.end, 3.8, 2.5, {
              bulgePos: 0.3,
              bulgeA: 1.0,
              bulgeB: 0.8,
            });
            const rUpper = buildSculptedSegmentPath(pose.rightArm.root, pose.rightArm.mid, 5.6, 4.1, {
              bulgePos: 0.4,
              bulgeA: 1.4,
              bulgeB: 1.2,
            });
            const rFore = buildSculptedSegmentPath(pose.rightArm.mid, pose.rightArm.end, 3.9, 2.6, {
              bulgePos: 0.3,
              bulgeA: 1.1,
              bulgeB: 0.9,
            });

            const lHand = buildHandGeometry(
              pose.leftArm.end,
              pose.leftHandAngle ?? 0,
              pose.leftHandStyle ?? 'open',
              -1
            );
            const rHand = buildHandGeometry(
              pose.rightArm.end,
              pose.rightHandAngle ?? 0,
              pose.rightHandStyle ?? 'fist',
              1
            );
            const isHangingFeet = pose.frontViewSneakers === 'hanging';
            const isSeatedFeet = pose.frontViewSneakers === 'seated';

            return (
              <g>
                {/* Seamless Grounded Legs (zero joint outlines) */}
                <g fill={`url(#proSkinF_${uid})`}>
                  <path d={lThigh} />
                  <circle cx={fmt(pose.leftLeg.mid[0])} cy={fmt(pose.leftLeg.mid[1])} r="4.9" />
                  <path d={lCalf} />
                  <path d={rThigh} />
                  <circle cx={fmt(pose.rightLeg.mid[0])} cy={fmt(pose.rightLeg.mid[1])} r="4.9" />
                  <path d={rCalf} />
                </g>

                {/* Subtle Inner Quad & Calf Illustrated Shading */}
                <g fill="none" stroke="#6E4836" strokeOpacity="0.24" strokeWidth="0.85" strokeLinecap="round">
                  <path d={buildInnerMuscleLine(pose.leftLeg.root, pose.leftLeg.mid, 7.4, 5.0, -1, 0.9, 0.25)} />
                  <path d={buildInnerMuscleLine(pose.rightLeg.root, pose.rightLeg.mid, 7.4, 5.0, 1, 0.9, 0.25)} />
                </g>

                {/* Front Athletic Sneakers (grounded, hanging, or tucked seated) */}
                {isSeatedFeet ? (
                  <g>
                    <ellipse cx={fmt(pose.leftLeg.end[0])} cy={fmt(pose.leftLeg.end[1])} rx="6.2" ry="3.2" fill="#182234" />
                    <ellipse cx={fmt(pose.rightLeg.end[0])} cy={fmt(pose.rightLeg.end[1])} rx="6.2" ry="3.2" fill="#182234" />
                  </g>
                ) : (
                  <g>
                    <g
                      transform={`translate(${fmt(pose.leftLeg.end[0])}, ${fmt(pose.leftLeg.end[1])}) ${
                        isHangingFeet ? 'rotate(-16)' : ''
                      }`}
                    >
                      <path d="M -7.4 1.5 C -7.4 -2.2, -3 -3.1, 1.5 -2.1 C 4.4 -1.4, 5.5 1.2, 5.1 3.7 L -7.1 3.7 Z" fill="#182234" />
                      <rect x="-7.3" y="3.1" width="12.6" height="2" rx="1" fill="#E2E8F0" />
                    </g>
                    <g
                      transform={`translate(${fmt(pose.rightLeg.end[0])}, ${fmt(pose.rightLeg.end[1])}) ${
                        isHangingFeet ? 'rotate(16)' : ''
                      }`}
                    >
                      <path d="M -5.1 3.7 C -5.5 1.2, -4.4 -1.4, -1.5 -2.1 C 3 -3.1, 7.4 -2.2, 7.4 1.5 L 7.1 3.7 Z" fill="#182234" />
                      <rect x="-5.3" y="3.1" width="12.6" height="2" rx="1" fill="#E2E8F0" />
                    </g>
                  </g>
                )}

                {/* Seamless Integrated Neck, Traps, Torso, Compression Tank & Shorts */}
                <g fill={`url(#proSkinF_${uid})`}>
                  <path d={neckTraps} />
                  <path d={torso.torsoPath} />
                  <circle cx={fmt(pose.leftShoulder[0])} cy={fmt(pose.leftShoulder[1])} r="6.4" />
                  <circle cx={fmt(pose.rightShoulder[0])} cy={fmt(pose.rightShoulder[1])} r="6.6" />
                  <path d={lUpper} />
                  <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="3.9" />
                  <path d={lFore} />
                  <g transform={lHand.transform}>
                    <path d={lHand.path} />
                  </g>
                  <path d={rUpper} />
                  <circle cx={fmt(pose.rightArm.mid[0])} cy={fmt(pose.rightArm.mid[1])} r="4.0" />
                  <path d={rFore} />
                  <g transform={rHand.transform}>
                    <path d={rHand.path} />
                  </g>
                </g>

                {/* Compression Tank & Shorts layered smoothly over seamless skin */}
                <path d={torso.tankPath} fill={`url(#proTank_${uid})`} stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="0.65" />
                <path d={torso.shortsPath} fill={`url(#proShorts_${uid})`} />

                {/* Subtle Illustrated Clavicle & Arm Muscle Contours */}
                <g fill="none" stroke="#6E4836" strokeOpacity="0.26" strokeWidth="0.85" strokeLinecap="round">
                  <path d={torso.claviclePath} />
                  <path d={buildInnerMuscleLine(pose.rightArm.root, pose.rightArm.mid, 5.4, 4.0, 1, 0.7, 0.28)} />
                </g>

                {/* Warm Studio Rim Highlights */}
                <g fill="none" stroke="#FFF1E6" strokeOpacity="0.44" strokeWidth="0.85" strokeLinecap="round">
                  <path d={buildLimbRimStroke(pose.rightArm.root, pose.rightArm.mid, 5.4, 4.1, -1, 1.3, 0.4)} />
                  <path d={buildLimbRimStroke(pose.rightLeg.root, pose.rightLeg.mid, 7.4, 5.0, 1, 1.6, 0.38)} />
                </g>

                {/* Minimalist Athletic Head & Hair */}
                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#proSkinF_${uid})`} />
                  <path d={headGeom.jawShadePath} fill="none" stroke="#6E4836" strokeOpacity="0.24" strokeWidth="0.75" strokeLinecap="round" />
                  <path d={headGeom.hairPath} fill="#101726" />
                  <path d={headGeom.rimPath} fill="none" stroke="#FFF1E6" strokeOpacity="0.36" strokeWidth="0.8" strokeLinecap="round" />
                </g>
              </g>
            );
          })()
        ) : (
          /* ================= SIDE / 3-4 PROFILE SEAMLESS ILLUSTRATED ATHLETE ================= */
          (() => {
            const torso = buildSideTorsoGeometry(
              pose.shoulder,
              pose.hip,
              pose.chestDir ?? 1,
              pose.breath,
              limScale
            );
            const headGeom = buildHeadContours(
              pose.head,
              pose.neckBase,
              pose.headFacing ?? 1,
              false,
              limScale
            );
            const neckTraps = buildNeckTrapsPath(pose.neckBase, pose.head, limScale);

            // Far-side / Background Limbs (~72% shaded depth, ZERO joint outlines)
            const bThigh = buildSculptedSegmentPath(pose.backLeg.root, pose.backLeg.mid, 7.5 * limScale, 4.8 * limScale, {
              bulgePos: 0.38,
              bulgeA: 1.9,
              bulgeB: 1.2,
            });
            const bCalf = buildSculptedSegmentPath(pose.backLeg.mid, pose.backLeg.end, 4.6 * limScale, 2.7 * limScale, {
              bulgePos: 0.32,
              bulgeA: 0.9,
              bulgeB: 1.8,
            });
            const bUpper = buildSculptedSegmentPath(pose.backArm.root, pose.backArm.mid, 5.0 * limScale, 3.8 * limScale, {
              bulgePos: 0.4,
              bulgeA: 1.2,
              bulgeB: 1.0,
            });
            const bFore = buildSculptedSegmentPath(pose.backArm.mid, pose.backArm.end, 3.6 * limScale, 2.4 * limScale, {
              bulgePos: 0.32,
              bulgeA: 1.0,
              bulgeB: 0.7,
            });
            const bSneaker = buildSneakerGeometry(
              pose.backLeg.end,
              pose.backSneaker?.angle ?? 0,
              pose.backSneaker?.facing ?? 1,
              pose.backSneaker?.scale ?? 0.9
            );
            const bHand = buildHandGeometry(
              pose.backArm.end,
              pose.backHandAngle ?? 0,
              pose.backHandStyle ?? 'fist',
              pose.backHandFacing ?? pose.headFacing ?? 1,
              limScale
            );

            // Near-side / Foreground Limbs (100% sunlit warm athletic skin, ZERO joint outlines)
            const fThigh = buildSculptedSegmentPath(pose.frontLeg.root, pose.frontLeg.mid, 8.1 * limScale, 5.1 * limScale, {
              bulgePos: 0.38,
              bulgeA: 2.2,
              bulgeB: 1.4,
            });
            const fCalf = buildSculptedSegmentPath(pose.frontLeg.mid, pose.frontLeg.end, 4.9 * limScale, 2.8 * limScale, {
              bulgePos: 0.32,
              bulgeA: 1.0,
              bulgeB: 2.1,
            });
            const fUpper = buildSculptedSegmentPath(pose.frontArm.root, pose.frontArm.mid, 5.4 * limScale, 4.0 * limScale, {
              bulgePos: 0.4,
              bulgeA: 1.5,
              bulgeB: 1.2,
            });
            const fFore = buildSculptedSegmentPath(pose.frontArm.mid, pose.frontArm.end, 3.9 * limScale, 2.5 * limScale, {
              bulgePos: 0.32,
              bulgeA: 1.1,
              bulgeB: 0.8,
            });
            const fSneaker = buildSneakerGeometry(
              pose.frontLeg.end,
              pose.frontSneaker?.angle ?? 0,
              pose.frontSneaker?.facing ?? 1,
              pose.frontSneaker?.scale ?? 0.96
            );
            const fHand = buildHandGeometry(
              pose.frontArm.end,
              pose.frontHandAngle ?? 0,
              pose.frontHandStyle ?? 'fist',
              pose.frontHandFacing ?? pose.headFacing ?? 1,
              limScale
            );

            return (
              <g>
                {/* LAYER A: Far-Side / Background Limbs (seamless shaded depth) */}
                <g opacity="0.92">
                  <g fill={`url(#proSkinB_${uid})`}>
                    <path d={bThigh} />
                    <circle cx={fmt(pose.backLeg.mid[0])} cy={fmt(pose.backLeg.mid[1])} r={fmt(4.6 * limScale)} />
                    <path d={bCalf} />
                    <path d={bUpper} />
                    <circle cx={fmt(pose.backArm.mid[0])} cy={fmt(pose.backArm.mid[1])} r={fmt(3.6 * limScale)} />
                    <path d={bFore} />
                    <g transform={bHand.transform}>
                      <path d={bHand.path} />
                    </g>
                  </g>
                  <g transform={bSneaker.transform}>
                    <path d={bSneaker.upperPath} fill="#111827" />
                    <path d={bSneaker.solePath} fill="#64748B" />
                  </g>
                </g>

                {/* LAYER B: Seamless Neck + Torso + Apparel + Head */}
                <g fill={`url(#proSkinF_${uid})`}>
                  <path d={neckTraps} />
                  <path d={torso.torsoPath} />
                </g>
                <path d={torso.tankPath} fill={`url(#proTank_${uid})`} stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="0.65" />
                <path d={torso.tankSeamPath} fill="none" stroke="#94A3B8" strokeOpacity="0.16" strokeWidth="0.7" strokeLinecap="round" />
                <path d={torso.shortsPath} fill={`url(#proShorts_${uid})`} />
                <path d={torso.rimPath} fill="none" stroke="#FFF1E6" strokeOpacity="0.32" strokeWidth="0.85" strokeLinecap="round" />

                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#proSkinF_${uid})`} />
                  <path d={headGeom.jawShadePath} fill="none" stroke="#6E4836" strokeOpacity="0.24" strokeWidth="0.75" strokeLinecap="round" />
                  <path d={headGeom.hairPath} fill="#101726" />
                  <path d={headGeom.rimPath} fill="none" stroke="#FFF1E6" strokeOpacity="0.38" strokeWidth="0.85" strokeLinecap="round" />
                </g>

                {/* LAYER C: Seamless Foreground Leg + Shorts Cuff + Athletic Sneaker */}
                <g fill={`url(#proSkinF_${uid})`}>
                  <path d={fThigh} />
                  <circle cx={fmt(pose.frontLeg.mid[0])} cy={fmt(pose.frontLeg.mid[1])} r={fmt(4.9 * limScale)} />
                  <path d={fCalf} />
                </g>
                <path d={torso.shortsPath} fill={`url(#proShorts_${uid})`} />

                <g transform={fSneaker.transform}>
                  <path d={fSneaker.upperPath} fill="#182234" />
                  <path d={fSneaker.solePath} fill="#E2E8F0" />
                  <line x1="-2.5" y1="2.2" x2="7.2" y2="2.2" stroke={accentSecondary} strokeOpacity="0.75" strokeWidth="0.85" strokeLinecap="round" />
                </g>

                {/* LAYER D: Seamless Foreground Shoulder + Arm + Elbow Blend + Hand */}
                <g fill={`url(#proSkinF_${uid})`}>
                  <circle cx={fmt(pose.shoulder[0])} cy={fmt(pose.shoulder[1])} r={fmt(5.9 * limScale)} />
                  <path d={fUpper} />
                  <circle cx={fmt(pose.frontArm.mid[0])} cy={fmt(pose.frontArm.mid[1])} r={fmt(3.8 * limScale)} />
                  <path d={fFore} />
                  <g transform={fHand.transform}>
                    <path d={fHand.path} />
                  </g>
                </g>

                {/* Subtle Illustrated Inner Muscle Shading Lines (bicep/tricep, quad, calf) */}
                <g fill="none" stroke="#6E4836" strokeOpacity="0.25" strokeWidth="0.8" strokeLinecap="round">
                  <path d={buildInnerMuscleLine(pose.frontLeg.root, pose.frontLeg.mid, 7.8 * limScale, 4.9 * limScale, 1, 0.9, 0.25)} />
                  <path d={buildInnerMuscleLine(pose.frontLeg.mid, pose.frontLeg.end, 4.8 * limScale, 2.8 * limScale, -1, 0.9, 0.24)} />
                  <path d={buildInnerMuscleLine(pose.frontArm.root, pose.frontArm.mid, 5.2 * limScale, 3.9 * limScale, -1, 0.6, 0.24)} />
                </g>

                {/* Soft Studio Rim Highlights along sunlit foreground curves */}
                <g fill="none" stroke="#FFF1E6" strokeOpacity="0.42" strokeWidth="0.85" strokeLinecap="round">
                  <path d={buildLimbRimStroke(pose.frontLeg.root, pose.frontLeg.mid, 7.8 * limScale, 4.9 * limScale, 1, 1.9, 0.38)} />
                  <path d={buildLimbRimStroke(pose.frontArm.root, pose.frontArm.mid, 5.2 * limScale, 3.9 * limScale, 1, 1.3, 0.4)} />
                </g>
              </g>
            );
          })()
        )}

        {/* 6. SCULPTED ANATOMICAL MUSCLE ACTIVATION OVERLAY (Crisp MuscleWiki Style, ZERO Blurry Blotches) */}
        <g pointerEvents="none">
          {(pose.muscles || []).map((m, idx) => {
            const intensity = clamp(act * (m.weight ?? 1), 0, 1);
            const opacity = clamp(0.2 + intensity * 0.62, 0.18, 0.82);
            const scale = 0.94 + intensity * 0.1;
            const shape = buildAnatomicalMuscleShape(m.id, m.rx, m.ry);
            return (
              <g
                key={`${m.id}-${idx}`}
                transform={`translate(${fmt(m.x)}, ${fmt(m.y)}) rotate(${fmt(m.rot || 0)}) scale(${fmt(scale)})`}
                opacity={fmt(opacity)}
              >
                <path
                  d={shape.path}
                  fill={`url(#proMuscleFill_${uid})`}
                  stroke="#FDA4AF"
                  strokeOpacity={fmt(0.26 + intensity * 0.3)}
                  strokeWidth="0.6"
                />
                {shape.fibers.map((d, fIdx) => (
                  <path
                    key={fIdx}
                    d={d}
                    fill="none"
                    stroke="#FFE4E6"
                    strokeOpacity={fmt(0.2 + intensity * 0.25)}
                    strokeWidth="0.65"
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
            <ProDumbbellProp key={`fp-${idx}`} {...prop} uid={uid} />
          ) : prop.type === 'plate' ? (
            <ProPlateProp key={`fp-${idx}`} {...prop} uid={uid} />
          ) : null
        )}

        {(pose.contactDots || []).map((dot, idx) => (
          <g key={`cd-${idx}`} pointerEvents="none" opacity={dot.opacity !== undefined ? fmt(dot.opacity) : 1}>
            <circle
              cx={fmt(dot.x)}
              cy={fmt(dot.y)}
              r={fmt(dot.r || 4.5)}
              fill="none"
              stroke={accentSecondary}
              strokeOpacity="0.6"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle cx={fmt(dot.x)} cy={fmt(dot.y)} r="1.8" fill={accentSecondary} opacity="0.8" />
          </g>
        ))}
      </svg>
    );
  };

  /* ======================= HANDSTAND VARIANT WRAPPER ======================= */
  if (isHandstandVariant) {
    return (
      <div
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center bg-[#060A10] select-none overflow-hidden"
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

        <div
          className={`absolute top-2 left-2.5 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider backdrop-blur-md transition-colors ${phasePillClasses}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${phaseDotClasses}`} />
          <span>{phasePillText}</span>
        </div>

        {showControls && (
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
              aria-label={speed === 1 ? 'Switch to 0.5x slow motion' : 'Switch to 1x normal speed'}
              className={`min-h-[26px] px-2 py-0.5 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 btn-spring ${
                speed === 0.5
                  ? 'bg-cyan-950/90 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-950/92 border-white/15 text-zinc-300 hover:border-neon/60'
              }`}
            >
              <Gauge size={11} />
              <span>{speed === 0.5 ? '0.5x' : '1x'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocalPlaying((p) => !p)}
              aria-label={localPlaying ? 'Pause animation' : 'Play animation'}
              className={`min-h-[26px] min-w-[26px] px-1.5 py-0.5 rounded-lg border flex items-center justify-center btn-spring ${
                localPlaying
                  ? 'bg-slate-950/92 border-white/15 text-neon hover:border-neon/60'
                  : 'bg-emerald-950/90 border-neon/60 text-neon'
              }`}
            >
              {localPlaying ? <Pause size={12} /> : <Play size={12} />}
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
        className={`relative rounded-2xl overflow-hidden border border-white/12 bg-[#060A10] shadow-inner ${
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

        <div
          className={`absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider transition-colors ${phasePillClasses}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${phaseDotClasses}`} />
          <span>{phasePillText}</span>
        </div>

        {showControls && (
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
              aria-label={speed === 1 ? 'Switch to 0.5x slow motion' : 'Switch to 1x normal speed'}
              className={`min-h-[28px] px-2 py-1 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 btn-spring ${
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
              onClick={() => setLocalPlaying((p) => !p)}
              aria-label={localPlaying ? 'Pause form animation' : 'Play form animation'}
              className={`min-h-[28px] min-w-[28px] px-2 py-1 rounded-lg border flex items-center justify-center btn-spring ${
                localPlaying
                  ? 'bg-slate-950/90 border-white/15 text-amber-400 hover:border-amber-400/60'
                  : 'bg-amber-950/90 border-amber-400/60 text-amber-300'
              }`}
            >
              {localPlaying ? <Pause size={12} /> : <Play size={12} />}
            </button>
          </div>
        )}

        {(displayMuscles || displayGear) && (
          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            {displayMuscles ? (
              <span className="text-[10px] font-medium text-zinc-300/90 bg-slate-950/90 border border-white/10 px-2 py-0.5 rounded-md truncate">
                {displayMuscles}
              </span>
            ) : (
              <span />
            )}
            {displayGear && (
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/40 text-amber-300 shrink-0">
                {displayGear}
              </span>
            )}
          </div>
        )}
      </div>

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

export default ProAthleteRigSVG;
