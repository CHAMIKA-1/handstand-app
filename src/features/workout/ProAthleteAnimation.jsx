import { memo, useEffect, useId, useRef, useState } from 'react';
import { Play, Pause, Gauge } from 'lucide-react';
import exerciseAnimations from '../../data/exerciseAnimations.json';
import {
  interpolatePose,
  buildTaperedLimbPath,
  buildTorsoPath,
  buildExtremityPath,
  getMuscleTargets,
  getAlignmentGuide,
} from './silhouetteGeometry';
import { ProAthleteStage } from './ProAthleteStage';
import { ProAthleteRigSVG } from '../../components/animations/ProAthleteRigSVG';
import { hasProRigAnimation } from '../../components/animations/proRigPoses';

const DEFAULT_ANIM = {
  cycleMs: 2600,
  targetMuscles: ['core'],
  frames: [
    { head: [130, 38], shoulder: [130, 54], elbow: [112, 74], hand: [106, 94], hip: [130, 88], knee: [122, 108], foot: [118, 126] },
    { head: [130, 36], shoulder: [130, 52], elbow: [110, 72], hand: [104, 92], hip: [130, 86], knee: [122, 107], foot: [118, 126] },
  ],
};

const LegacyProAthleteAnimation = memo(function LegacyProAthleteAnimation({
  exerciseId,
  exerciseName,
  isPlaying = true,
  isRest = false,
  defaultSpeed = 1,
  showControls = true,
}) {
  const uid = useId().replace(/:/g, '');
  const animConfig = exerciseAnimations[exerciseId] || DEFAULT_ANIM;
  const frames = animConfig.frames?.length >= 2 ? animConfig.frames : DEFAULT_ANIM.frames;
  const baseCycleMs = animConfig.cycleMs || 2600;

  const [localPlaying, setLocalPlaying] = useState(isPlaying);
  const [speed, setSpeed] = useState(defaultSpeed === 0.5 ? 0.5 : 1); // 1 | 0.5
  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  const containerRef = useRef(null);
  const lastTickRef = useRef(null);

  useEffect(() => {
    setLocalPlaying(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    setSpeed(defaultSpeed === 0.5 ? 0.5 : 1);
  }, [defaultSpeed, exerciseId]);

  useEffect(() => {
    setProgress(0);
    lastTickRef.current = null;
  }, [exerciseId]);

  // Auto-pause offscreen animations to keep scrolling smooth on mobile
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
  const effectiveCycleMs = (isRest ? baseCycleMs * 2.1 : baseCycleMs) / speed;

  useEffect(() => {
    if (!effectivePlaying || typeof window === 'undefined') {
      lastTickRef.current = null;
      return undefined;
    }

    let rafId;
    const step = (timestamp) => {
      if (lastTickRef.current !== null) {
        const delta = Math.min(timestamp - lastTickRef.current, 120);
        setProgress((prev) => (prev + delta / effectiveCycleMs) % 1);
      }
      lastTickRef.current = timestamp;
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [effectivePlaying, effectiveCycleMs]);

  // Smooth ease-in-out ping-pong across keyframe poses
  const pingPong = 0.5 - 0.5 * Math.cos(progress * Math.PI * 2);
  const segCount = frames.length - 1;
  const scaled = pingPong * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const pose = interpolatePose(frames[idx], frames[idx + 1], localT, 126);

  const playState = localPlaying ? 'running' : 'paused';
  const muscles = getMuscleTargets(pose, animConfig.targetMuscles);
  const alignment = getAlignmentGuide(pose, animConfig.alignmentGuide, 126);

  // Articulated anatomical paths
  const backThigh = buildTaperedLimbPath(pose.hip, pose.backKnee, 6.2, 4.0, 0.7);
  const backCalf = buildTaperedLimbPath(pose.backKnee, pose.backFoot, 4.0, 2.4, 0.8);
  const backFoot = buildExtremityPath(pose.backKnee, pose.backFoot, 7.5, 2.5, 126);
  const backUpperArm = buildTaperedLimbPath(pose.shoulder, pose.backElbow, 4.6, 3.3, 0.4);
  const backForearm = buildTaperedLimbPath(pose.backElbow, pose.backHand, 3.3, 2.2, 0.3);
  const backHand = buildExtremityPath(pose.backElbow, pose.backHand, 6.5, 2.1, 126);

  const torsoPath = buildTorsoPath(pose.shoulder, pose.hip);
  const neckPath = buildTaperedLimbPath(pose.shoulder, pose.head, 4.4, 3.8, 0);

  const frontThigh = buildTaperedLimbPath(pose.hip, pose.knee, 6.6, 4.3, 0.9);
  const frontCalf = buildTaperedLimbPath(pose.knee, pose.foot, 4.4, 2.6, 1.0);
  const frontFoot = buildExtremityPath(pose.knee, pose.foot, 8.2, 2.7, 126);

  const frontUpperArm = buildTaperedLimbPath(pose.shoulder, pose.elbow, 5.0, 3.6, 0.5);
  const frontForearm = buildTaperedLimbPath(pose.elbow, pose.hand, 3.6, 2.4, 0.4);
  const frontHand = buildExtremityPath(pose.elbow, pose.hand, 7.2, 2.3, 126);

  const badgeText = !localPlaying
    ? 'PAUSED'
    : isRest
      ? 'SLOW-MO PREVIEW'
      : speed === 0.5
        ? '0.5x SLOW-MO'
        : 'LIVE FORM GUIDE';
  const dotColor = !localPlaying
    ? 'bg-zinc-500'
    : isRest || speed === 0.5
      ? 'bg-cyan-400 animate-pulse'
      : 'bg-neon animate-pulse';

  const torsoGradId = `hsTorso_${uid}`;
  const limbGradId = `hsLimb_${uid}`;
  const neonGradId = `hsNeon_${uid}`;
  const cyanGradId = `hsCyan_${uid}`;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center bg-[#060A10] select-none overflow-hidden"
      style={{ animationPlayState: playState }}
    >
      {/* Generous top headroom (-10) prevents clipping on inverted handstand feet */}
      <svg
        viewBox="0 -10 260 160"
        className="w-full h-full max-h-[220px]"
        role="img"
        aria-label={`${exerciseName || exerciseId} pro athlete form animation`}
      >
        <defs>
          <linearGradient id={torsoGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="55%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={limbGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          {/* Vivid crimson-red primary muscle pulse & cyan stabilizer glow */}
          <radialGradient id={neonGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.82" />
            <stop offset="58%" stopColor="#FB7185" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={cyanGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.78" />
            <stop offset="60%" stopColor="#22d3ee" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ProAthleteStage
          uid={uid}
          wall={animConfig.wall}
          alignment={alignment}
          motionArc={animConfig.motionArc}
          isRest={isRest}
          playState={playState}
        />

        {/* Far-side / Back Limbs (deep shaded anatomical depth separation) */}
        <g fill="#1e293b" stroke="#0f172a" strokeWidth="0.8" opacity="0.72">
          <path d={backThigh} />
          <path d={backCalf} />
          <path d={backFoot} />
          <path d={backUpperArm} />
          <path d={backForearm} />
          <path d={backHand} />
        </g>

        {/* Neck, Tapered Athletic Torso & Rounded Head */}
        <g stroke="#1e293b" strokeWidth="0.75">
          <path d={neckPath} fill="#64748b" />
          <path d={torsoPath} fill={`url(#${torsoGradId})`} />
          <circle
            cx={pose.head[0]}
            cy={pose.head[1]}
            r="8.4"
            fill={`url(#${torsoGradId})`}
            stroke="#e2e8f0"
            strokeWidth="1.05"
          />
        </g>

        {/* Near-side / Front Limbs (bright foreground studio contrast) */}
        <g fill={`url(#${limbGradId})`} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.7">
          <path d={frontThigh} />
          <path d={frontCalf} />
          <path d={frontFoot} />
          <path d={frontUpperArm} />
          <path d={frontForearm} />
          <path d={frontHand} />
        </g>

        {/* Subtle Joint Pivot Markers */}
        <g fill="#0f172a" stroke="#94a3b8" strokeWidth="0.7" opacity="0.75">
          <circle cx={pose.shoulder[0]} cy={pose.shoulder[1]} r="2.1" />
          <circle cx={pose.elbow[0]} cy={pose.elbow[1]} r="1.8" />
          <circle cx={pose.hip[0]} cy={pose.hip[1]} r="2.1" />
          <circle cx={pose.knee[0]} cy={pose.knee[1]} r="1.8" />
        </g>

        {/* Active Target Muscle Pulsing Radial Glows */}
        <g pointerEvents="none">
          {muscles.map((m) => (
            <circle
              key={m.key}
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill={m.color === '#22d3ee' ? `url(#${cyanGradId})` : `url(#${neonGradId})`}
              className="athlete-muscle-glow"
              style={{ animationPlayState: playState }}
            />
          ))}
        </g>
      </svg>

      {/* Top-left live state pill */}
      <div className="absolute top-2 left-2.5 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-950/88 border border-white/15 text-[10px] font-mono font-bold text-zinc-200 backdrop-blur-md">
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span>{badgeText}</span>
      </div>

      {/* Top-right Play/Pause & 1x / 0.5x Slow-Mo controls */}
      {showControls && (
        <div className="absolute top-2 right-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.5 : 1))}
            aria-label={speed === 1 ? 'Switch to 0.5x slow motion' : 'Switch to 1x normal speed'}
            className={`min-h-[26px] px-2 py-0.5 rounded-lg border text-[10px] font-mono font-bold flex items-center gap-1 transition-transform duration-150 ease-out active:scale-95 ${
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
            className={`min-h-[26px] min-w-[26px] px-1.5 py-0.5 rounded-lg border flex items-center justify-center transition-transform duration-150 ease-out active:scale-95 ${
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
});

/**
 * Unified Handstand Form Animation entry point.
 * Automatically renders the Pro 2-Bone IK Anatomical Rig (`ProAthleteRigSVG`) for
 * migrated exercises (or custom `videoSrc`), while preserving the legacy renderer
 * untouched for all remaining exercises until Steps 2–4.
 */
export const ProAthleteAnimation = memo(function ProAthleteAnimation({
  exerciseId,
  exerciseName,
  isPlaying = true,
  isRest = false,
  defaultSpeed = 1,
  showControls = true,
  minimal = false,
  showBreathCue = false,
  showAlignment = false,
  videoSrc = null,
}) {
  if (hasProRigAnimation(exerciseId) || videoSrc) {
    return (
      <ProAthleteRigSVG
        exerciseId={exerciseId}
        exerciseName={exerciseName}
        variant="handstand"
        isPlaying={isPlaying}
        isRest={isRest}
        defaultSpeed={defaultSpeed}
        showControls={showControls}
        minimal={minimal}
        showBreathCue={showBreathCue}
        showAlignment={showAlignment}
        videoSrc={videoSrc}
      />
    );
  }

  return (
    <LegacyProAthleteAnimation
      exerciseId={exerciseId}
      exerciseName={exerciseName}
      isPlaying={isPlaying}
      isRest={isRest}
      defaultSpeed={defaultSpeed}
      showControls={showControls}
    />
  );
});
