import { ShieldAlert } from 'lucide-react';
import { SAFETY_DISCLAIMER_POINTS, DISCLAIMER_VERSION } from './authConstants';

export function SafetyDisclaimerSection({ accepted, onAcceptChange }) {
  return (
    <div className="space-y-3.5">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-1.5">
          <ShieldAlert size={16} className="text-neon" />
          Safety Disclaimer & Protocol (v{DISCLAIMER_VERSION})
        </h3>
        <p className="text-xs text-zinc-400">
          Handstand practice is demanding. Please read the core safety principles below:
        </p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 space-y-2.5 text-xs text-zinc-300">
        <ul className="space-y-2">
          {SAFETY_DISCLAIMER_POINTS.map((point, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-neon font-mono text-[11px] shrink-0 mt-0.5">•</span>
              <span className="leading-relaxed text-zinc-300">{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <label className="flex items-start gap-2.5 cursor-pointer pt-1 bg-zinc-900/60 border border-zinc-800 rounded-xl p-3">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => onAcceptChange(e.target.checked)}
          className="mt-0.5 rounded border-zinc-700 bg-zinc-900 text-neon focus:ring-neon"
        />
        <span className="text-xs text-zinc-200 font-medium leading-tight">
          I have read, understood, and accept the Handstand Safety Disclaimer and agree to practice safely.
        </span>
      </label>
    </div>
  );
}
