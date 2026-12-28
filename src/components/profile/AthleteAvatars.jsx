import { useState } from 'react';

export const ATHLETE_AVATAR_PRESETS = [
  {
    id: 'handstander',
    label: 'Handstander',
    from: '#06B6D4',
    to: '#39FF14',
    bg: '#08161E',
  },
  {
    id: 'bar-athlete',
    label: 'Bar Athlete',
    from: '#38BDF8',
    to: '#3B82F6',
    bg: '#081224',
  },
  {
    id: 'dumbbell',
    label: 'Iron Lifter',
    from: '#F97316',
    to: '#F59E0B',
    bg: '#1A1108',
  },
  {
    id: 'runner',
    label: 'Sprinter',
    from: '#10B981',
    to: '#14B8A6',
    bg: '#071714',
  },
  {
    id: 'lightning',
    label: 'Voltage',
    from: '#FACC15',
    to: '#F97316',
    bg: '#191407',
  },
  {
    id: 'crown',
    label: 'Champion',
    from: '#A855F7',
    to: '#EC4899',
    bg: '#170B1E',
  },
  {
    id: 'flame',
    label: 'Streak Fire',
    from: '#FB7185',
    to: '#F97316',
    bg: '#1C0B10',
  },
  {
    id: 'mountain',
    label: 'Peak Climber',
    from: '#22D3EE',
    to: '#8B5CF6',
    bg: '#0D1022',
  },
];

function PresetSvgGraphic({ presetId, gradId }) {
  switch (presetId) {
    case 'bar-athlete':
      return (
        <g stroke={`url(#${gradId})`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1="12" y1="18" x2="52" y2="18" />
          <line x1="21" y1="18" x2="25" y2="30" />
          <line x1="43" y1="18" x2="39" y2="30" />
          <circle cx="32" cy="26" r="4.2" fill={`url(#${gradId})`} stroke="none" />
          <path d="M25 30 L39 30 L36 44 L28 44 Z" fill={`url(#${gradId})`} stroke="none" />
          <line x1="29" y1="44" x2="27" y2="54" />
          <line x1="35" y1="44" x2="37" y2="54" />
        </g>
      );
    case 'dumbbell':
      return (
        <g stroke={`url(#${gradId})`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1="18" y1="32" x2="46" y2="32" strokeWidth="4" />
          <rect x="13" y="21" width="6" height="22" rx="2.5" fill={`url(#${gradId})`} stroke="none" />
          <rect x="45" y="21" width="6" height="22" rx="2.5" fill={`url(#${gradId})`} stroke="none" />
          <rect x="8" y="25" width="4" height="14" rx="2" fill={`url(#${gradId})`} stroke="none" opacity="0.75" />
          <rect x="52" y="25" width="4" height="14" rx="2" fill={`url(#${gradId})`} stroke="none" opacity="0.75" />
        </g>
      );
    case 'runner':
      return (
        <g stroke={`url(#${gradId})`} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="39" cy="17" r="4.5" fill={`url(#${gradId})`} stroke="none" />
          <path d="M24 27 L34 25 L43 30" />
          <path d="M34 25 L29 37 L41 42 L45 52" />
          <path d="M29 37 L20 46 L15 44" />
        </g>
      );
    case 'lightning':
      return (
        <path
          d="M35 11 L19 34 H31 L27 53 L45 29 H33 Z"
          fill={`url(#${gradId})`}
          stroke="#ffffff"
          strokeOpacity="0.25"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      );
    case 'crown':
      return (
        <g>
          <path
            d="M14 44 L17 22 L27 31 L32 17 L37 31 L47 22 L50 44 Z"
            fill={`url(#${gradId})`}
            stroke="#ffffff"
            strokeOpacity="0.25"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="14" y="46" width="36" height="4.5" rx="2.2" fill={`url(#${gradId})`} />
        </g>
      );
    case 'flame':
      return (
        <path
          d="M33 12 C33 12 45 22 45 34 C45 43 39 51 32 51 C24 51 19 44 19 36 C19 29 24 23 26 21 C26 26 29 28 29 28 C29 22 33 12 33 12 Z"
          fill={`url(#${gradId})`}
          stroke="#ffffff"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      );
    case 'mountain':
      return (
        <g>
          <path
            d="M10 48 L27 18 L37 35 L43 26 L54 48 Z"
            fill={`url(#${gradId})`}
            stroke="#ffffff"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M23 25 L27 18 L31 25 L27 23 Z" fill="#f8fafc" opacity="0.85" />
        </g>
      );
    case 'handstander':
    default:
      return (
        <g stroke={`url(#${gradId})`} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1="16" y1="51" x2="48" y2="51" strokeWidth="2.8" />
          <line x1="29" y1="13" x2="30" y2="27" />
          <line x1="35" y1="13" x2="34" y2="27" />
          <path d="M27 27 L37 27 L39 38 L25 38 Z" fill={`url(#${gradId})`} stroke="none" />
          <line x1="27" y1="38" x2="25" y2="49" />
          <line x1="37" y1="38" x2="39" y2="49" />
          <circle cx="32" cy="43" r="3.6" fill="#f8fafc" stroke="none" />
        </g>
      );
  }
}

export function AthletePresetAvatar({ presetId = 'handstander', size = 44, className = '' }) {
  const preset =
    ATHLETE_AVATAR_PRESETS.find((p) => p.id === presetId) || ATHLETE_AVATAR_PRESETS[0];
  const gradId = `av_${preset.id}_${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 block ${className}`}
      role="img"
      aria-label={`${preset.label} athlete avatar`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={preset.from} />
          <stop offset="100%" stopColor={preset.to} />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill={preset.bg} stroke={`url(#${gradId})`} strokeWidth="2.5" />
      <PresetSvgGraphic presetId={preset.id} gradId={gradId} />
    </svg>
  );
}

/**
 * Universal circular UserAvatar displaying uploaded photo OR selected neon athlete preset.
 */
export function UserAvatar({
  avatarUrl = null,
  avatarPreset = 'handstander',
  displayName = 'Athlete',
  size = 44,
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showPhoto = Boolean(avatarUrl && !imgFailed);

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-full shrink-0 overflow-hidden p-[2px] bg-gradient-to-tr from-[var(--accent-primary,#39FF14)] to-[var(--accent-secondary,#06B6D4)] shadow-[0_0_16px_var(--accent-glow,rgba(57,255,20,0.28))] ${className}`}
    >
      <div className="w-full h-full rounded-full overflow-hidden bg-[#080C14] flex items-center justify-center">
        {showPhoto ? (
          <img
            src={avatarUrl}
            alt={displayName}
            width={size}
            height={size}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <AthletePresetAvatar presetId={avatarPreset} size={size - 4} />
        )}
      </div>
    </div>
  );
}
