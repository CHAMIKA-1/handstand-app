import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Columns2,
  GripVertical,
  ImagePlus,
  Loader2,
  Lock,
  Scale,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  addVaultPhoto,
  clearUserVaultPhotos,
  compressProgressPhoto,
  deleteVaultPhoto,
  listVaultPhotos,
} from '../../lib/progressVaultDb';
import { toLocalDateString } from '../../features/progression/progression';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { useToast } from '../common/ToastContext';
import { triggerSetHaptic } from '../../lib/haptics';

const MILESTONE_PRESETS = ['Day 1', 'Day 30', 'Day 60', 'Day 90', 'Day 180'];

export function ProgressVaultModal({ open, onClose, userId }) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('compare'); // 'compare' | 'add' | 'gallery'

  // Add photo form
  const fileInputRef = useRef(null);
  const [previewPhoto, setPreviewPhoto] = useState(null); // { dataUrl, sizeKb }
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoDate, setPhotoDate] = useState(() => toLocalDateString());
  const [milestoneLabel, setMilestoneLabel] = useState('Day 1');
  const [weightKg, setWeightKg] = useState('');

  // Before / After Slider state
  const [beforeId, setBeforeId] = useState('');
  const [afterId, setAfterId] = useState('');
  const [splitPct, setSplitPct] = useState(50);
  const sliderBoxRef = useRef(null);
  const draggingRef = useRef(false);

  // Explicit 2-step vault clear confirmation
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const refreshPhotos = useCallback(async () => {
    if (!userId) {
      setPhotos([]);
      return;
    }
    setLoading(true);
    try {
      const list = await listVaultPhotos(userId);
      setPhotos(list);
      if (list.length >= 2) {
        setBeforeId((prev) => (list.some((p) => p.id === prev) ? prev : list[0].id));
        setAfterId((prev) =>
          list.some((p) => p.id === prev) ? prev : list[list.length - 1].id
        );
      } else if (list.length === 1) {
        setBeforeId(list[0].id);
        setAfterId(list[0].id);
      } else {
        setBeforeId('');
        setAfterId('');
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!open) return undefined;
    setConfirmClearAll(false);
    refreshPhotos();

    const prevOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
    if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
    return () => {
      if (typeof document !== 'undefined') document.body.style.overflow = prevOverflow;
    };
  }, [open, refreshPhotos]);

  useEffect(() => {
    if (!open) return;
    if (photos.length >= 2) {
      // Keep current tab unless user was in empty state
    } else if (photos.length === 0 && activeTab === 'compare') {
      setActiveTab('add');
    }
  }, [open, photos.length, activeTab]);

  if (!open) return null;

  const beforePhoto = photos.find((p) => p.id === beforeId) || photos[0] || null;
  const afterPhoto =
    photos.find((p) => p.id === afterId) || photos[photos.length - 1] || null;

  const updateSliderFromClientX = (clientX) => {
    const el = sliderBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(5, Math.min(95, rawPct)));
  };

  const handleSliderPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    draggingRef.current = true;
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerMove = (e) => {
    if (!draggingRef.current) return;
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerUp = () => {
    draggingRef.current = false;
  };

  const handlePickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressProgressPhoto(file, 900);
      setPreviewPhoto(compressed);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Invalid Photo',
        message: err?.message || 'Could not process selected photo.',
      });
    } finally {
      setCompressing(false);
    }
  };

  const handleSavePhoto = async (ev) => {
    ev.preventDefault();
    if (!userId || !previewPhoto?.dataUrl || saving) return;
    setSaving(true);
    try {
      const saved = await addVaultPhoto(userId, {
        photoDate: photoDate || toLocalDateString(),
        label: milestoneLabel.trim() || 'Progress',
        weightKg: weightKg !== '' ? Number(weightKg) : null,
        dataUrl: previewPhoto.dataUrl,
        sizeKb: previewPhoto.sizeKb,
      });
      triggerSetHaptic();
      setPreviewPhoto(null);
      setWeightKg('');
      await refreshPhotos();
      setAfterId(saved.id);
      setActiveTab(photos.length + 1 >= 2 ? 'compare' : 'gallery');
      showToast({
        type: 'success',
        title: 'Saved to Private Vault',
        message: `Stored locally (${saved.sizeKb} KB) on this device only.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Save Failed',
        message: err?.message || 'Could not save photo to IndexedDB.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePhoto = async (photoId) => {
    if (!userId) return;
    triggerSetHaptic();
    await deleteVaultPhoto(userId, photoId);
    await refreshPhotos();
    showToast({
      type: 'info',
      title: 'Photo Deleted',
      message: 'Removed from your local device vault.',
    });
  };

  const handleClearVault = async () => {
    if (!userId) return;
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    await clearUserVaultPhotos(userId);
    setConfirmClearAll(false);
    await refreshPhotos();
    showToast({
      type: 'info',
      title: 'Private Vault Cleared',
      message: 'All locally stored progress photos were removed.',
    });
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v4.vaultTitle')}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-2xl bg-[#090F1B] border border-emerald-400/35 shadow-[0_24px_64px_rgba(0,0,0,0.9)] celebration-modal-in">
        {/* Pinned Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 bg-slate-950/95">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.4)]">
              <Lock size={17} strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-zinc-50 leading-tight truncate">
                {t('v4.vaultTitle')}
              </h2>
              <p className="text-[10px] font-mono text-emerald-300 truncate flex items-center gap-1 mt-0.5">
                <ShieldCheck size={10} className="shrink-0" />
                <span className="truncate">{t('v4.vaultBadge')}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close progress vault"
            className="w-8 h-8 rounded-xl bg-zinc-900 border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="shrink-0 px-4 pt-3 pb-2 bg-[#070C15] border-b border-white/[0.06]">
          <div className="p-1 rounded-xl bg-zinc-950 border border-white/10 grid grid-cols-3 gap-1">
            {[
              { id: 'compare', label: t('v4.vaultCompare'), icon: Columns2 },
              { id: 'add', label: t('v4.vaultAddPhoto'), icon: ImagePlus },
              { id: 'gallery', label: `${t('v4.vaultGallery')} (${photos.length})`, icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[34px] px-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                    active
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                      : 'border border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon size={11} className="shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
          {loading ? (
            <div className="py-10 flex flex-col items-center gap-2 text-zinc-400">
              <Loader2 size={22} className="animate-spin text-emerald-400" />
              <span className="text-xs font-mono">Opening local vault...</span>
            </div>
          ) : activeTab === 'compare' ? (
            photos.length < 2 ? (
              <div className="rounded-2xl bg-[#070C15] border border-white/10 p-5 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                  <Columns2 size={22} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-zinc-100">
                    {photos.length === 0 ? t('v4.vaultEmptyTitle') : 'Add 1 More Photo to Compare'}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {photos.length === 0
                      ? t('v4.vaultEmptyDesc')
                      : 'You have 1 photo saved. Add a second photo anytime to unlock the interactive Before & After slider.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('add')}
                  className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950 font-black text-xs inline-flex items-center gap-1.5"
                >
                  <ImagePlus size={14} />
                  <span>{t('v4.vaultAddPhoto')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Before / After Selectors */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                      {t('v4.vaultBefore')}
                    </label>
                    <select
                      value={beforePhoto?.id || ''}
                      onChange={(e) => setBeforeId(e.target.value)}
                      className="w-full min-h-[36px] rounded-xl bg-[#070C15] border border-white/15 px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
                    >
                      {photos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {`${p.label} (${p.photoDate})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                      {t('v4.vaultAfter')}
                    </label>
                    <select
                      value={afterPhoto?.id || ''}
                      onChange={(e) => setAfterId(e.target.value)}
                      className="w-full min-h-[36px] rounded-xl bg-[#070C15] border border-white/15 px-2.5 text-xs text-zinc-100 focus:outline-none focus:border-emerald-400"
                    >
                      {photos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {`${p.label} (${p.photoDate})`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Interactive Draggable Before & After Slider */}
                {beforePhoto && afterPhoto && (
                  <div
                    ref={sliderBoxRef}
                    onPointerDown={handleSliderPointerDown}
                    onPointerMove={handleSliderPointerMove}
                    onPointerUp={handleSliderPointerUp}
                    onPointerCancel={handleSliderPointerUp}
                    style={{ touchAction: 'none' }}
                    className="relative w-full aspect-[3/4] max-h-[380px] mx-auto rounded-2xl overflow-hidden bg-[#050810] border border-white/15 cursor-ew-resize select-none"
                  >
                    {/* Base layer: AFTER photo */}
                    <img
                      src={afterPhoto.dataUrl}
                      alt={`After: ${afterPhoto.label}`}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />

                    {/* Clipped top layer: BEFORE photo */}
                    <img
                      src={beforePhoto.dataUrl}
                      alt={`Before: ${beforePhoto.label}`}
                      draggable={false}
                      style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />

                    {/* Corner Metadata Badges */}
                    <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-black/75 border border-amber-400/50 text-[10px] font-mono">
                      <p className="font-black text-amber-300 uppercase leading-none">
                        {t('v4.vaultBefore')} • {beforePhoto.label}
                      </p>
                      <p className="text-zinc-200 mt-0.5 tabular-nums">
                        {beforePhoto.photoDate}
                        {beforePhoto.weightKg ? ` • ${beforePhoto.weightKg}kg` : ''}
                      </p>
                    </div>

                    <div className="pointer-events-none absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-black/75 border border-emerald-400/50 text-[10px] font-mono text-right">
                      <p className="font-black text-emerald-300 uppercase leading-none">
                        {t('v4.vaultAfter')} • {afterPhoto.label}
                      </p>
                      <p className="text-zinc-200 mt-0.5 tabular-nums">
                        {afterPhoto.photoDate}
                        {afterPhoto.weightKg ? ` • ${afterPhoto.weightKg}kg` : ''}
                      </p>
                    </div>

                    {/* Glowing Vertical Divider Line & Thumb Handle */}
                    <div
                      style={{ left: `${splitPct}%` }}
                      className="pointer-events-none absolute inset-y-0 -translate-x-1/2 w-0.5 bg-gradient-to-b from-[#39FF14] via-[#06B6D4] to-[#39FF14] shadow-[0_0_14px_#39FF14]"
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-zinc-950/95 border-2 border-[#39FF14] text-[#39FF14] flex items-center justify-center shadow-[0_0_18px_rgba(57,255,20,0.65)]">
                        <GripVertical size={16} strokeWidth={2.4} />
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-[10px] font-mono text-zinc-400 text-center">
                  {t('v4.vaultDragHint')}
                </p>
              </div>
            )
          ) : activeTab === 'add' ? (
            <form onSubmit={handleSavePhoto} className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePickPhoto}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={compressing}
                className="w-full rounded-2xl border-2 border-dashed border-emerald-400/40 bg-[#070C15] hover:border-emerald-300 p-4 flex flex-col items-center justify-center gap-2 transition-colors"
              >
                {compressing ? (
                  <>
                    <Loader2 size={22} className="animate-spin text-emerald-400" />
                    <span className="text-xs font-mono text-zinc-300">
                      Compressing privately (max 900px)...
                    </span>
                  </>
                ) : previewPhoto ? (
                  <div className="w-full space-y-2">
                    <img
                      src={previewPhoto.dataUrl}
                      alt="Selected preview"
                      className="w-full max-h-[210px] object-contain rounded-xl bg-black/40"
                    />
                    <p className="text-[10px] font-mono text-emerald-300 text-center tabular-nums">
                      Ready • Compressed to {previewPhoto.sizeKb} KB • Tap to replace
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center">
                      <ImagePlus size={20} />
                    </div>
                    <span className="text-xs font-extrabold text-zinc-100">
                      Tap to Select Progress Photo
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      Auto-compressed to ~100 KB • Stored only in local IndexedDB
                    </span>
                  </>
                )}
              </button>

              {/* Milestone Preset Chips */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Milestone Label
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MILESTONE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMilestoneLabel(preset)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold transition-all ${
                        milestoneLabel === preset
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={32}
                  value={milestoneLabel}
                  onChange={(e) => setMilestoneLabel(e.target.value)}
                  placeholder="Custom label (e.g., Month 2 Lean Bulk)"
                  className="w-full min-h-[38px] rounded-xl bg-[#070C15] border border-white/15 px-3 text-xs text-zinc-100 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                    <Calendar size={10} />
                    <span>Date</span>
                  </label>
                  <input
                    type="date"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    className="w-full min-h-[38px] rounded-xl bg-[#070C15] border border-white/15 px-2.5 text-xs font-mono text-zinc-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                    <Scale size={10} />
                    <span>Weight (kg, optional)</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="20"
                    max="350"
                    inputMode="decimal"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="e.g., 63.5"
                    className="w-full min-h-[38px] rounded-xl bg-[#070C15] border border-white/15 px-3 text-xs font-mono text-zinc-100 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!previewPhoto || saving}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#22C55E] to-[#06B6D4] text-zinc-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(16,185,129,0.3)] disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Saving Locally...</span>
                  </>
                ) : (
                  <>
                    <Lock size={14} />
                    <span>Save to Private Device Vault</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            /* Gallery View */
            <div className="space-y-3">
              {photos.length === 0 ? (
                <div className="rounded-2xl bg-[#070C15] border border-white/10 p-5 text-center space-y-2">
                  <p className="text-sm font-black text-zinc-200">{t('v4.vaultEmptyTitle')}</p>
                  <p className="text-xs text-zinc-400">{t('v4.vaultEmptyDesc')}</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="rounded-2xl overflow-hidden bg-[#070C15] border border-white/10 flex flex-col"
                      >
                        <div className="relative aspect-[3/4] bg-black/50">
                          <img
                            src={photo.dataUrl}
                            alt={photo.label}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(photo.id)}
                            aria-label={`Delete ${photo.label}`}
                            className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/75 border border-rose-500/40 text-rose-300 hover:bg-rose-950 flex items-center justify-center"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <div className="p-2 text-[10px] font-mono">
                          <p className="font-black text-zinc-100 truncate">{photo.label}</p>
                          <p className="text-zinc-400 tabular-nums mt-0.5">
                            {photo.photoDate}
                            {photo.weightKg ? ` • ${photo.weightKg}kg` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Separate Explicit Clear Vault Action */}
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-zinc-500">
                      Not wiped by Full Fresh Start
                    </span>
                    <button
                      type="button"
                      onClick={handleClearVault}
                      className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-colors ${
                        confirmClearAll
                          ? 'bg-rose-500 border-rose-400 text-zinc-950'
                          : 'bg-rose-950/40 border-rose-500/35 text-rose-300 hover:bg-rose-950/70'
                      }`}
                    >
                      {confirmClearAll ? 'Tap Again to Delete All Photos' : 'Clear Private Vault'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 border-t border-white/10 p-3.5 bg-slate-950/95">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-zinc-100 font-bold text-xs transition-colors"
          >
            Close Vault
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}


export default ProgressVaultModal;
