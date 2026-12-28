import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Download,
  Grid3x3,
  Pause,
  Play,
  RotateCcw,
  Square,
  SwitchCamera,
  Timer,
  TriangleAlert,
  Video,
  X,
} from 'lucide-react';
import { useWakeLock } from '../../features/workout/useWakeLock';
import {
  getSoundEnabled,
  playCompletionTone,
  playCountdownBeep,
  playGoChime,
  unlockAudio,
} from '../../features/workout/audioCues';
import {
  speakCountdownNumber,
  speakVoiceCue,
  warmUpVoiceCoach,
} from '../../lib/voiceCoach';
import { triggerCelebrateHaptic, triggerSetHaptic } from '../../lib/haptics';
import { useLanguage } from '../../features/i18n/LanguageContext';

const MAX_RECORD_SECONDS = 15;
const PLAYBACK_SPEEDS = [1, 0.5, 0.25];

function pickSupportedMimeType() {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    try {
      if (window.MediaRecorder.isTypeSupported?.(c.mimeType)) {
        return c;
      }
    } catch {
      // Try next candidate
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function PlumbLineOverlay({ showHorizontal = true }) {
  return (
    <svg
      viewBox="0 0 100 160"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 w-full h-full z-10"
      aria-hidden="true"
    >
      {/* Subtle vertical thirds */}
      <line
        x1="33.33"
        y1="0"
        x2="33.33"
        y2="160"
        stroke="rgba(6, 182, 212, 0.35)"
        strokeWidth="0.45"
        strokeDasharray="2 2.5"
      />
      <line
        x1="66.66"
        y1="0"
        x2="66.66"
        y2="160"
        stroke="rgba(6, 182, 212, 0.35)"
        strokeWidth="0.45"
        strokeDasharray="2 2.5"
      />

      {/* Optional horizontal balance guides (ankles / hips / shoulders / floor) */}
      {showHorizontal && (
        <>
          <line
            x1="0"
            y1="38"
            x2="100"
            y2="38"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="0.4"
            strokeDasharray="2 3"
          />
          <line
            x1="0"
            y1="80"
            x2="100"
            y2="80"
            stroke="rgba(255, 255, 255, 0.24)"
            strokeWidth="0.45"
            strokeDasharray="2.5 2.5"
          />
          <line
            x1="0"
            y1="122"
            x2="100"
            y2="122"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="0.4"
            strokeDasharray="2 3"
          />
        </>
      )}

      {/* Glowing Center Vertical Plumb-Line Laser */}
      <line
        x1="50"
        y1="0"
        x2="50"
        y2="160"
        stroke="rgba(57, 255, 20, 0.28)"
        strokeWidth="2.4"
      />
      <line
        x1="50"
        y1="0"
        x2="50"
        y2="160"
        stroke="#39FF14"
        strokeWidth="0.75"
        strokeOpacity="0.92"
      />

      {/* Center Plumb Crosshair Ticks */}
      <line x1="45" y1="20" x2="55" y2="20" stroke="#39FF14" strokeWidth="0.7" strokeOpacity="0.85" />
      <line x1="44" y1="80" x2="56" y2="80" stroke="#39FF14" strokeWidth="0.85" strokeOpacity="0.9" />
      <line x1="45" y1="140" x2="55" y2="140" stroke="#39FF14" strokeWidth="0.7" strokeOpacity="0.85" />
      <circle cx="50" cy="80" r="1.4" fill="#39FF14" fillOpacity="0.9" />
    </svg>
  );
}

export function FormCheckCameraModal({ open, onClose }) {
  const { t } = useLanguage();

  const [stage, setStage] = useState('preview'); // 'preview' | 'countdown' | 'recording' | 'review'
  const [facingMode, setFacingMode] = useState('user'); // 'user' | 'environment'
  const [gridEnabled, setGridEnabled] = useState(true);
  const [horizontalGuides, setHorizontalGuides] = useState(true);
  const [timerDelay, setTimerDelay] = useState(3); // 3 | 5
  const [countdownLeft, setCountdownLeft] = useState(0);
  const [recordElapsed, setRecordElapsed] = useState(0);
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);

  // Review state
  const [clipUrl, setClipUrl] = useState('');
  const [clipExt, setClipExt] = useState('webm');
  const [playbackSpeed, setPlaybackSpeed] = useState(0.5);
  const [isReplayPlaying, setIsReplayPlaying] = useState(true);

  const liveVideoRef = useRef(null);
  const replayVideoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const countdownIntervalRef = useRef(null);
  const recordIntervalRef = useRef(null);
  const countdownEndAtRef = useRef(0);
  const lastSpokenCountdownRef = useRef(-1);

  useWakeLock(open && (stage === 'countdown' || stage === 'recording'));

  const clearTimers = useCallback(() => {
    if (countdownIntervalRef.current) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (recordIntervalRef.current) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      try {
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        // Ignore stop errors
      }
      streamRef.current = null;
    }
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const stopRecorder = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    }
    recorderRef.current = null;
  }, []);

  const startCamera = useCallback(
    async (mode = facingMode) => {
      stopStream();
      setCameraError('');
      setCameraReady(false);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraError(
          'Camera API is unavailable on this browser or requires a secure HTTPS connection.'
        );
        return;
      }

      try {
        let stream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 720 },
              height: { ideal: 1280 },
            },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
          await liveVideoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch (err) {
        const denied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
        setCameraError(
          denied
            ? 'Camera permission was denied. Allow camera access in your browser site settings and tap Retry.'
            : err?.message || 'Unable to access camera on this device.'
        );
      }
    },
    [facingMode, stopStream]
  );

  // Lock scroll & manage camera lifecycle on open/close
  useEffect(() => {
    if (!open) {
      clearTimers();
      stopRecorder();
      stopStream();
      return undefined;
    }

    const prevOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';

    setStage('preview');
    setCountdownLeft(0);
    setRecordElapsed(0);
    startCamera(facingMode);

    return () => {
      clearTimers();
      stopRecorder();
      stopStream();
      if (typeof document !== 'undefined') document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Revoke recorded clip URL on replacement or unmount
  useEffect(() => {
    return () => {
      if (clipUrl) URL.revokeObjectURL(clipUrl);
    };
  }, [clipUrl]);

  // Apply playback speed to replay video whenever changed
  useEffect(() => {
    if (stage === 'review' && replayVideoRef.current) {
      replayVideoRef.current.playbackRate = playbackSpeed;
    }
  }, [stage, playbackSpeed, clipUrl]);

  // Tick-locked spoken self-timer countdown digits (5, 4, 3, 2, 1)
  useEffect(() => {
    if (!open || stage !== 'countdown' || countdownLeft < 1 || countdownLeft > 5) return;
    if (lastSpokenCountdownRef.current !== countdownLeft) {
      lastSpokenCountdownRef.current = countdownLeft;
      if (countdownLeft <= 3 && getSoundEnabled()) {
        playCountdownBeep(countdownLeft);
      }
      speakCountdownNumber(countdownLeft);
      triggerSetHaptic();
    }
  }, [open, stage, countdownLeft]);

  if (!open) return null;

  const handleFlipCamera = () => {
    if (stage !== 'preview') return;
    triggerSetHaptic();
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  const beginMediaRecording = () => {
    const stream = streamRef.current;
    if (!stream) {
      setCameraError('Camera stream is not active. Tap Retry Camera.');
      setStage('preview');
      return;
    }

    if (typeof window.MediaRecorder === 'undefined') {
      setCameraError('Video recording (MediaRecorder) is not supported in this browser.');
      setStage('preview');
      return;
    }

    const { mimeType, ext } = pickSupportedMimeType();
    chunksRef.current = [];

    try {
      const options = mimeType ? { mimeType } : undefined;
      const recorder = new window.MediaRecorder(stream, options);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        clearTimers();
        const blobType = mimeType || recorder.mimeType || 'video/webm';
        const blob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];
        stopStream(); // Turn off camera hardware LED immediately during review

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setClipUrl((old) => {
            if (old) URL.revokeObjectURL(old);
            return url;
          });
          setClipExt(blobType.includes('mp4') ? 'mp4' : ext);
          setPlaybackSpeed(0.5);
          setIsReplayPlaying(true);
          setStage('review');
          if (getSoundEnabled()) playCompletionTone();
          triggerCelebrateHaptic();
        } else {
          setStage('preview');
          startCamera(facingMode);
        }
      };

      recorder.start(250);
      setStage('recording');
      setRecordElapsed(0);
      if (getSoundEnabled()) playGoChime();
      speakVoiceCue('Recording!', { rate: 1.15 });
      triggerSetHaptic();

      const startedAt = Date.now();
      recordIntervalRef.current = window.setInterval(() => {
        const sec = Math.min(MAX_RECORD_SECONDS, Math.floor((Date.now() - startedAt) / 1000));
        setRecordElapsed(sec);
        if (sec >= MAX_RECORD_SECONDS) {
          stopRecorder();
        }
      }, 200);
    } catch (err) {
      setCameraError(err?.message || 'Could not start video recording on this device.');
      setStage('preview');
    }
  };

  const handleStartSelfTimer = () => {
    if (!cameraReady || stage !== 'preview') return;
    unlockAudio();
    warmUpVoiceCoach();
    triggerSetHaptic();
    clearTimers();

    lastSpokenCountdownRef.current = -1;
    countdownEndAtRef.current = Date.now() + timerDelay * 1000;
    setCountdownLeft(timerDelay);
    setStage('countdown');

    countdownIntervalRef.current = window.setInterval(() => {
      const remMs = countdownEndAtRef.current - Date.now();
      if (remMs <= 0) {
        clearTimers();
        setCountdownLeft(0);
        beginMediaRecording();
        return;
      }
      const nextSec = Math.ceil(remMs / 1000);
      setCountdownLeft((prev) => (prev === nextSec ? prev : nextSec));
    }, 50);
  };

  const handleStopRecording = () => {
    triggerSetHaptic();
    clearTimers();
    if (stage === 'countdown') {
      setCountdownLeft(0);
      setStage('preview');
      return;
    }
    stopRecorder();
  };

  const handleRecordAgain = () => {
    triggerSetHaptic();
    if (clipUrl) {
      URL.revokeObjectURL(clipUrl);
      setClipUrl('');
    }
    setRecordElapsed(0);
    setStage('preview');
    startCamera(facingMode);
  };

  const handleDownloadClip = () => {
    if (!clipUrl) return;
    const a = document.createElement('a');
    a.href = clipUrl;
    a.download = `handstand-form-check-${Date.now()}.${clipExt}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleToggleReplayPlay = () => {
    const vid = replayVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsReplayPlaying(true);
    } else {
      vid.pause();
      setIsReplayPlaying(false);
    }
  };

  const handleSafeClose = () => {
    clearTimers();
    stopRecorder();
    stopStream();
    onClose?.();
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v4.formCamTitle')}
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden rounded-2xl bg-[#090F1B] border border-cyan-400/40 shadow-[0_24px_64px_rgba(0,0,0,0.9)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(6,182,212,0.4)]">
              <Video size={18} strokeWidth={2.3} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-zinc-50 leading-tight truncate">
                {t('v4.formCamTitle')}
              </h2>
              <p className="text-[10px] font-mono text-cyan-300 truncate">
                {t('v4.formCamSub')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSafeClose}
            aria-label="Close form check camera"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Middle Viewport */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {/* Top Quick Controls Bar (Grid, Horizontal Guides, Flip, Self-Timer) */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGridEnabled((g) => !g)}
                className={`min-h-[32px] px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all ${
                  gridEnabled
                    ? 'bg-emerald-500/18 border-[#39FF14]/60 text-[#39FF14]'
                    : 'bg-zinc-900 border-white/12 text-zinc-400'
                }`}
              >
                <Grid3x3 size={12} />
                <span>{gridEnabled ? t('v4.gridOn') : t('v4.gridOff')}</span>
              </button>

              {gridEnabled && (
                <button
                  type="button"
                  onClick={() => setHorizontalGuides((h) => !h)}
                  className={`min-h-[32px] px-2 rounded-xl border text-[10px] font-mono font-bold transition-all ${
                    horizontalGuides
                      ? 'bg-cyan-500/15 border-cyan-400/45 text-cyan-200'
                      : 'bg-zinc-900 border-white/10 text-zinc-500'
                  }`}
                >
                  H-Lines
                </button>
              )}
            </div>

            {stage !== 'review' && (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center p-0.5 rounded-xl bg-zinc-900 border border-white/10 text-[10px] font-mono">
                  {[3, 5].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={stage !== 'preview'}
                      onClick={() => setTimerDelay(sec)}
                      className={`px-2 py-1 rounded-lg font-bold transition-all ${
                        timerDelay === sec
                          ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleFlipCamera}
                  disabled={stage !== 'preview'}
                  className="min-h-[32px] px-2.5 rounded-xl bg-zinc-900 border border-white/12 text-zinc-200 hover:border-cyan-400/50 text-[11px] font-bold flex items-center gap-1 disabled:opacity-45"
                >
                  <SwitchCamera size={13} />
                  <span>{t('v4.flipCam')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Camera / Replay Stage */}
          <div className="relative w-full aspect-[3/4] max-h-[420px] mx-auto rounded-2xl overflow-hidden bg-[#050810] border border-white/12 flex items-center justify-center">
            {stage === 'review' && clipUrl ? (
              <>
                <video
                  ref={replayVideoRef}
                  src={clipUrl}
                  playsInline
                  autoPlay
                  loop
                  muted
                  onLoadedMetadata={(e) => {
                    e.currentTarget.playbackRate = playbackSpeed;
                  }}
                  className="w-full h-full object-cover"
                />
                {gridEnabled && <PlumbLineOverlay showHorizontal={horizontalGuides} />}

                {/* Speed Badge */}
                <span className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-black/75 border border-cyan-400/50 text-cyan-200 text-[10px] font-mono font-black tabular-nums">
                  SLOW-MO {playbackSpeed}x
                </span>

                {/* Tap-to-Pause Overlay Button */}
                <button
                  type="button"
                  onClick={handleToggleReplayPlay}
                  aria-label={isReplayPlaying ? 'Pause clip' : 'Play clip'}
                  className="absolute bottom-3 right-3 z-20 w-10 h-10 rounded-full bg-black/75 border border-white/25 text-white flex items-center justify-center hover:bg-black/90"
                >
                  {isReplayPlaying ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
                </button>
              </>
            ) : cameraError ? (
              <div className="p-5 text-center space-y-3 max-w-xs">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center">
                  <TriangleAlert size={22} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-zinc-100">{t('v4.camUnavailable')}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{cameraError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="min-h-[38px] px-4 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Camera size={13} />
                  <span>Retry Camera</span>
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={liveVideoRef}
                  playsInline
                  autoPlay
                  muted
                  className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                />
                {gridEnabled && <PlumbLineOverlay showHorizontal={horizontalGuides} />}

                {/* Self-Timer Big Countdown Overlay */}
                {stage === 'countdown' && countdownLeft > 0 && (
                  <div className="absolute inset-0 z-20 bg-black/45 flex flex-col items-center justify-center">
                    <span className="text-7xl font-mono font-black text-[#39FF14] drop-shadow-[0_0_24px_rgba(57,255,20,0.75)] tabular-nums">
                      {countdownLeft}
                    </span>
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-100 mt-1">
                      Get Into Position!
                    </span>
                  </div>
                )}

                {/* Recording Live Badge */}
                {stage === 'recording' && (
                  <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-600/90 text-white text-[10px] font-mono font-black shadow-lg">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      <span>REC</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-black/75 border border-white/15 text-zinc-100 text-[11px] font-mono font-black tabular-nums">
                      00:{String(recordElapsed).padStart(2, '0')} / 00:{MAX_RECORD_SECONDS}
                    </span>
                  </div>
                )}

                {!cameraReady && !cameraError && (
                  <div className="absolute inset-0 z-20 bg-[#050810]/85 flex flex-col items-center justify-center gap-2 text-zinc-400">
                    <Camera size={22} className="text-cyan-400 animate-pulse" />
                    <span className="text-xs font-mono">Starting camera...</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Review Slow-Mo Speed Controls */}
          {stage === 'review' && (
            <div className="rounded-xl bg-[#070C15] border border-white/10 p-3 flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold text-zinc-300 flex items-center gap-1.5">
                <Timer size={13} className="text-cyan-400" />
                <span>{t('v4.playbackSpeed')}</span>
              </span>
              <div className="flex items-center gap-1.5">
                {PLAYBACK_SPEEDS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`min-h-[32px] px-2.5 rounded-lg border text-xs font-mono font-black tabular-nums transition-all ${
                      playbackSpeed === spd
                        ? 'bg-gradient-to-r from-[#22C55E] to-[#06B6D4] border-transparent text-zinc-950 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                        : 'bg-zinc-900 border-white/12 text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] text-zinc-400 text-center leading-snug">
            Align wrists, shoulders, hips, and ankles along the neon center plumb line. Clips stay 100% local on your device.
          </p>
        </div>

        {/* Pinned Sticky Footer */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95 flex items-center gap-2.5">
          {stage === 'review' ? (
            <>
              <button
                type="button"
                onClick={handleRecordAgain}
                className="flex-1 min-h-[44px] rounded-xl bg-zinc-900 border border-white/15 text-zinc-100 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-zinc-800 transition-colors"
              >
                <RotateCcw size={14} />
                <span>{t('v4.recordAgain')}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadClip}
                className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(6,182,212,0.3)]"
              >
                <Download size={14} />
                <span>{t('v4.downloadClip')}</span>
              </button>
            </>
          ) : stage === 'recording' || stage === 'countdown' ? (
            <button
              type="button"
              onClick={handleStopRecording}
              className="w-full min-h-[46px] rounded-xl bg-rose-500 hover:bg-rose-400 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(244,63,94,0.38)] transition-all"
            >
              <Square size={14} fill="currentColor" />
              <span>{stage === 'countdown' ? 'Cancel Countdown' : t('v4.stopRecord')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartSelfTimer}
              disabled={!cameraReady || Boolean(cameraError)}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#22C55E] via-[#39FF14] to-[#06B6D4] text-zinc-950 font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_22px_rgba(57,255,20,0.32)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <Video size={16} />
              <span>{`${t('v4.startRecord')} (${timerDelay}s ${t('v4.selfTimer')})`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}


export default FormCheckCameraModal;
