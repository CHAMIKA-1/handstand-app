import { useState, useEffect, useRef } from 'react';
import { ProAthleteAnimation } from './ProAthleteAnimation';

function resolveMediaUrl(src) {
  if (!src) return '';
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) {
    return src;
  }
  return `/${src}`;
}

export function ExerciseMedia({ exercise, isPlaying = true, isRest = false, nextLabel = '' }) {
  const [mediaFailed, setMediaFailed] = useState(false);
  const videoRef = useRef(null);

  const exerciseId = exercise?.id || 'unknown';
  const exerciseName = exercise?.name || 'Exercise';
  const media = exercise?.media || { type: 'animation', src: '' };

  useEffect(() => {
    setMediaFailed(false);
  }, [exerciseId, media.src]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPlaying) {
      vid.play?.().catch(() => {});
    } else {
      vid.pause?.();
    }
  }, [isPlaying, exerciseId]);

  const showVideo = media.type === 'video' && Boolean(media.src) && !mediaFailed;
  const showGif = media.type === 'gif' && Boolean(media.src) && !mediaFailed;

  return (
    <div className="relative w-full aspect-[16/10] max-h-[225px] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 shadow-lg">
      {showVideo ? (
        <video
          ref={videoRef}
          key={exerciseId}
          src={resolveMediaUrl(media.src)}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setMediaFailed(true)}
          className="w-full h-full object-cover"
          aria-label={`${exerciseName} demonstration video`}
        />
      ) : showGif ? (
        <img
          key={exerciseId}
          src={resolveMediaUrl(media.src)}
          alt={`${exerciseName} demonstration`}
          onError={() => setMediaFailed(true)}
          className="w-full h-full object-contain bg-zinc-950"
        />
      ) : (
        <ProAthleteAnimation
          key={exerciseId}
          exerciseId={exerciseId}
          exerciseName={exerciseName}
          isPlaying={isPlaying}
          isRest={isRest}
        />
      )}

      {/* Subtle exercise label overlay at bottom */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/95 via-zinc-950/70 to-transparent px-3.5 py-2.5 flex items-end justify-between gap-2 pointer-events-none">
        <div className="min-w-0">
          <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
            {isRest ? 'Up Next Preview' : 'Live Form Guide'}
          </p>
          <p className="text-sm font-bold text-zinc-100 truncate">
            {isRest && nextLabel ? nextLabel : exerciseName}
          </p>
        </div>
      </div>
    </div>
  );
}
