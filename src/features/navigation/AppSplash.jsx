import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function AppSplash({ message = 'Loading training progression...' }) {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center text-center py-12 px-4 gap-4">
      <BrandLogo size={64} rounded="rounded-2xl" />
      <div className="space-y-1.5">
        <p className="text-sm font-extrabold tracking-tight uppercase text-[var(--app-text,#111827)]">
          HANDSTAND <span className="text-[#0D5BFF]">PRO</span>
        </p>
        <div className="flex items-center justify-center gap-2 text-xs font-medium text-[var(--app-text-secondary,#6B7280)]">
          <Loader2 size={14} className="text-[#0D5BFF] animate-spin" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
