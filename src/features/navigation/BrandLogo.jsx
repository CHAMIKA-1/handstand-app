import { useState } from 'react';

export function BrandLogo({
  size = 36,
  showWordmark = false,
  subtitle = '',
  className = '',
  rounded = 'rounded-xl',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const imgSrc = imgFailed ? '/pwa-icon.svg' : '/custom-logo.png';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Vibrant neon multi-gradient border frame around custom logo */}
      <div
        style={{ width: size, height: size }}
        className={`relative shrink-0 p-[1.5px] ${rounded} bg-gradient-to-tr from-[#06B6D4] via-[#F59E0B] to-[#EC4899] shadow-[0_0_16px_rgba(6,182,212,0.32),0_0_12px_rgba(245,158,11,0.2)]`}
      >
        <div
          className={`w-full h-full overflow-hidden bg-[#080C14] ${rounded} flex items-center justify-center`}
        >
          <img
            src={imgSrc}
            alt="6 Month Handstand & Strength Logo"
            width={size}
            height={size}
            onError={() => {
              if (!imgFailed) setImgFailed(true);
            }}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <span className="block text-sm font-extrabold tracking-tight text-slate-50 truncate">
            6 Month{' '}
            <span className="bg-gradient-to-r from-[#06B6D4] via-[#39FF14] to-[#F59E0B] bg-clip-text text-transparent">
              Handstand
            </span>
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
