import { useEffect, useState, useRef } from 'react';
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

const DEFAULT_ANIM = {
  cycleMs: 2600,
  targetMuscles: ['core'],
  frames: [
    { head: [130, 38], shoulder: [130, 54], elbow: [112, 74], hand: [106, 94], hip: [130, 88], knee: [122, 108], foot: [118, 126] },
    { head: [130, 36], shoulder: [130, 52], elbow: [110, 72], hand: [104, 92], hip: [130, 86], knee: [122, 107], foot: [118, 126] },
  ],
};

export function ProAthleteAnimation({
  exerciseId,
  exerciseName,
  isPlaying = true,
  isRest = false,
}) {
  const animConfig = exerciseAnimations[exerciseId] || DEFAULT_ANIM;
  const frames = animConfig.frames?.length >= 2 ? animConfig.frames : DEFAULT_ANIM.frames;
  const baseCycleMs = animConfig.cycleMs || 2600;
  const effectiveCycleMs = isRest ? baseCycleMs * 2.2 : baseCycleMs;

  const [progress, setProgress] = useState(0);
  const lastTickRef = useRef(null);

  useEffect(() => {
    setProgress(0);
    lastTickRef.current = null;
  }, [exerciseId]);

  useEffect(() => {
    if (!isPlaying || typeof window === 'undefined') {
      lastTickRef.current = null;
      return;
    }

    let rafId;
    const step = (timestamp) => {
      if (lastTickRef.current !== null) {
        const delta = timestamp - lastTickRef.current;
        setProgress((prev) => (prev + delta / effectiveCycleMs) % 1);
      }
      lastTickRef.current = timestamp;
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, effectiveCycleMs]);

  // Smooth ease-in-out ping-pong across keyframe poses
  const pingPong = 0.5 - 0.5 * Math.cos(progress * Math.PI * 2);
  const segCount = frames.length - 1;
  const scaled = pingPong * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const pose = interpolatePose(frames[idx], frames[idx + 1], localT, 126);

  const playState = isPlaying ? 'running' : 'paused';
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

  const badgeText = !isPlaying ? 'PAUSED' : isRest ? 'SLOW-MO PREVIEW' : 'PRO FORM GUIDE';
  const dotColor = !isPlaying ? 'bg-amber-400' : isRest ? 'bg-cyan-400 animate-pulse' : 'bg-neon animate-pulse';

  return (
    <div
      className="relative w-full h-full flex items-center justify-center bg-zinc-950 select-none overflow-hidden"
      style={{ animationPlayState: playState }}
    >
      <svg
        viewBox="0 0 260 150"
        className="w-full h-full max-h-[220px]"
        role="img"
        aria-label={`${exerciseName || exerciseId} pro athlete form animation`}
      >
        <ProAthleteStage
          wall={animConfig.wall}
          alignment={alignment}
          motionArc={animConfig.motionArc}
          isRest={isRest}
          playState={playState}
        />

        {/* Far-side / Back Limbs (darker shaded depth layer) */}
        <g fill="#3f3f46" stroke="#27272a" strokeWidth="0.6" opacity="0.88">
          <path d={backThigh} />
          <path d={backCalf} />
          <path d={backFoot} />
          <path d={backUpperArm} />
          <path d={backForearm} />
          <path d={backHand} />
        </g>

        {/* Neck, Tapered Athletic Torso & Rounded Head */}
        <g stroke="#27272a" strokeWidth="0.7">
          <path d={neckPath} fill="#71717a" />
          <path d={torsoPath} fill="url(#torsoFrontGrad)" />
          <circle cx={pose.head[0]} cy={pose.head[1]} r="8.2" fill="url(#torsoFrontGrad)" stroke="#a1a1aa" strokeWidth="1" />
        </g>

        {/* Near-side / Front Limbs (foreground studio highlight) */}
        <g fill="url(#limbFrontGrad)" stroke="#e4e4e7" strokeOpacity="0.35" strokeWidth="0.65">
          <path d={frontThigh} />
          <path d={frontCalf} />
          <path d={frontFoot} />
          <path d={frontUpperArm} />
          <path d={frontForearm} />
          <path d={frontHand} />
        </g>

        {/* Active Target Muscle Pulsing Radial Glows */}
        <g pointerEvents="none">
          {muscles.map((m) => (
            <circle
              key={m.key}
              cx={m.x}
              cy={m.y}
              r={m.r}
              fill={m.color === '#22d3ee' ? 'url(#cyanMuscleGrad)' : 'url(#neonMuscleGrad)'}
              className="athlete-muscle-glow"
              style={{ animationPlayState: playState }}
            />
          ))}
        </g>
      </svg>

      {/* Top-left live state pill */}
      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-900/90 border border-zinc-800 text-[10px] font-mono text-zinc-200 backdrop-blur-sm">
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span>{badgeText}</span>
      </div>
    </div>
  );
}
