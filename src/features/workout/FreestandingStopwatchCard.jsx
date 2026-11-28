import { Play, Square, Trophy, Timer, Save, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { formatHoldTenths } from './freestandingEngine';

export function FreestandingStopwatchCard({
  mode,
  prepLeft,
  elapsedMs,
  capturedMs,
  isNewPb,
  isLivePbPace,
  previousPbSec,
  saving,
  soundOn,
  onToggleSound,
  onStartPrep,
  onCancelPrep,
  onStopHold,
  onDiscard,
  onSaveHold,
}) {
  const isPrepFlash = mode === 'prep';
  const cardTone = isPrepFlash
    ? 'bg-cyan-950/40 border-cyan-300 ring-2 ring-cyan-400/50 shadow-[0_0_26px_rgba(34,211,238,0.45)]'
    : mode === 'holding'
      ? 'bg-zinc-900 border-neon/70 shadow-[0_0_24px_rgba(57,255,20,0.2)]'
      : 'bg-zinc-900 border-zinc-800';

  return (
    <div className={`relative overflow-hidden rounded-2xl p-4 border shadow-lg transition-all ${cardTone}`}>
      {isPrepFlash && (
        <div
          key={`prep-flash-${prepLeft}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-cyan-300 bg-cyan-400/10 timer-flash-rest"
        />
      )}

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
          <Timer size={15} />
          <span>Freestanding Stopwatch</span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className={`min-h-[32px] px-2.5 py-1 rounded-full border text-[11px] font-mono flex items-center gap-1 ${
            soundOn
              ? 'bg-emerald-950/50 border-neon/40 text-neon'
              : 'bg-zinc-950 border-zinc-800 text-zinc-400'
          }`}
        >
          {soundOn ? <Volume2 size={12} /> : <VolumeX size={12} />}
          <span>{soundOn ? 'Sound On' : 'Muted'}</span>
        </button>
      </div>

      {/* Center Readout */}
      <div className="relative z-10 py-6 text-center space-y-2">
        {mode === 'prep' && (
          <>
            <span className="inline-block px-3 py-0.5 rounded-full bg-cyan-950 border border-cyan-400/50 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Kick Up Prep Countdown
            </span>
            <div className="text-6xl font-mono font-extrabold text-cyan-200 tabular-nums">
              {prepLeft}
            </div>
            <p className="text-xs text-cyan-300/80">Set hands &amp; kick up on the Go chime</p>
          </>
        )}

        {mode === 'holding' && (
          <>
            <span
              className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full border text-[11px] font-bold uppercase tracking-wider ${
                isLivePbPace
                  ? 'bg-emerald-950 border-neon text-neon animate-pulse'
                  : 'bg-emerald-950/70 border-emerald-700/60 text-neon'
              }`}
            >
              {isLivePbPace ? 'New PB Pace!' : 'Holding Freestanding'}
            </span>
            <div className="text-6xl font-mono font-extrabold text-zinc-100 tabular-nums">
              {formatHoldTenths(elapsedMs)}
            </div>
            <p className="text-xs text-zinc-400">
              Previous PB: <span className="font-mono text-zinc-200">{previousPbSec.toFixed(1)}s</span>
            </p>
          </>
        )}

        {mode === 'review' && (
          <>
            {isNewPb ? (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neon/20 border border-neon text-xs font-bold text-neon shadow-[0_0_18px_rgba(57,255,20,0.35)]">
                <Trophy size={14} />
                <span>New Personal Best (PB)!</span>
              </div>
            ) : (
              <span className="inline-block px-3 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-300">
                Hold Attempt Complete
              </span>
            )}
            <div className={`text-5xl font-mono font-extrabold tabular-nums ${isNewPb ? 'text-neon' : 'text-zinc-100'}`}>
              {formatHoldTenths(capturedMs)}
            </div>
          </>
        )}

        {mode === 'idle' && (
          <>
            <div className="text-5xl font-mono font-extrabold text-zinc-200 tabular-nums">00.0s</div>
            <p className="text-xs text-zinc-400 max-w-xs mx-auto">
              Tap Start Hold for a 5-second visual &amp; audio kick-up countdown, then balance hands-free.
            </p>
          </>
        )}
      </div>

      {/* Action Controls */}
      <div className="relative z-10">
        {mode === 'idle' && (
          <button
            type="button"
            onClick={onStartPrep}
            className="w-full min-h-[56px] rounded-xl bg-neon text-zinc-950 font-extrabold text-base flex items-center justify-center gap-2 hover:bg-neon/90 active:scale-[0.98] transition-all shadow-[0_0_18px_rgba(57,255,20,0.3)]"
          >
            <Play size={18} fill="currentColor" />
            <span>Start Hold</span>
          </button>
        )}

        {mode === 'prep' && (
          <button
            type="button"
            onClick={onCancelPrep}
            className="w-full min-h-[52px] rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-sm flex items-center justify-center gap-2 hover:bg-zinc-700 active:scale-[0.98]"
          >
            <X size={16} />
            <span>Cancel Countdown</span>
          </button>
        )}

        {mode === 'holding' && (
          <button
            type="button"
            onClick={onStopHold}
            className="w-full min-h-[84px] rounded-2xl bg-rose-500 text-zinc-950 font-extrabold text-lg tracking-wide flex items-center justify-center gap-2.5 hover:bg-rose-400 active:scale-[0.98] transition-all shadow-[0_0_24px_rgba(244,63,94,0.45)]"
          >
            <Square size={20} fill="currentColor" />
            <span>Stop Hold</span>
          </button>
        )}

        {mode === 'review' && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onDiscard}
              disabled={saving}
              className="min-h-[50px] rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-zinc-700 active:scale-[0.98]"
            >
              <Trash2 size={16} />
              <span>Discard</span>
            </button>

            <button
              type="button"
              onClick={onSaveHold}
              disabled={saving}
              className="min-h-[50px] rounded-xl bg-neon text-zinc-950 font-bold text-sm flex items-center justify-center gap-1.5 hover:bg-neon/90 active:scale-[0.98] shadow-[0_0_15px_rgba(57,255,20,0.3)]"
            >
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Hold'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
