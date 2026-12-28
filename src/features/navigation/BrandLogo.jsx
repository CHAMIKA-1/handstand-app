import { memo, useState } from 'react';

const LOGO_SOURCES = ['/custom-logo.png?v=2', '/custom-logo.png'];

export const BrandLogo = memo(function BrandLogo({
  size = 36,
  showWordmark = false,
  subtitle = '',
  className = '',
  rounded = 'rounded-xl',
}) {
  const [srcIndex, setSrcIndex] = useState(0);
  const currentSrc = LOGO_SOURCES[srcIndex] || LOGO_SOURCES[0];

  const handleError = () => {
    if (srcIndex < LOGO_SOURCES.length - 1) {
      setSrcIndex((i) => i + 1);
    }
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Pure-black emblem frame with refined Gold/Cyan hairline glow */}
      <div
        style={{ width: size, height: size }}
        className={`relative shrink-0 overflow-hidden bg-black ${rounded} border border-amber-400/30 shadow-[0_0_15px_rgba(251,191,36,0.18)] flex items-center justify-center`}
      >
        <img
          src={currentSrc}
          alt="Handstand Pro — 6-Month Handstand & Strength Logo"
          width={size}
          height={size}
          decoding="async"
          onError={handleError}
          className="w-full h-full object-cover"
        />
      </div>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <span className="block text-sm font-black tracking-tight text-slate-50 truncate">
            Handstand{' '}
            <span className="bg-gradient-to-r from-[#FBBF24] via-[#F59E0B] to-[#06B6D4] bg-clip-text text-transparent">
              Pro
            </span>
          </span>
          {subtitle && (
            <span className="block text-[10px] font-mono uppercase tracking-wider text-amber-300/85 truncate">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
});
