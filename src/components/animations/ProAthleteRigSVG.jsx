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
 * Clean Matte Charcoal Flat-Vector Hex Dumbbell Prop — pinned strictly to IK wrist coordinates.
 * Scaled naturally for `heavy` (13kg), `pair` (6.5kg), and `light` (5kg).
 */
function StudioDumbbellProp({ x, y, tier = 'pair', orientation = 'horizontal', angle = 0 }) {
  const plateW = tier === 'heavy' ? 5.6 : tier === 'light' ? 3.6 : 4.4;
  const plateH = tier === 'heavy' ? 16.4 : tier === 'light' ? 10.6 : 13.0;
  const span = tier === 'heavy' ? 10.4 : tier === 'light' ? 7.6 : 8.8;
  const rot = (orientation === 'vertical' ? 90 : 0) + (Number(angle) || 0);

  return (
    <g transform={`translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(rot)})`}>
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

      {/* Left matte charcoal hex plate */}
      <rect
        x={-span - plateW + 1.4}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="1.8"
        fill="#334155"
      />
      <rect
        x={-span - plateW + 2.1}
        y={-plateH / 2 + 1.5}
        width="1.3"
        height={plateH - 3}
        rx="0.6"
        fill="#475569"
      />

      {/* Right matte charcoal hex plate */}
      <rect
        x={span - 1.4}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="1.8"
        fill="#334155"
      />
      <rect
        x={span - 0.6}
        y={-plateH / 2 + 1.5}
        width="1.3"
        height={plateH - 3}
        rx="0.6"
        fill="#475569"
      />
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
function StudioWallProp({ wall }) {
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
        fill="#E2E8F0"
      />
      {/* Subtle architectural panel lines */}
      <g stroke="#CBD5E1" strokeWidth="0.8" opacity="0.7">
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
        stroke="#94A3B8"
        strokeWidth="2.2"
      />
      {/* Baseboard trim */}
      <rect
        x={fmt(side === 'left' ? edgeX - 5 : edgeX)}
        y={fmt(floorY - 8)}
        width="5"
        height="8"
        fill="#CBD5E1"
      />
    </g>
  );
}

/**
 * Minimalist Slate Studio Floor Mat (side profile OR wide perspective mat)
 */
function StudioMatProp({ mat }) {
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
        <polygon points={pts} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
        <line
          x1={fmt(cx - topW * 0.44)}
          y1={fmt(topY + 3)}
          x2={fmt(cx + topW * 0.44)}
          y2={fmt(topY + 3)}
          stroke="#FFFFFF"
          strokeOpacity="0.65"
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
        fill="#475569"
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
  cues = [],
  compact = false,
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
    const act = clamp(tempo.muscleActivation ?? 0.6, 0, 1);

    const backProps = (pose.props || []).filter((p) => p.layer === 'back');
    const frontProps = (pose.props || []).filter((p) => p.layer !== 'back');

    return (
      <svg
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={`${exerciseName || exerciseId} exercise form animation`}
      >
        <defs>
          {/* Warm Flat-Vector Athletic Skin — Foreground (#EFA989) */}
          <linearGradient id={`stSkinF_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F3B395" />
            <stop offset="55%" stopColor="#EFA989" />
            <stop offset="100%" stopColor="#E49A7A" />
          </linearGradient>

          {/* Warm Flat-Vector Athletic Skin — Background Depth (#DC9272) */}
          <linearGradient id={`stSkinB_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DC9272" />
            <stop offset="100%" stopColor="#CE8364" />
          </linearGradient>

          {/* Clean Sky-Royal Athletic Tank Top (#3B9EE8 -> #257DC5) */}
          <linearGradient id={`stTank_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B9EE8" />
            <stop offset="72%" stopColor="#2F8ED9" />
            <stop offset="100%" stopColor="#257DC5" />
          </linearGradient>

          {/* Matte Dark Charcoal Training Shorts (#1F2937) */}
          <linearGradient id={`stShorts_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#283548" />
            <stop offset="100%" stopColor="#1F2937" />
          </linearGradient>

          {/* Crisp Sky/Cyan Motion Arrowhead (#38BDF8) */}
          <marker
            id={`stArrow_${uid}`}
            viewBox="0 0 10 10"
            refX="6"
            refY="5"
            markerWidth="5.2"
            markerHeight="5.2"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#38BDF8" />
          </marker>
        </defs>

        {/* 1. CLEAN BRIGHT STUDIO BACKDROP & FLOOR PLANE */}
        <rect x="0" y="0" width="320" height="200" fill="#F8FAFC" />
        <rect x="0" y={floorY} width="320" height={200 - floorY} fill="#EFF3F8" />
        <line x1="0" y1={floorY} x2="320" y2={floorY} stroke="#E2E8F0" strokeWidth="1" />

        {/* Stage Wall, Pull-Up Bar, Bench & Mat */}
        <StudioWallProp wall={rigSpec.stage?.wall} />
        <StudioPullupBarProp pullupBar={rigSpec.stage?.pullupBar} />
        <StudioBenchProp bench={rigSpec.stage?.bench} />
        <StudioMatProp mat={rigSpec.stage?.mat} />

        {/* 2. SOFT GROUND CONTACT SHADOW (#CBD5E1) */}
        {pose.shadow && (
          <ellipse
            cx={fmt(pose.shadow.cx)}
            cy={fmt(pose.shadow.cy ?? floorY + 1.2)}
            rx={fmt(pose.shadow.rx)}
            ry={fmt(pose.shadow.ry)}
            fill="#CBD5E1"
            opacity={fmt(clamp((pose.shadow.opacity ?? 0.55) * 1.15, 0.35, 0.78))}
          />
        )}

        {/* 3. CLEAN MINIMAL SKY/CYAN MOTION ARROWS (NO HUD TEXT LABELS) */}
        {(pose.guides || []).map((g, idx) => {
          if (g.type === 'line') {
            return (
              <line
                key={idx}
                x1={fmt(g.x1)}
                y1={fmt(g.y1)}
                x2={fmt(g.x2)}
                y2={fmt(g.y2)}
                stroke="#38BDF8"
                strokeOpacity="0.45"
                strokeWidth="1.2"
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
                stroke="#38BDF8"
                strokeWidth="1.7"
                strokeLinecap="round"
                markerStart={`url(#stArrow_${uid})`}
                markerEnd={`url(#stArrow_${uid})`}
                opacity="0.88"
              />
            );
          }
          if (g.type === 'arc') {
            return (
              <path
                key={idx}
                d={g.d}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.65"
                strokeLinecap="round"
                markerStart={g.bidirectional ? `url(#stArrow_${uid})` : undefined}
                markerEnd={g.noMarker ? undefined : `url(#stArrow_${uid})`}
                opacity="0.86"
              />
            );
          }
          return null;
        })}

        {/* 4. BACK EQUIPMENT PROPS */}
        {backProps.map((prop, idx) =>
          prop.type === 'dumbbell' ? (
            <StudioDumbbellProp key={`bp-${idx}`} {...prop} />
          ) : prop.type === 'plate' ? (
            <StudioPlateProp key={`bp-${idx}`} {...prop} />
          ) : null
        )}

        {/* 5. FLAT-VECTOR ILLUSTRATED ANATOMICAL ATHLETE */}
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
                {/* Head */}
                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#stSkinF_${uid})`} />
                  <path d={headGeom.hairPath} fill="#374151" />
                </g>

                {/* Seamless Upper Chest, Shoulders & Torso Base */}
                <path d={pose.torsoBasePath} fill={`url(#stSkinF_${uid})`} />
                {/* Sky-Royal Athletic Tank */}
                <path d={pose.tankPath} fill={`url(#stTank_${uid})`} />
                {/* Charcoal Training Shorts */}
                <path d={pose.shortsPath} fill={`url(#stShorts_${uid})`} />

                {/* Bent Knees & Shins */}
                <g fill={`url(#stSkinB_${uid})`}>
                  <path d={lThigh} />
                  <path d={rThigh} />
                </g>
                <g fill={`url(#stSkinF_${uid})`}>
                  <path d={lShin} />
                  <path d={rShin} />
                  <circle cx={fmt(pose.leftKnee[0])} cy={fmt(pose.leftKnee[1])} r="5.5" />
                  <circle cx={fmt(pose.rightKnee[0])} cy={fmt(pose.rightKnee[1])} r="5.5" />
                </g>

                {/* Clean Athletic Sneakers (#4B5563 upper + #E5E7EB sole) */}
                <g transform={`translate(${fmt(pose.leftAnkle[0])}, ${fmt(pose.leftAnkle[1])})`}>
                  <ellipse cx="-1" cy="2" rx="6.8" ry="3.8" fill="#4B5563" />
                  <rect x="-7.5" y="4" width="13" height="2.1" rx="1" fill="#E5E7EB" />
                </g>
                <g transform={`translate(${fmt(pose.rightAnkle[0])}, ${fmt(pose.rightAnkle[1])})`}>
                  <ellipse cx="1" cy="2" rx="6.8" ry="3.8" fill="#4B5563" />
                  <rect x="-5.5" y="4" width="13" height="2.1" rx="1" fill="#E5E7EB" />
                </g>

                {/* Smooth Rounded Sweeping Arms */}
                <g fill={`url(#stSkinF_${uid})`}>
                  <ellipse
                    cx={fmt(pose.leftShoulder[0] + 1)}
                    cy={fmt(pose.leftShoulder[1] + 0.5)}
                    rx="6.2"
                    ry="5.2"
                    transform={`rotate(-18 ${fmt(pose.leftShoulder[0])} ${fmt(pose.leftShoulder[1])})`}
                  />
                  <path d={lUpper} />
                  <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="3.9" />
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
                  <circle cx={fmt(pose.rightArm.mid[0])} cy={fmt(pose.rightArm.mid[1])} r="3.9" />
                  <path d={rFore} />
                  <g transform={rHand.transform}>
                    <path d={rHand.path} />
                  </g>
                </g>

                {/* Subtle Inner Arm Contour Linework */}
                <g fill="none" stroke="#C87E5E" strokeOpacity="0.28" strokeWidth="0.8" strokeLinecap="round">
                  <path d={buildInnerMuscleLine(pose.leftArm.root, pose.leftArm.mid, 5.2, 4.0, -1, 0.7, 0.3)} />
                  <path d={buildInnerMuscleLine(pose.rightArm.root, pose.rightArm.mid, 5.2, 4.0, 1, 0.7, 0.3)} />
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
                {/* Grounded Legs (slight left/right flat-vector tone separation) */}
                <g fill={`url(#stSkinB_${uid})`}>
                  <path d={lThigh} />
                  <circle cx={fmt(pose.leftLeg.mid[0])} cy={fmt(pose.leftLeg.mid[1])} r="4.9" />
                  <path d={lCalf} />
                </g>
                <g fill={`url(#stSkinF_${uid})`}>
                  <path d={rThigh} />
                  <circle cx={fmt(pose.rightLeg.mid[0])} cy={fmt(pose.rightLeg.mid[1])} r="4.9" />
                  <path d={rCalf} />
                </g>

                {/* Subtle Inner Quad Shading */}
                <g fill="none" stroke="#C87E5E" strokeOpacity="0.24" strokeWidth="0.8" strokeLinecap="round">
                  <path d={buildInnerMuscleLine(pose.leftLeg.root, pose.leftLeg.mid, 7.4, 5.0, -1, 0.9, 0.25)} />
                  <path d={buildInnerMuscleLine(pose.rightLeg.root, pose.rightLeg.mid, 7.4, 5.0, 1, 0.9, 0.25)} />
                </g>

                {/* Clean Athletic Sneakers */}
                {isSeatedFeet ? (
                  <g>
                    <ellipse cx={fmt(pose.leftLeg.end[0])} cy={fmt(pose.leftLeg.end[1])} rx="6.2" ry="3.2" fill="#4B5563" />
                    <ellipse cx={fmt(pose.rightLeg.end[0])} cy={fmt(pose.rightLeg.end[1])} rx="6.2" ry="3.2" fill="#4B5563" />
                  </g>
                ) : (
                  <g>
                    <g
                      transform={`translate(${fmt(pose.leftLeg.end[0])}, ${fmt(pose.leftLeg.end[1])}) ${
                        isHangingFeet ? 'rotate(-16)' : ''
                      }`}
                    >
                      <path d="M -7.4 1.5 C -7.4 -2.2, -3 -3.1, 1.5 -2.1 C 4.4 -1.4, 5.5 1.2, 5.1 3.7 L -7.1 3.7 Z" fill="#4B5563" />
                      <rect x="-7.3" y="3.1" width="12.6" height="2.1" rx="1" fill="#E5E7EB" />
                    </g>
                    <g
                      transform={`translate(${fmt(pose.rightLeg.end[0])}, ${fmt(pose.rightLeg.end[1])}) ${
                        isHangingFeet ? 'rotate(16)' : ''
                      }`}
                    >
                      <path d="M -5.1 3.7 C -5.5 1.2, -4.4 -1.4, -1.5 -2.1 C 3 -3.1, 7.4 -2.2, 7.4 1.5 L 7.1 3.7 Z" fill="#4B5563" />
                      <rect x="-5.3" y="3.1" width="12.6" height="2.1" rx="1" fill="#E5E7EB" />
                    </g>
                  </g>
                )}

                {/* Seamless Neck, Traps, Torso & Arms */}
                <g fill={`url(#stSkinF_${uid})`}>
                  <path d={neckTraps} />
                  <path d={torso.torsoPath} />
                  <circle cx={fmt(pose.leftShoulder[0])} cy={fmt(pose.leftShoulder[1])} r="6.4" />
                  <circle cx={fmt(pose.rightShoulder[0])} cy={fmt(pose.rightShoulder[1])} r="6.6" />
                  <path d={lUpper} />
                  <circle cx={fmt(pose.leftArm.mid[0])} cy={fmt(pose.leftArm.mid[1])} r="4.0" />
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

                {/* Sky-Royal Tank Top & Charcoal Training Shorts */}
                <path d={torso.tankPath} fill={`url(#stTank_${uid})`} />
                <path d={torso.shortsPath} fill={`url(#stShorts_${uid})`} />

                {/* Subtle Clavicle & Arm Contours */}
                <g fill="none" stroke="#C87E5E" strokeOpacity="0.26" strokeWidth="0.8" strokeLinecap="round">
                  <path d={torso.claviclePath} />
                  <path d={buildInnerMuscleLine(pose.rightArm.root, pose.rightArm.mid, 5.4, 4.0, 1, 0.7, 0.28)} />
                </g>

                {/* Clean Head & Neat Hair Cap (#374151) */}
                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#stSkinF_${uid})`} />
                  <path d={headGeom.jawShadePath} fill="none" stroke="#C87E5E" strokeOpacity="0.24" strokeWidth="0.7" strokeLinecap="round" />
                  <path d={headGeom.hairPath} fill="#374151" />
                </g>
              </g>
            );
          })()
        ) : (
          /* ================= SIDE / 3-4 PROFILE FLAT-VECTOR ATHLETE ================= */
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

            // Far-side / Background Limbs (#DC9272 clean depth separation, zero dark outlines)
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

            // Near-side / Foreground Limbs (#EFA989 natural warm flat skin)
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
                {/* LAYER A: Far-Side / Background Limbs (#DC9272) */}
                <g>
                  <g fill={`url(#stSkinB_${uid})`}>
                    <path d={bThigh} />
                    <circle cx={fmt(pose.backLeg.mid[0])} cy={fmt(pose.backLeg.mid[1])} r={fmt(4.6 * limScale)} />
                    <path d={bCalf} />
                    <path d={bUpper} />
                    <circle cx={fmt(pose.backArm.mid[0])} cy={fmt(pose.backArm.mid[1])} r={fmt(3.7 * limScale)} />
                    <path d={bFore} />
                    <g transform={bHand.transform}>
                      <path d={bHand.path} />
                    </g>
                  </g>
                  <g transform={bSneaker.transform}>
                    <path d={bSneaker.upperPath} fill="#374151" />
                    <path d={bSneaker.solePath} fill="#CBD5E1" />
                  </g>
                </g>

                {/* LAYER B: Seamless Neck + Torso + Sky-Royal Tank + Head */}
                <g fill={`url(#stSkinF_${uid})`}>
                  <path d={neckTraps} />
                  <path d={torso.torsoPath} />
                </g>
                <path d={torso.tankPath} fill={`url(#stTank_${uid})`} />
                <path d={torso.tankSeamPath} fill="none" stroke="#257DC5" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
                <path d={torso.shortsPath} fill={`url(#stShorts_${uid})`} />

                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#stSkinF_${uid})`} />
                  <path d={headGeom.jawShadePath} fill="none" stroke="#C87E5E" strokeOpacity="0.24" strokeWidth="0.7" strokeLinecap="round" />
                  <path d={headGeom.hairPath} fill="#374151" />
                </g>

                {/* LAYER C: Foreground Leg + Shorts Cuff + Clean Athletic Sneaker */}
                <g fill={`url(#stSkinF_${uid})`}>
                  <path d={fThigh} />
                  <circle cx={fmt(pose.frontLeg.mid[0])} cy={fmt(pose.frontLeg.mid[1])} r={fmt(4.9 * limScale)} />
                  <path d={fCalf} />
                </g>
                <path d={torso.shortsPath} fill={`url(#stShorts_${uid})`} />

                <g transform={fSneaker.transform}>
                  <path d={fSneaker.upperPath} fill="#4B5563" />
                  <path d={fSneaker.solePath} fill="#E5E7EB" />
                  <line x1="-2.5" y1="2.2" x2="7.0" y2="2.2" stroke="#3B9EE8" strokeWidth="0.9" strokeLinecap="round" />
                </g>

                {/* LAYER D: Foreground Shoulder + Arm + Hand */}
                <g fill={`url(#stSkinF_${uid})`}>
                  <circle cx={fmt(pose.shoulder[0])} cy={fmt(pose.shoulder[1])} r={fmt(5.9 * limScale)} />
                  <path d={fUpper} />
                  <circle cx={fmt(pose.frontArm.mid[0])} cy={fmt(pose.frontArm.mid[1])} r={fmt(3.9 * limScale)} />
                  <path d={fFore} />
                  <g transform={fHand.transform}>
                    <path d={fHand.path} />
                  </g>
                </g>

                {/* Subtle Warm Flat-Vector Inner Contours */}
                <g fill="none" stroke="#C87E5E" strokeOpacity="0.25" strokeWidth="0.8" strokeLinecap="round">
                  <path d={buildInnerMuscleLine(pose.frontLeg.root, pose.frontLeg.mid, 7.8 * limScale, 4.9 * limScale, 1, 0.9, 0.25)} />
                  <path d={buildInnerMuscleLine(pose.frontLeg.mid, pose.frontLeg.end, 4.8 * limScale, 2.8 * limScale, -1, 0.9, 0.24)} />
                  <path d={buildInnerMuscleLine(pose.frontArm.root, pose.frontArm.mid, 5.2 * limScale, 3.9 * limScale, -1, 0.6, 0.24)} />
                </g>

                {/* Crisp Soft Light Highlight along sunlit top contour */}
                <g fill="none" stroke="#FCE1D2" strokeOpacity="0.45" strokeWidth="0.85" strokeLinecap="round">
                  <path d={buildLimbRimStroke(pose.frontLeg.root, pose.frontLeg.mid, 7.8 * limScale, 4.9 * limScale, 1, 1.9, 0.38)} />
                  <path d={buildLimbRimStroke(pose.frontArm.root, pose.frontArm.mid, 5.2 * limScale, 3.9 * limScale, 1, 1.3, 0.4)} />
                </g>
              </g>
            );
          })()
        )}

        {/* 6. CLEAN CORAL-RED TARGET MUSCLE TINT (#EF4444 at crisp low opacity — NO neon halo) */}
        <g pointerEvents="none">
          {(pose.muscles || []).map((m, idx) => {
            const intensity = clamp(act * (m.weight ?? 1), 0, 1);
            const opacity = clamp(0.14 + intensity * 0.28, 0.14, 0.42);
            const scale = 0.96 + intensity * 0.05;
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
      </svg>
    );
  };

  /* ======================= MINIMAL / THUMBNAIL / FULL-STAGE MODE ======================= */
  if (minimal) {
    return (
      <div
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center bg-[#F8FAFC] select-none overflow-hidden"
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
      </div>
    );
  }

  /* ======================= HANDSTAND VARIANT WRAPPER ======================= */
  if (variant === 'handstand') {
    return (
      <div
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center bg-[#F8FAFC] select-none overflow-hidden"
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
        className={`relative rounded-2xl overflow-hidden border border-[#E8EDF5] bg-[#F8FAFC] ${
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
