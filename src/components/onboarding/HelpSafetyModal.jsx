import {
  Activity,
  BookOpen,
  Compass,
  Dumbbell,
  MapPin,
  Play,
  Share,
  ShieldAlert,
  Smartphone,
  User,
  X,
} from 'lucide-react';

const TAB_GUIDE = [
  {
    name: 'Workout',
    desc: 'Your sequential Day 1–182 Handstand program & Freestanding Hold stopwatch.',
    icon: Dumbbell,
    tone: 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300',
  },
  {
    name: 'Roadmap',
    desc: '6-phase milestone map showing completed days, benchmarks, and check-ins.',
    icon: MapPin,
    tone: 'bg-cyan-500/12 border-cyan-400/35 text-cyan-300',
  },
  {
    name: 'Health',
    desc: 'BMI/BMR telemetry, 26-week consistency heatmap, PB hold curve & wrist logs.',
    icon: Activity,
    tone: 'bg-sky-500/12 border-sky-400/35 text-sky-300',
  },
  {
    name: 'Strength',
    desc: '4-Day Strength Cycle, customizable Daily Routine timeline, and Bulk Weight tracker.',
    icon: Compass,
    tone: 'bg-amber-500/12 border-amber-400/35 text-amber-300',
  },
  {
    name: 'Profile',
    desc: 'Avatar & photo upload, achievements, accent themes, sound/haptics, JSON export & reset.',
    icon: User,
    tone: 'bg-violet-500/12 border-violet-400/35 text-violet-300',
  },
];

export function HelpSafetyModal({ open, onClose, onReplayTour }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/82 backdrop-blur-md flex items-end sm:items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Help & Safety Center"
    >
      <div className="w-full max-w-md max-h-[86vh] overflow-y-auto pro-card rounded-3xl p-5 border border-cyan-500/35 space-y-4 celebration-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <BookOpen size={18} strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-base font-black text-zinc-50 leading-tight">
                Help &amp; Safety Center
              </h2>
              <p className="text-[11px] text-zinc-400">
                App cheat sheet, wrist safety &amp; install guide
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center"
          >
            <X size={15} />
          </button>
        </div>

        {/* Replay Quick Tour CTA */}
        {onReplayTour && (
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onReplayTour();
            }}
            className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-[var(--accent-solid,#22C55E)] to-[var(--accent-secondary,#06B6D4)] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_var(--accent-glow,rgba(57,255,20,0.25))] hover:brightness-105 transition-all"
          >
            <Play size={14} fill="currentColor" />
            <span>Replay 3-Step Quick Tour</span>
          </button>
        )}

        {/* Tab-by-Tab Cheat Sheet */}
        <div className="space-y-2">
          <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            Tab-by-Tab Cheat Sheet
          </h3>
          <div className="space-y-1.5">
            {TAB_GUIDE.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="rounded-xl bg-[#070C14]/85 border border-white/[0.08] p-2.5 flex items-start gap-2.5"
                >
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${item.tone}`}
                  >
                    <Icon size={15} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-100">{item.name}</p>
                    <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wrist & Shoulder Warm-Up Safety Guidelines */}
        <div className="rounded-2xl bg-amber-950/25 border border-amber-500/35 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert size={15} strokeWidth={2} />
            <span>Wrist &amp; Shoulder Safety</span>
          </div>
          <ul className="space-y-1.5 text-[11px] text-zinc-300 leading-relaxed">
            <li>• Always spend 3–5 minutes warming up wrist circles, leans, and scapular pushes before inverting.</li>
            <li>• Stop immediately if you feel sharp joint pinching—mild forearm muscle fatigue is normal, sharp wrist pain is not.</li>
            <li>• Respect Day 4 Rest Days so wrist &amp; shoulder tendons adapt stronger each week.</li>
          </ul>
        </div>

        {/* Mobile PWA Install Instructions */}
        <div className="rounded-2xl bg-[#070C14]/90 border border-white/10 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
            <Smartphone size={15} strokeWidth={2} />
            <span>Install as Phone App (PWA)</span>
          </div>
          <p className="text-[11px] text-zinc-300 leading-relaxed">
            <strong className="text-zinc-100">Android / Chrome:</strong> Tap the Install banner or open browser menu → <em>Add to Home screen</em>.
          </p>
          <p className="text-[11px] text-zinc-300 leading-relaxed flex items-start gap-1.5">
            <Share size={13} className="text-cyan-400 shrink-0 mt-0.5" />
            <span>
              <strong className="text-zinc-100">iPhone Safari:</strong> Tap the <em>Share</em> icon in Safari’s bottom bar, then select <em>Add to Home Screen</em>.
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-100 font-bold text-xs transition-colors"
        >
          Close Guide
        </button>
      </div>
    </div>
  );
}
