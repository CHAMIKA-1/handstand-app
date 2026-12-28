import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function AppSplash({ message = 'Loading training progression...' }) {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center text-center py-12 px-4 gap-4">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-[#FBBF24]/20 to-[#06B6D4]/20 blur-xl animate-pulse" />
        <BrandLogo size={68} rounded="rounded-2xl" className="relative" />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-black tracking-tight text-slate-100">
          Handstand{' '}
          <span className="bg-gradient-to-r from-[#FBBF24] to-[#06B6D4] bg-clip-text text-transparent">
            Pro
          </span>
        </p>
        <div className="flex items-center justify-center gap-2 text-xs font-mono text-zinc-400">
          <Loader2 size={14} className="text-cyan-400 animate-spin" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
