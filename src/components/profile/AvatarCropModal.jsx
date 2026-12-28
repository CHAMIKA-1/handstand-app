import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Loader2, RotateCcw, RotateCw, X, ZoomIn } from 'lucide-react';

const OUTPUT_SIZE = 256;
const CROP_RATIO = 0.86; // Inner circular crop diameter relative to stage box

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function AvatarCropModal({ open, file, onCancel, onConfirm }) {
  const uid = useId().replace(/:/g, '');
  const [imageUrl, setImageUrl] = useState('');
  const [imgMeta, setImgMeta] = useState(null); // { img, natW, natH }
  const [stageSize, setStageSize] = useState(220);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0 | 90 | 180 | 270
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [exporting, setExporting] = useState(false);

  const stageRef = useRef(null);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const cropSize = Math.round(stageSize * CROP_RATIO);

  // Measure actual responsive stage dimensions (220px mobile / 248px sm+)
  useEffect(() => {
    if (!open) return undefined;
    const el = stageRef.current;
    if (!el) return undefined;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width >= 120) {
        setStageSize(Math.round(rect.width));
      }
    };
    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [open, file]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Load object URL whenever a new file is selected
  useEffect(() => {
    if (!open || !file) {
      setImageUrl('');
      setImgMeta(null);
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });

    const img = new Image();
    img.onload = () => {
      setImgMeta({
        img,
        natW: img.naturalWidth || img.width || 1,
        natH: img.naturalHeight || img.height || 1,
      });
    };
    img.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [open, file]);

  const computeMetrics = useCallback(
    (z = zoom, rot = rotation, cSize = cropSize) => {
      if (!imgMeta) {
        return { baseScale: 1, scale: 1, maxX: 0, maxY: 0 };
      }
      const isSwapped = rot % 180 !== 0;
      const effW = isSwapped ? imgMeta.natH : imgMeta.natW;
      const effH = isSwapped ? imgMeta.natW : imgMeta.natH;
      const baseScale = cSize / Math.min(effW, effH);
      const scale = baseScale * z;
      const dispW = effW * scale;
      const dispH = effH * scale;
      return {
        baseScale,
        scale,
        maxX: Math.max(0, (dispW - cSize) / 2),
        maxY: Math.max(0, (dispH - cSize) / 2),
      };
    },
    [imgMeta, zoom, rotation, cropSize]
  );

  // Re-clamp pan offset whenever zoom, rotation, or viewport size changes
  useEffect(() => {
    const { maxX, maxY } = computeMetrics(zoom, rotation, cropSize);
    setOffset((prev) => ({
      x: clamp(prev.x, -maxX, maxX),
      y: clamp(prev.y, -maxY, maxY),
    }));
  }, [zoom, rotation, cropSize, computeMetrics]);

  if (!open || !file) return null;

  const { scale, maxX, maxY } = computeMetrics(zoom, rotation, cropSize);
  const maskId = `avatarCircleCutout_${uid}`;
  const gradId = `cropRingGrad_${uid}`;

  const handlePointerDown = (e) => {
    if (!imgMeta) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({
      x: clamp(dragRef.current.originX + dx, -maxX, maxX),
      y: clamp(dragRef.current.originY + dy, -maxY, maxY),
    });
  };

  const handlePointerUp = (e) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      dragRef.current.pointerId = null;
    }
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleRotate90 = () => {
    setRotation((r) => (r + 90) % 360);
    setOffset({ x: 0, y: 0 });
  };

  const handleApplyCrop = async () => {
    if (!imgMeta || exporting) return;
    setExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');

      const outRatio = OUTPUT_SIZE / cropSize;
      ctx.fillStyle = '#080C14';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      ctx.save();
      ctx.translate(
        OUTPUT_SIZE / 2 + offset.x * outRatio,
        OUTPUT_SIZE / 2 + offset.y * outRatio
      );
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(scale * outRatio, scale * outRatio);
      ctx.drawImage(imgMeta.img, -imgMeta.natW / 2, -imgMeta.natH / 2);
      ctx.restore();

      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Could not generate cropped photo.'))),
          'image/jpeg',
          0.84
        );
      });

      await onConfirm?.({
        blob,
        dataUrl,
        sizeKb: Math.max(1, Math.round(blob.size / 1024)),
      });
    } finally {
      setExporting(false);
    }
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Crop Profile Photo"
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-[#0A101C] border border-cyan-500/35 shadow-[0_24px_64px_rgba(0,0,0,0.85)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div>
            <h3 className="text-base font-black text-zinc-50 leading-tight">
              Crop Profile Photo
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Drag to center, zoom &amp; rotate inside the circle
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            aria-label="Close crop modal"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Middle */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3.5">
          {/* Compact Responsive Circular Crop Stage */}
          <div className="flex justify-center">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ touchAction: 'none' }}
              className="relative w-[220px] h-[220px] sm:w-[248px] sm:h-[248px] mx-auto rounded-2xl overflow-hidden bg-[#05080F] border border-white/12 cursor-grab active:cursor-grabbing select-none"
            >
              {/* Transformed Source Image */}
              {imageUrl && imgMeta && (
                <img
                  src={imageUrl}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: imgMeta.natW,
                    height: imgMeta.natH,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    transformOrigin: 'center center',
                    transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${scale})`,
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Darkened outer mask with crisp circular cutout */}
              <svg
                width="100%"
                height="100%"
                viewBox={`0 0 ${stageSize} ${stageSize}`}
                className="pointer-events-none absolute inset-0"
              >
                <defs>
                  <mask id={maskId}>
                    <rect width={stageSize} height={stageSize} fill="white" />
                    <circle
                      cx={stageSize / 2}
                      cy={stageSize / 2}
                      r={cropSize / 2}
                      fill="black"
                    />
                  </mask>
                  <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--accent-primary, #39FF14)" />
                    <stop offset="100%" stopColor="var(--accent-secondary, #06B6D4)" />
                  </linearGradient>
                </defs>
                <rect
                  width={stageSize}
                  height={stageSize}
                  fill="rgba(4, 7, 13, 0.74)"
                  mask={`url(#${maskId})`}
                />
                <circle
                  cx={stageSize / 2}
                  cy={stageSize / 2}
                  r={cropSize / 2}
                  fill="none"
                  stroke={`url(#${gradId})`}
                  strokeWidth="3"
                  style={{ filter: 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.55))' }}
                />
              </svg>
            </div>
          </div>

          {/* Zoom Slider + Compact Rotate / Reset Controls */}
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 tabular-nums">
                <span className="flex items-center gap-1">
                  <ZoomIn size={12} className="text-cyan-400" />
                  <span>Zoom</span>
                </span>
                <span className="text-zinc-200 font-bold">{zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="1"
                max="3"
                step="0.02"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Zoom profile photo"
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleRotate90}
                disabled={exporting}
                className="min-h-[38px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-200 hover:border-cyan-400/50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCw size={13} />
                <span>Rotate 90°</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={exporting}
                className="min-h-[38px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 hover:border-white/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Pinned Sticky Footer — Always Visible Without Scrolling */}
        <div className="shrink-0 border-t border-white/10 p-4 flex items-center gap-3 bg-slate-950/95">
          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            className="flex-1 min-h-[44px] rounded-xl bg-zinc-900 border border-white/12 text-zinc-300 font-bold text-xs hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleApplyCrop}
            disabled={!imgMeta || exporting}
            className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[var(--accent-solid,#22C55E)] to-[var(--accent-secondary,#06B6D4)] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_20px_var(--accent-glow,rgba(57,255,20,0.3))] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
          >
            {exporting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check size={14} strokeWidth={2.6} />
                <span>Confirm &amp; Save</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
}


export default AvatarCropModal;
