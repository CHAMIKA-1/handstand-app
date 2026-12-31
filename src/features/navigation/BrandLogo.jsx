import { memo } from 'react';

const WINGED_LOGO_SRC = '/images/app-logo.png';

export const BrandLogo = memo(function BrandLogo({
  size = 36,
  showWordmark = false,
  subtitle = '',
  className = '',
  rounded = 'rounded-xl',
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        style={{ width: size, height: size }}
        className={`relative shrink-0 overflow-hidden bg-[#0B1220] ${rounded} border border-[#E8EDF5] dark:border-slate-700/60 flex items-center justify-center`}
      >
        <img
          src={WINGED_LOGO_SRC}
          alt="Handstand Pro"
          width={size}
          height={size}
          decoding="async"
          className="w-full h-full object-cover"
        />
      </div>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <span className="block text-[15px] font-extrabold tracking-tight uppercase text-[var(--app-text,#111827)] truncate">
            HANDSTAND <span className="text-[#0D5BFF]">PRO</span>
          </span>
          {subtitle && (
            <span className="block text-[11px] font-medium text-[var(--app-text-secondary,#6B7280)] truncate">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
});
