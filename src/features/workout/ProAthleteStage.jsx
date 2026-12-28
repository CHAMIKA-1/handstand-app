import { memo } from 'react';

export const ProAthleteStage = memo(function ProAthleteStage({
  uid = 'stage',
  wall,
  alignment,
  motionArc,
  isRest,
  playState,
}) {
  const animStyle = { animationPlayState: playState };
  const matId = `matSurface_${uid}`;
  const floorId = `floorGlow_${uid}`;
  const wallLeftId = `wallLeftGrad_${uid}`;
  const wallRightId = `wallRightGrad_${uid}`;
  const arrowId = `motionArrowHead_${uid}`;

  return (
    <g>
      <defs>
        <linearGradient id={matId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
        <radialGradient id={floorId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isRest ? '#22d3ee' : '#39FF14'} stopOpacity="0.22" />
          <stop offset="100%" stopColor="#060A10" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={wallLeftId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#090d16" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id={wallRightId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
        <marker id={arrowId} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
          <path d="M 1 2 L 8 5 L 1 8 z" fill="#39FF14" />
        </marker>
      </defs>

      {/* Perspective dark training mat */}
      <polygon
        points="20,126 240,126 254,144 6,144"
        fill={`url(#${matId})`}
        opacity="0.92"
      />
      <ellipse cx="130" cy="126" rx="96" ry="9" fill={`url(#${floorId})`} />
      <line
        x1="20"
        y1="126"
        x2="240"
        y2="126"
        stroke="#475569"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Crisp vertical wall plane with architectural grid markings */}
      {wall === 'left' && (
        <g>
          <rect x="0" y="-10" width="32" height="136" fill={`url(#${wallLeftId})`} />
          {[16, 42, 68, 96].map((yPos) => (
            <line key={yPos} x1="4" y1={yPos} x2="31" y2={yPos} stroke="#334155" strokeWidth="0.75" />
          ))}
          <line x1="16" y1="-6" x2="16" y2="124" stroke="#334155" strokeWidth="0.75" />
          <line x1="32" y1="-8" x2="32" y2="126" stroke="#22d3ee" strokeOpacity="0.7" strokeWidth="2.2" />
        </g>
      )}
      {wall === 'right' && (
        <g>
          <rect x="228" y="-10" width="32" height="136" fill={`url(#${wallRightId})`} />
          {[16, 42, 68, 96].map((yPos) => (
            <line key={yPos} x1="229" y1={yPos} x2="256" y2={yPos} stroke="#334155" strokeWidth="0.75" />
          ))}
          <line x1="244" y1="-6" x2="244" y2="124" stroke="#334155" strokeWidth="0.75" />
          <line x1="228" y1="-8" x2="228" y2="126" stroke="#22d3ee" strokeOpacity="0.7" strokeWidth="2.2" />
        </g>
      )}

      {/* Rest interval calm breathing-cadence ring */}
      {isRest && (
        <g>
          <circle
            cx="130"
            cy="70"
            r="52"
            fill="none"
            stroke="#22d3ee"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeDasharray="6 4"
            className="athlete-cadence-ring"
            style={animStyle}
          />
          <circle
            cx="130"
            cy="70"
            r="44"
            fill="none"
            stroke="#39FF14"
            strokeOpacity="0.18"
            strokeWidth="1"
            className="athlete-cadence-ring"
            style={{ ...animStyle, animationDelay: '0.6s' }}
          />
        </g>
      )}

      {/* Subtle dashed form-alignment guide */}
      {alignment?.kind === 'line' && (
        <g opacity="0.7">
          <line
            x1={alignment.x1}
            y1={alignment.y1}
            x2={alignment.x2}
            y2={alignment.y2}
            stroke="#22d3ee"
            strokeWidth="1.25"
            strokeDasharray="4 3"
          />
          <circle cx={alignment.x1} cy={alignment.y1} r="2" fill="#22d3ee" />
          <circle cx={alignment.x2} cy={alignment.y2} r="2" fill="#22d3ee" />
        </g>
      )}
      {alignment?.kind === 'floorContact' && (
        <line
          x1={alignment.x1}
          y1={alignment.y1}
          x2={alignment.x2}
          y2={alignment.y2}
          stroke="#39FF14"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeOpacity="0.75"
          strokeDasharray="6 3"
        />
      )}

      {/* Curved directional motion arrow */}
      {motionArc?.d && (
        <path
          d={motionArc.d}
          fill="none"
          stroke="#39FF14"
          strokeWidth="1.6"
          strokeLinecap="round"
          markerEnd={`url(#${arrowId})`}
          className="athlete-motion-arrow"
          style={animStyle}
        />
      )}
    </g>
  );
});
