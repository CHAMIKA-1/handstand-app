import { ArrowLeft, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';

export function ActiveWorkoutHeader({
  dayNumber,
  blockIndex,
  totalBlocks,
  stepNumber,
  totalSteps,
  overallPct,
  soundOn,
  onToggleSound,
  voiceOn = true,
  onToggleVoice,
  onExit,
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="min-h-[44px] px-2 -ml-2 flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 active:scale-95 transition-all"
        >
          <ArrowLeft size={16} />
          <span>Exit</span>
        </button>

        <div className="flex items-center gap-1.5">
          {onToggleVoice && (
            <button
              type="button"
              onClick={onToggleVoice}
              aria-label={voiceOn ? 'Mute voice coach' : 'Enable voice coach'}
              className={`min-h-[34px] px-2.5 py-1 rounded-full border text-[11px] font-mono flex items-center gap-1 transition-colors ${
                voiceOn
                  ? 'bg-cyan-950/60 border-cyan-400/45 text-cyan-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {voiceOn ? <Mic size={12} /> : <MicOff size={12} />}
              <span>{voiceOn ? 'Voice' : 'Muted'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundOn ? 'Mute sound cues' : 'Enable sound cues'}
            className={`min-h-[34px] px-2.5 py-1 rounded-full border text-[11px] font-mono flex items-center gap-1 transition-colors ${
              soundOn
                ? 'bg-emerald-950/50 border-neon/40 text-neon'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span>{soundOn ? 'Sound' : 'Off'}</span>
          </button>
        </div>

        <div className="text-right tabular-nums">
          <p className="text-[11px] font-mono text-cyan-400 font-semibold">
            {`Day ${dayNumber} • ${blockIndex + 1}/${totalBlocks}`}
          </p>
          <p className="text-[10px] font-mono text-zinc-500">
            {`Step ${stepNumber}/${totalSteps} (${overallPct}%)`}
          </p>
        </div>
      </div>

      <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
        <div className="h-full bg-neon transition-all duration-300" style={{ width: `${overallPct}%` }} />
      </div>
    </>
  );
}
