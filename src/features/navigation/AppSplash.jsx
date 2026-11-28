import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function AppSplash({ message = 'Loading training progression...' }) {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center text-center py-12 px-4 gap-4">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-[#06B6D4]/25 to-[#22C55E]/25 blur-xl animate-pulse" />
        <BrandLogo size={68} className="relative" />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-bold tracking-tight text-slate-100">
          6 Month <span className="text-[#22C55E]">Handstand</span>
        </p>
        <div className="flex items-center justify-center gap-2 text-xs font-mono text-zinc-400">
          <Loader2 size={14} className="text-cyan-400 animate-spin" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
