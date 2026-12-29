import { memo, useEffect, useId, useRef, useState } from 'react';
import { Gauge, Pause, Play } from 'lucide-react';
import {
  buildFrontTorsoGeometry,
  buildHandGeometry,
  buildHeadContours,
  buildLimbRimStroke,
  buildSculptedSegmentPath,
  buildSideTorsoGeometry,
  buildSneakerGeometry,
  clamp,
  evaluateHumanTempo,
  fmt,
} from './proRigEngine';
import { PRO_RIG_POSES, resolveProRigId } from './proRigPoses';

/**
 * Shaded Gold & Obsidian Pro Dumbbell Prop — pinned strictly to IK wrist coordinates.
 * Visually scaled for `heavy` (13kg), `pair` (6.5kg), and `light` (5kg).
 */
function ProDumbbellProp({ x, y, tier = 'pair', orientation = 'horizontal', angle = 0, uid }) {
  const plateW = tier === 'heavy' ? 6.6 : tier === 'light' ? 4.2 : 5.2;
  const plateH = tier === 'heavy' ? 20 : tier === 'light' ? 12.5 : 15.5;
  const span = tier === 'heavy' ? 13 : tier === 'light' ? 9.5 : 11;
  const rot = (orientation === 'vertical' ? 90 : 0) + (Number(angle) || 0);

  return (
    <g transform={`translate(${fmt(x)}, ${fmt(y)}) rotate(${fmt(rot)})`}>
      {/* Subtle ambient metallic glow */}
      <ellipse cx="0" cy="0" rx={span + plateW} ry={plateH * 0.56} fill={`url(#proDbGlow_${uid})`} opacity="0.28" />

      {/* Knurled steel grip bar */}
      <rect
        x={-span}
        y="-2.2"
        width={span * 2}
        height="4.4"
        rx="1.8"
        fill="#CBD5E1"
        stroke="#0F172A"
        strokeWidth="0.7"
      />
      {/* Brushed Gold inner lock collars */}
      <rect x={-span + 1.8} y="-3.6" width="2.5" height="7.2" rx="1" fill={`url(#proGold_${uid})`} />
      <rect x={span - 4.3} y="-3.6" width="2.5" height="7.2" rx="1" fill={`url(#proGold_${uid})`} />

      {/* Left chamfered obsidian weight plate */}
      <rect
        x={-span - plateW + 1.5}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="2.1"
        fill={`url(#proPlate_${uid})`}
        stroke="#F59E0B"
        strokeOpacity="0.65"
        strokeWidth="0.75"
      />
      <line
        x1={-span - plateW + 3.2}
        y1={-plateH / 2 + 2}
        x2={-span - plateW + 3.2}
        y2={plateH / 2 - 2}
        stroke="#FFFFFF"
        strokeOpacity="0.32"
        strokeWidth="0.8"
        strokeLinecap="round"
      />

      {/* Right chamfered obsidian weight plate */}
      <rect
        x={span - 1.5}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx="2.1"
        fill={`url(#proPlate_${uid})`}
        stroke="#F59E0B"
        strokeOpacity="0.65"
        strokeWidth="0.75"
      />
      <line
        x1={span + 0.3}
        y1={-plateH / 2 + 2}
        x2={span + 0.3}
        y2={plateH / 2 - 2}
        stroke="#FFFFFF"
        strokeOpacity="0.32"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Dark Pro Studio Bench / Elevated Box Prop (e.g., Decline Push-ups)
 */
function ProBenchProp({ bench, uid }) {
  if (!bench) return null;
  const { x, width, topY, floorY } = bench;
  const legH = floorY - topY - 10;
  return (
    <g>
      {/* Bench contact shadow */}
      <ellipse
        cx={x + width * 0.5}
        cy={floorY + 1}
        rx={width * 0.54}
        ry="4.2"
        fill="#000000"
        opacity="0.65"
      />
      {/* Brushed steel legs */}
      <rect
        x={x + 7}
        y={topY + 9}
        width="5.5"
        height={legH}
        rx="1.5"
        fill="#1E293B"
        stroke="#475569"
        strokeWidth="0.7"
      />
      <rect
        x={x + width - 12.5}
        y={topY + 9}
        width="5.5"
        height={legH}
        rx="1.5"
        fill="#1E293B"
        stroke="#475569"
        strokeWidth="0.7"
      />
      {/* Crossbar */}
      <rect
        x={x + 12}
        y={topY + 24}
        width={width - 24}
        height="3.2"
        rx="1"
        fill="#0F172A"
        stroke="#334155"
        strokeWidth="0.6"
      />
      {/* Padded obsidian leather deck */}
      <rect
        x={x}
        y={topY}
        width={width}
        height="10.5"
        rx="3.2"
        fill={`url(#proBench_${uid})`}
        stroke="#64748B"
        strokeOpacity="0.55"
        strokeWidth="0.85"
      />
      {/* Subtle studio top edge sheen */}
      <line
        x1={x + 4}
        y1={topY + 1.4}
        x2={x + width - 4}
        y2={topY + 1.4}
        stroke="#38BDF8"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Sleek Obsidian Studio Floor Mat
 */
function ProMatProp({ mat, accentHex }) {
  if (!mat) return null;
  return (
    <g>
      <rect
        x={mat.x}
        y={mat.y}
        width={mat.width}
        height="4.8"
        rx="2.4"
        fill="#0F172A"
        stroke={accentHex}
        strokeOpacity="0.42"
        strokeWidth="0.85"
      />
      <line
        x1={mat.x + 8}
        y1={mat.y + 1.1}
        x2={mat.x + mat.width - 8}
        y2={mat.y + 1.1}
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Sculpted Stylized Anatomical 2D Athlete Renderer (MuscleWiki Dark Pro / Home Workout Pro).
 * Driven by 2-Bone Analytical IK & 4-Phase Human Rep Tempo Physics.
 */
export const ProAthleteRigSVG = memo(function ProAthleteRigSVG({
  exerciseId,
  exerciseName,
  variant = 'strength', // 'handstand' | 'strength'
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
  videoSrc = null, // Plug-and-play hook for future custom .mp4 loops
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

  // Auto-pause offscreen animations cleanly via IntersectionObserver (60fps mobile scrolling)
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

  // Optional plug-and-play video loop synchronization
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

  // 60fps requestAnimationFrame loop (paused automatically when offscreen, paused, or using videoSrc)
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

  // Render SVG sculpted figure for Side or Front view
  const renderAthleteSVG = () => {
    if (!pose) return null;
    const isFront = pose.view === 'front';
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
          <radialGradient id={`proBg_${uid}`} cx="50%" cy="46%" r="62%">
            <stop offset="0%" stopColor="#141F32" />
            <stop offset="56%" stopColor="#090F1A" />
            <stop offset="100%" stopColor="#04070D" />
          </radialGradient>

          {/* Subtle Floor Deck Reflection */}
          <linearGradient id={`proFloor_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E293B" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#04070D" stopOpacity="0" />
          </linearGradient>

          {/* Foreground Sculpted Studio Skin (100% luminance — crisp OLED contrast) */}
          <linearGradient id={`proSkinF_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="48%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#7C8EA6" />
          </linearGradient>

          {/* Background Limbs (~72% luminance for clear 3D anatomical separation) */}
          <linearGradient id={`proSkinB_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="55%" stopColor="#475569" />
            <stop offset="100%" stopColor="#293548" />
          </linearGradient>

          {/* Matte Obsidian Compression Athletic Tank & Shorts */}
          <linearGradient id={`proTank_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1F2C42" />
            <stop offset="60%" stopColor="#111827" />
            <stop offset="100%" stopColor="#090E17" />
          </linearGradient>
          <linearGradient id={`proShorts_${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#192336" />
            <stop offset="100%" stopColor="#0A0F1A" />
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
          <radialGradient id={`proDbGlow_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          {/* Dynamic Crimson-Orange Muscle Activation Overlay */}
          <radialGradient id={`proMuscle_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF2E54" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#F43F5E" stopOpacity="0.58" />
            <stop offset="80%" stopColor="#F97316" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
          </radialGradient>

          {/* Directional Motion Arrowhead */}
          <marker
            id={`proArrow_${uid}`}
            viewBox="0 0 10 10"
            refX="6"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill={accentSecondary} opacity="0.9" />
          </marker>
        </defs>

        {/* 1. STUDIO BACKDROP & PERSPECTIVE FLOOR */}
        <rect x="0" y="0" width="320" height="200" fill={`url(#proBg_${uid})`} />

        {/* Subtle studio horizon grid accents */}
        <line x1="20" y1={floorY} x2="300" y2={floorY} stroke="#334155" strokeOpacity="0.55" strokeWidth="1" />
        <rect x="0" y={floorY} width="320" height={200 - floorY} fill={`url(#proFloor_${uid})`} />

        {/* Stage Bench & Mat */}
        <ProBenchProp bench={rigSpec.stage?.bench} uid={uid} />
        <ProMatProp mat={rigSpec.stage?.mat} accentHex={accentPrimary} />

        {/* 2. DYNAMIC GROUND CONTACT SHADOW */}
        {pose.shadow && (
          <ellipse
            cx={fmt(pose.shadow.cx)}
            cy={floorY + 1.2}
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
              <g key={idx} opacity="0.55">
                <line
                  x1={fmt(g.x1)}
                  y1={fmt(g.y1)}
                  x2={fmt(g.x2)}
                  y2={fmt(g.y2)}
                  stroke={accentSecondary}
                  strokeWidth="1.15"
                  strokeDasharray="4 4"
                />
                {g.label && (
                  <text
                    x={fmt(g.x2 + 6)}
                    y={fmt(g.y1 + 9)}
                    fill={accentSecondary}
                    fontSize="7"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontWeight="700"
                    opacity="0.8"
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
                strokeWidth="1.5"
                strokeLinecap="round"
                markerStart={`url(#proArrow_${uid})`}
                markerEnd={`url(#proArrow_${uid})`}
                className="athlete-motion-arrow"
                opacity="0.72"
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
                strokeWidth="1.4"
                strokeLinecap="round"
                markerEnd={`url(#proArrow_${uid})`}
                className="athlete-motion-arrow"
                opacity="0.7"
              />
            );
          }
          return null;
        })}

        {/* 4. BACK EQUIPMENT PROPS */}
        {backProps.map((prop, idx) =>
          prop.type === 'dumbbell' ? (
            <ProDumbbellProp key={`bp-${idx}`} {...prop} uid={uid} />
          ) : null
        )}

        {/* 5. SCULPTED ANATOMICAL ATHLETE FIGURE */}
        {isFront ? (
          (() => {
            const torso = buildFrontTorsoGeometry(
              pose.leftShoulder,
              pose.rightShoulder,
              pose.leftHip,
              pose.rightHip,
              pose.breath
            );
            const headGeom = buildHeadContours(pose.head, pose.neckBase, 1, true);
            const neckPath = buildSculptedSegmentPath(pose.neckBase, pose.head, 4.8, 4.0, {
              bulgeA: 0.3,
              bulgeB: 0.3,
            });
            const lThigh = buildSculptedSegmentPath(pose.leftLeg.root, pose.leftLeg.mid, 7.6, 5.2, {
              bulgePos: 0.38,
              bulgeA: 1.8,
              bulgeB: 1.6,
            });
            const lCalf = buildSculptedSegmentPath(pose.leftLeg.mid, pose.leftLeg.end, 5.0, 3.0, {
              bulgePos: 0.34,
              bulgeA: 1.5,
              bulgeB: 1.3,
            });
            const rThigh = buildSculptedSegmentPath(pose.rightLeg.root, pose.rightLeg.mid, 7.6, 5.2, {
              bulgePos: 0.38,
              bulgeA: 1.6,
              bulgeB: 1.8,
            });
            const rCalf = buildSculptedSegmentPath(pose.rightLeg.mid, pose.rightLeg.end, 5.0, 3.0, {
              bulgePos: 0.34,
              bulgeA: 1.3,
              bulgeB: 1.5,
            });

            const lUpper = buildSculptedSegmentPath(pose.leftArm.root, pose.leftArm.mid, 5.4, 4.1, {
              bulgePos: 0.4,
              bulgeA: 1.3,
              bulgeB: 1.1,
            });
            const lFore = buildSculptedSegmentPath(pose.leftArm.mid, pose.leftArm.end, 3.9, 2.5, {
              bulgePos: 0.3,
              bulgeA: 1.0,
              bulgeB: 0.8,
            });
            const rUpper = buildSculptedSegmentPath(pose.rightArm.root, pose.rightArm.mid, 5.6, 4.2, {
              bulgePos: 0.4,
              bulgeA: 1.4,
              bulgeB: 1.2,
            });
            const rFore = buildSculptedSegmentPath(pose.rightArm.mid, pose.rightArm.end, 4.0, 2.6, {
              bulgePos: 0.3,
              bulgeA: 1.1,
              bulgeB: 0.9,
            });

            const lHand = buildHandGeometry(pose.leftArm.end, 0, 'open', -1);
            const rHand = buildHandGeometry(pose.rightArm.end, 0, 'fist', 1);

            return (
              <g>
                {/* Grounded Athletic Legs */}
                <g fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.75">
                  <path d={lThigh} />
                  <path d={lCalf} />
                  <path d={rThigh} />
                  <path d={rCalf} />
                </g>

                {/* Front Athletic Sneakers */}
                <g>
                  <g transform={`translate(${fmt(pose.leftLeg.end[0])}, ${fmt(pose.leftLeg.end[1])})`}>
                    <path d="M -7.5 1.5 C -7.5 -2.2, -3 -3.2, 1.5 -2.2 C 4.5 -1.4, 5.6 1.2, 5.2 3.8 L -7.2 3.8 Z" fill="#1E293B" stroke="#475569" strokeWidth="0.7" />
                    <rect x="-7.4" y="3.2" width="12.8" height="2" rx="1" fill="#E2E8F0" />
                  </g>
                  <g transform={`translate(${fmt(pose.rightLeg.end[0])}, ${fmt(pose.rightLeg.end[1])})`}>
                    <path d="M -5.2 3.8 C -5.6 1.2, -4.5 -1.4, -1.5 -2.2 C 3 -3.2, 7.5 -2.2, 7.5 1.5 L 7.2 3.8 Z" fill="#1E293B" stroke="#475569" strokeWidth="0.7" />
                    <rect x="-5.4" y="3.2" width="12.8" height="2" rx="1" fill="#E2E8F0" />
                  </g>
                </g>

                {/* Neck, Torso, Compression Tank & Shorts */}
                <path d={neckPath} fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.65" />
                <path d={torso.torsoPath} fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.75" />
                <path d={torso.tankPath} fill={`url(#proTank_${uid})`} stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="0.7" />
                <path d={torso.shortsPath} fill={`url(#proShorts_${uid})`} stroke="#475569" strokeOpacity="0.45" strokeWidth="0.7" />

                {/* Sculpted Deltoid Shoulder Caps */}
                <circle cx={fmt(pose.leftShoulder[0])} cy={fmt(pose.leftShoulder[1])} r="6.3" fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.65" />
                <circle cx={fmt(pose.rightShoulder[0])} cy={fmt(pose.rightShoulder[1])} r="6.6" fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.65" />

                {/* Arms & Hands */}
                <g fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.7">
                  <path d={lUpper} />
                  <path d={lFore} />
                  <g transform={lHand.transform}>
                    <path d={lHand.path} />
                  </g>
                  <path d={rUpper} />
                  <path d={rFore} />
                  <g transform={rHand.transform}>
                    <path d={rHand.path} />
                  </g>
                </g>

                {/* Subtle Studio Rim Highlights */}
                <g fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round">
                  <path d={buildLimbRimStroke(pose.rightArm.root, pose.rightArm.mid, 5.4, 4.1, -1, 1.3, 0.4)} />
                  <path d={buildLimbRimStroke(pose.rightLeg.root, pose.rightLeg.mid, 7.4, 5.0, 1, 1.6, 0.38)} />
                </g>

                {/* Minimalist Modern Athletic Head & Hair */}
                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.75" />
                  <path d={headGeom.hairPath} fill="#0B111C" stroke="#334155" strokeWidth="0.55" />
                  <path d={headGeom.rimPath} fill="none" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="0.85" strokeLinecap="round" />
                </g>
              </g>
            );
          })()
        ) : (
          /* ================= SIDE / 3-4 PROFILE ANATOMICAL ATHLETE ================= */
          (() => {
            const torso = buildSideTorsoGeometry(pose.shoulder, pose.hip, pose.chestDir ?? 1, pose.breath);
            const headGeom = buildHeadContours(pose.head, pose.neckBase, pose.headFacing ?? 1, false);
            const neckPath = buildSculptedSegmentPath(pose.neckBase, pose.head, 4.6 * limScale, 3.9 * limScale, {
              bulgeA: 0.2,
              bulgeB: 0.3,
            });

            // Far-side / Background Limbs (~72% luminance)
            const bThigh = buildSculptedSegmentPath(pose.backLeg.root, pose.backLeg.mid, 7.6 * limScale, 4.8 * limScale, {
              bulgePos: 0.38,
              bulgeA: 2.0,
              bulgeB: 1.2,
            });
            const bCalf = buildSculptedSegmentPath(pose.backLeg.mid, pose.backLeg.end, 4.7 * limScale, 2.7 * limScale, {
              bulgePos: 0.32,
              bulgeA: 0.9,
              bulgeB: 1.9,
            });
            const bUpper = buildSculptedSegmentPath(pose.backArm.root, pose.backArm.mid, 5.1 * limScale, 3.8 * limScale, {
              bulgePos: 0.4,
              bulgeA: 1.3,
              bulgeB: 1.0,
            });
            const bFore = buildSculptedSegmentPath(pose.backArm.mid, pose.backArm.end, 3.7 * limScale, 2.4 * limScale, {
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
              pose.headFacing ?? 1
            );

            // Near-side / Foreground Limbs (100% studio luminance)
            const fThigh = buildSculptedSegmentPath(pose.frontLeg.root, pose.frontLeg.mid, 8.2 * limScale, 5.1 * limScale, {
              bulgePos: 0.38,
              bulgeA: 2.3,
              bulgeB: 1.4,
            });
            const fCalf = buildSculptedSegmentPath(pose.frontLeg.mid, pose.frontLeg.end, 5.0 * limScale, 2.9 * limScale, {
              bulgePos: 0.32,
              bulgeA: 1.0,
              bulgeB: 2.2,
            });
            const fUpper = buildSculptedSegmentPath(pose.frontArm.root, pose.frontArm.mid, 5.5 * limScale, 4.1 * limScale, {
              bulgePos: 0.4,
              bulgeA: 1.6,
              bulgeB: 1.3,
            });
            const fFore = buildSculptedSegmentPath(pose.frontArm.mid, pose.frontArm.end, 4.0 * limScale, 2.6 * limScale, {
              bulgePos: 0.32,
              bulgeA: 1.2,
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
              pose.headFacing ?? 1
            );

            return (
              <g>
                {/* LAYER A: Far-Side / Back Limbs (~72% shaded depth) */}
                <g opacity="0.86">
                  <g fill={`url(#proSkinB_${uid})`} stroke="#090E17" strokeWidth="0.7">
                    <path d={bThigh} />
                    <path d={bCalf} />
                    <path d={bUpper} />
                    <path d={bFore} />
                    <g transform={bHand.transform}>
                      <path d={bHand.path} />
                    </g>
                  </g>
                  <g transform={bSneaker.transform}>
                    <path d={bSneaker.upperPath} fill="#111827" stroke="#334155" strokeWidth="0.65" />
                    <path d={bSneaker.solePath} fill="#64748B" />
                  </g>
                </g>

                {/* LAYER B: Sculpted Torso, Matte Compression Tank, Athletic Shorts & Head */}
                <path d={neckPath} fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.65" />
                <path d={torso.torsoPath} fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.75" />
                <path d={torso.tankPath} fill={`url(#proTank_${uid})`} stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="0.7" />
                <path d={torso.shortsPath} fill={`url(#proShorts_${uid})`} stroke="#475569" strokeOpacity="0.45" strokeWidth="0.7" />
                <path d={torso.rimPath} fill="none" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="0.95" strokeLinecap="round" />

                <g transform={headGeom.transform}>
                  <path d={headGeom.skullPath} fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.75" />
                  <path d={headGeom.hairPath} fill="#0B111C" stroke="#334155" strokeWidth="0.55" />
                  <path d={headGeom.rimPath} fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />
                </g>

                {/* LAYER C: Near-Side / Foreground Limbs (100% crisp studio contrast) */}
                <g fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.75">
                  <path d={fThigh} />
                  <path d={fCalf} />
                </g>

                {/* Shorts cuff wrap cleanly over top of front thigh */}
                <path d={torso.shortsPath} fill={`url(#proShorts_${uid})`} stroke="#475569" strokeOpacity="0.35" strokeWidth="0.6" />

                {/* Foreground Athletic Sneaker with studio midsole stripe */}
                <g transform={fSneaker.transform}>
                  <path d={fSneaker.upperPath} fill="#182234" stroke="#64748B" strokeWidth="0.7" />
                  <path d={fSneaker.solePath} fill="#E2E8F0" />
                  <line x1="-2.5" y1="2.2" x2="7.5" y2="2.2" stroke={accentSecondary} strokeOpacity="0.75" strokeWidth="0.85" strokeLinecap="round" />
                </g>

                {/* Sculpted Deltoid Cap + Foreground Arm & Hand */}
                <g fill={`url(#proSkinF_${uid})`} stroke="#0F172A" strokeWidth="0.72">
                  <circle cx={fmt(pose.shoulder[0])} cy={fmt(pose.shoulder[1])} r={fmt(6.1 * limScale)} />
                  <path d={fUpper} />
                  <path d={fFore} />
                  <g transform={fHand.transform}>
                    <path d={fHand.path} />
                  </g>
                </g>

                {/* Studio Rim-Light Highlights along foreground anatomical edges */}
                <g fill="none" stroke="#FFFFFF" strokeOpacity="0.46" strokeWidth="0.9" strokeLinecap="round">
                  <path d={buildLimbRimStroke(pose.frontLeg.root, pose.frontLeg.mid, 8.0 * limScale, 5.0 * limScale, 1, 2.1, 0.38)} />
                  <path d={buildLimbRimStroke(pose.frontArm.root, pose.frontArm.mid, 5.3 * limScale, 4.0 * limScale, 1, 1.4, 0.4)} />
                </g>
              </g>
            );
          })()
        )}

        {/* 6. DYNAMIC CRIMSON-ORANGE MUSCLE ACTIVATION OVERLAY (Synced to Live Exertion) */}
        <g pointerEvents="none">
          {(pose.muscles || []).map((m, idx) => {
            const intensity = clamp(act * (m.weight ?? 1), 0, 1);
            const opacity = clamp(0.16 + intensity * 0.78, 0.14, 0.95);
            const scale = 0.88 + intensity * 0.24;
            return (
              <g
                key={`${m.id}-${idx}`}
                transform={`translate(${fmt(m.x)}, ${fmt(m.y)}) rotate(${fmt(m.rot || 0)}) scale(${fmt(scale)})`}
                opacity={fmt(opacity)}
              >
                <ellipse
                  cx="0"
                  cy="0"
                  rx={fmt(m.rx)}
                  ry={fmt(m.ry)}
                  fill={`url(#proMuscle_${uid})`}
                />
                {/* Crisp inner anatomical fiber activation core */}
                <ellipse
                  cx="0"
                  cy="0"
                  rx={fmt(m.rx * 0.46)}
                  ry={fmt(m.ry * 0.44)}
                  fill="#FF4D6D"
                  opacity={fmt(0.28 + intensity * 0.48)}
                />
              </g>
            );
          })}
        </g>

        {/* 7. FOREGROUND EQUIPMENT PROPS (Gold/Obsidian Dumbbells pinned to IK wrists) */}
        {frontProps.map((prop, idx) =>
          prop.type === 'dumbbell' ? (
            <ProDumbbellProp key={`fp-${idx}`} {...prop} uid={uid} />
          ) : null
        )}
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

        {/* Top-left live phase indicator */}
        <div
          className={`absolute top-2 left-2.5 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider backdrop-blur-md transition-colors ${phasePillClasses}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${phaseDotClasses}`} />
          <span>{phasePillText}</span>
        </div>

        {/* Top-right Play/Pause & 1x / 0.5x Slow-Mo */}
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

        {/* Top-Left Live Phase Pill */}
        <div
          className={`absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider transition-colors ${phasePillClasses}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${phaseDotClasses}`} />
          <span>{phasePillText}</span>
        </div>

        {/* Top-Right Play/Pause & 1x / 0.5x Slow-Mo Controls */}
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

        {/* Bottom Muscle Tag & Dynamic My Gear Pill */}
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

      {/* Concise Form Cues below stage */}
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
