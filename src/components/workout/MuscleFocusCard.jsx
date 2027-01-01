import { memo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { useTheme } from '../../context/ThemeContext';

const FOCUS_MAP = {
  handstand: {
    subtitle: 'Shoulders • Core • Wrists',
    primary: ['shoulders', 'core', 'wrists'],
    secondary: ['triceps', 'upper_back', 'glutes'],
    tags: ['Shoulders', 'Core', 'Wrists', 'Triceps'],
  },
  push: {
    subtitle: 'Chest • Front/Side Delts • Triceps',
    primary: ['chest', 'shoulders', 'triceps'],
    secondary: ['core', 'wrists'],
    tags: ['Chest', 'Delts', 'Triceps', 'Wrists', 'Abs'],
  },
  pull: {
    subtitle: 'Lats • Mid-Back • Biceps • Grip',
    primary: ['upper_back', 'lats', 'biceps'],
    secondary: ['rear_delts', 'wrists'],
    tags: ['Lats', 'Back', 'Traps', 'Biceps', 'Grip'],
  },
  legs: {
    subtitle: 'Quads • Glutes • Hamstrings • Calves',
    primary: ['quads', 'glutes', 'hamstrings'],
    secondary: ['calves', 'core', 'lower_back'],
    tags: ['Quads', 'Glutes', 'Hamstrings', 'Calves'],
  },
  recovery: {
    subtitle: 'Thoracic • Wrists • Hips & Mobility',
    primary: ['shoulders', 'wrists'],
    secondary: ['upper_back', 'glutes', 'hamstrings'],
    tags: ['Mobility', 'Wrists', 'Shoulders', 'Hips'],
  },
};

function getFill(zone, cfg) {
  if (cfg.primary.includes(zone)) return '#0D5BFF';
  if (cfg.secondary.includes(zone)) return '#93C5FD';
  return 'transparent';
}

/**
 * Clean Flagship Flat-Vector Muscle Focus SVG Card.
 * Highlights today's primary target muscles in Royal Blue (#0D5BFF)
 * and secondary stabilizers in Sky Blue (#93C5FD).
 */
export const MuscleFocusCard = memo(function MuscleFocusCard({
  focusType = 'push',
  collapsible = false,
  defaultExpanded = true,
}) {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const cfg = FOCUS_MAP[focusType] || FOCUS_MAP.push;
  const isOpen = collapsible ? expanded : true;
  const bodySilhouetteFill = isDark ? '#2B3C59' : '#E2E8F0';

  return (
    <div className="rounded-2xl overflow-hidden bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_4px_20px_rgba(13,91,255,0.05)] p-4">
      <div
        role={collapsible ? 'button' : undefined}
        tabIndex={collapsible ? 0 : undefined}
        onClick={collapsible ? () => setExpanded((v) => !v) : undefined}
        onKeyDown={
          collapsible
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpanded((v) => !v);
                }
              }
            : undefined
        }
        className={`flex items-center justify-between gap-2 ${
          collapsible ? 'cursor-pointer select-none' : ''
        }`}
      >
        <div className="min-w-0">
          <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
            {t('v81.muscleFocus')}
          </h3>
          <p className="text-xs text-[var(--app-text-secondary,#6B7280)] truncate mt-0.5">
            {cfg.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#0D5BFF]" />
              <span>{t('v81.primary')}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#93C5FD]" />
              <span>{t('v81.secondary')}</span>
            </span>
          </div>
          {collapsible &&
            (isOpen ? (
              <ChevronUp size={16} className="text-[var(--app-text-muted,#9CA3AF)]" />
            ) : (
              <ChevronDown size={16} className="text-[var(--app-text-muted,#9CA3AF)]" />
            ))}
        </div>
      </div>

      {isOpen && (
        <div className="mt-3.5 pt-3 border-t border-[var(--app-border,#E8EDF5)]">
          {/* Top: Centered Front & Back Silhouettes */}
          <div className="w-full flex items-center justify-center gap-8 rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] py-3 px-4">
            {/* FRONT */}
            <div className="flex flex-col items-center">
              <svg
                viewBox="0 0 110 205"
                className="w-[74px] h-[136px]"
                role="img"
                aria-label="Front target muscle diagram"
              >
                <g fill={bodySilhouetteFill}>
                  <circle cx="55" cy="18" r="11" />
                  <rect x="50" y="28" width="10" height="7" rx="3" />
                  <path d="M35 39 Q55 34 75 39 L71 96 Q55 103 39 96 Z" />
                  <path d="M33 41 L21 73 L17 106 L25 108 L31 75 L39 50 Z" />
                  <path d="M77 41 L89 73 L93 106 L85 108 L79 75 L71 50 Z" />
                  <path d="M39 98 L53 98 L51 154 L49 194 L40 194 L38 152 Z" />
                  <path d="M57 98 L71 98 L72 152 L70 194 L61 194 L59 154 Z" />
                </g>

                {/* Primary / Secondary Highlights */}
                <ellipse cx="33" cy="45" rx="7" ry="8" fill={getFill('shoulders', cfg)} />
                <ellipse cx="77" cy="45" rx="7" ry="8" fill={getFill('shoulders', cfg)} />

                <path d="M40 42 Q47 40 54 44 L54 60 Q46 61 39 56 Z" fill={getFill('chest', cfg)} />
                <path d="M70 42 Q63 40 56 44 L56 60 Q64 61 71 56 Z" fill={getFill('chest', cfg)} />

                <ellipse cx="28" cy="65" rx="5" ry="11" transform="rotate(14 28 65)" fill={getFill('biceps', cfg)} />
                <ellipse cx="82" cy="65" rx="5" ry="11" transform="rotate(-14 82 65)" fill={getFill('biceps', cfg)} />

                <ellipse cx="22" cy="91" rx="4.2" ry="13" transform="rotate(8 22 91)" fill={getFill('wrists', cfg)} />
                <ellipse cx="88" cy="91" rx="4.2" ry="13" transform="rotate(-8 88 91)" fill={getFill('wrists', cfg)} />

                <rect x="44" y="63" width="22" height="31" rx="7" fill={getFill('core', cfg)} />

                <path d="M40 101 L52 101 L50 146 L39 146 Z" fill={getFill('quads', cfg)} />
                <path d="M58 101 L70 101 L71 146 L60 146 Z" fill={getFill('quads', cfg)} />
              </svg>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF] mt-1">
                Front
              </span>
            </div>

            {/* BACK */}
            <div className="flex flex-col items-center">
              <svg
                viewBox="0 0 110 205"
                className="w-[74px] h-[136px]"
                role="img"
                aria-label="Back target muscle diagram"
              >
                <g fill={bodySilhouetteFill}>
                  <circle cx="55" cy="18" r="11" />
                  <rect x="50" y="28" width="10" height="7" rx="3" />
                  <path d="M35 39 Q55 34 75 39 L71 96 Q55 103 39 96 Z" />
                  <path d="M33 41 L21 73 L17 106 L25 108 L31 75 L39 50 Z" />
                  <path d="M77 41 L89 73 L93 106 L85 108 L79 75 L71 50 Z" />
                  <path d="M39 98 L53 98 L51 154 L49 194 L40 194 L38 152 Z" />
                  <path d="M57 98 L71 98 L72 152 L70 194 L61 194 L59 154 Z" />
                </g>

                <ellipse cx="33" cy="45" rx="6.5" ry="7.5" fill={getFill('rear_delts', cfg) !== 'transparent' ? getFill('rear_delts', cfg) : getFill('shoulders', cfg)} />
                <ellipse cx="77" cy="45" rx="6.5" ry="7.5" fill={getFill('rear_delts', cfg) !== 'transparent' ? getFill('rear_delts', cfg) : getFill('shoulders', cfg)} />

                <path d="M40 40 Q55 37 70 40 L67 64 Q55 68 43 64 Z" fill={getFill('upper_back', cfg)} />
                <path d="M41 56 L69 56 L66 80 Q55 83 44 80 Z" fill={getFill('lats', cfg)} />
                <rect x="46" y="79" width="18" height="15" rx="5" fill={getFill('lower_back', cfg)} />

                <ellipse cx="28" cy="65" rx="5" ry="11" transform="rotate(14 28 65)" fill={getFill('triceps', cfg)} />
                <ellipse cx="82" cy="65" rx="5" ry="11" transform="rotate(-14 82 65)" fill={getFill('triceps', cfg)} />

                <ellipse cx="22" cy="91" rx="4.2" ry="13" transform="rotate(8 22 91)" fill={getFill('wrists', cfg)} />
                <ellipse cx="88" cy="91" rx="4.2" ry="13" transform="rotate(-8 88 91)" fill={getFill('wrists', cfg)} />

                <ellipse cx="47" cy="101" rx="8" ry="9" fill={getFill('glutes', cfg)} />
                <ellipse cx="63" cy="101" rx="8" ry="9" fill={getFill('glutes', cfg)} />

                <path d="M40 112 L52 112 L50 148 L39 148 Z" fill={getFill('hamstrings', cfg)} />
                <path d="M58 112 L70 112 L71 148 L60 148 Z" fill={getFill('hamstrings', cfg)} />

                <ellipse cx="44" cy="169" rx="5" ry="13" fill={getFill('calves', cfg)} />
                <ellipse cx="66" cy="169" rx="5" ry="13" fill={getFill('calves', cfg)} />
              </svg>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF] mt-1">
                Back
              </span>
            </div>
          </div>

          {/* Below: Clean Wrapping Horizontal Muscle Pills (Zero Overflow on 360px+) */}
          <div className="flex flex-wrap gap-2 mt-3">
            {cfg.tags.map((tag, idx) => (
              <span
                key={tag}
                className={`px-3 py-1 rounded-full text-xs leading-none ${
                  idx < 2
                    ? 'bg-[#EAF2FF] text-[#0D5BFF] font-bold'
                    : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#475569)] font-semibold'
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

export default MuscleFocusCard;
