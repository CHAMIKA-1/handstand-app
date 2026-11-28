import { useId } from 'react';

export function BrandLogo({
  size = 36,
  showWordmark = false,
  subtitle = '',
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const glowId = `brandGlow-${uid}`;
  const ringId = `brandRing-${uid}`;
  const bodyId = `brandAthlete-${uid}`;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_0_12px_rgba(6,182,212,0.28)]"
        role="img"
        aria-label="6 Month Handstand Logo"
      >
        <defs>
          <radialGradient id={glowId} cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#22C55E" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#0A0F14" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={ringId} x1="80" y1="80" x2="432" y2="432" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#22C55E" />
          </linearGradient>
          <linearGradient id={bodyId} x1="256" y1="118" x2="256" y2="376" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="45%" stopColor="#22C55E" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>

        <rect width="512" height="512" rx="118" fill="#0A0F14" />
        <rect width="512" height="512" rx="118" fill={`url(#${glowId})`} />

        <circle cx="256" cy="256" r="184" stroke={`url(#${ringId})`} strokeWidth="12" strokeOpacity="0.92" />
        <circle cx="256" cy="256" r="168" stroke="#06B6D4" strokeWidth="2.5" strokeOpacity="0.28" strokeDasharray="14 10" />
        <line x1="256" y1="112" x2="256" y2="366" stroke="#06B6D4" strokeWidth="2" strokeOpacity="0.3" strokeDasharray="6 6" />
        <circle cx="256" cy="102" r="7" fill="#22C55E" />

        <rect x="172" y="370" width="168" height="12" rx="6" fill={`url(#${ringId})`} />

        <path d="M242 230 L246 126 C246 121 253 121 253 126 L253 226 Z" fill={`url(#${bodyId})`} />
        <path d="M270 230 L266 126 C266 121 259 121 259 126 L259 226 Z" fill={`url(#${bodyId})`} />
        <path
          d="M238 224 L274 224 L288 288 C289 294 284 298 278 298 L234 298 C228 298 223 294 224 288 Z"
          fill={`url(#${bodyId})`}
        />

        <path d="M232 292 L222 356" stroke="#F1F5F9" strokeWidth="15" strokeLinecap="round" />
        <path d="M280 292 L290 356" stroke="#F1F5F9" strokeWidth="15" strokeLinecap="round" />
        <rect x="208" y="355" width="24" height="9" rx="4.5" fill="#22C55E" />
        <rect x="280" y="355" width="24" height="9" rx="4.5" fill="#22C55E" />

        <circle cx="256" cy="321" r="19" fill="#F1F5F9" stroke="#06B6D4" strokeWidth="3" />
      </svg>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <span className="block text-sm font-extrabold tracking-tight text-slate-50 truncate">
            6 Month <span className="text-[#22C55E]">Handstand</span>
          </span>
          {subtitle && (
            <span className="block text-[10px] font-mono uppercase tracking-wider text-cyan-400/90 truncate">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
