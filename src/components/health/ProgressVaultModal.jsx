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
    if (photos.length === 0 && activeTab === 'compare') {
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
      className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('v4.vaultTitle')}
    >
      <div className="w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-xl text-[var(--app-text,#111827)]">
        {/* Clean Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* Pinned Clean Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Lock size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-[var(--app-text,#111827)] leading-tight truncate">
                {t('v4.vaultTitle')}
              </h2>
              <p className="text-xs font-medium text-emerald-600 truncate flex items-center gap-1 mt-0.5">
                <ShieldCheck size={12} className="shrink-0" />
                <span className="truncate">{t('v4.vaultBadge')}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close progress vault"
            className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)] flex items-center justify-center shrink-0 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Segmented Sub-Tabs (Soft #F5F7FA track + pure white Royal Blue active pill) */}
        <div className="shrink-0 px-5 pt-3 pb-2.5 border-b border-[var(--app-border,#E8EDF5)]">
          <div className="p-1 rounded-full bg-[var(--app-subtle,#F5F7FA)] grid grid-cols-3 gap-1">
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
                  className={`min-h-[34px] px-2 rounded-full text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                    active
                      ? 'bg-[var(--app-surface,#FFFFFF)] text-[#0D5BFF] shadow-sm'
                      : 'text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
                  }`}
                >
                  <Icon size={12} className="shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {loading ? (
            <div className="py-10 flex flex-col items-center gap-2 text-[var(--app-text-secondary,#6B7280)]">
              <Loader2 size={22} className="animate-spin text-[#0D5BFF]" />
              <span className="text-xs font-semibold">Opening local vault...</span>
            </div>
          ) : activeTab === 'compare' ? (
            photos.length < 2 ? (
              <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-6 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
                  <Columns2 size={22} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-[var(--app-text,#111827)]">
                    {photos.length === 0 ? t('v4.vaultEmptyTitle') : t('v7.emptyVaultOneTitle')}
                  </h3>
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)] leading-relaxed">
                    {photos.length === 0
                      ? t('v4.vaultEmptyDesc')
                      : t('v7.emptyVaultOneDesc')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('add')}
                  className="h-10 px-5 rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <ImagePlus size={14} />
                  <span>{t('v4.vaultAddPhoto')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Before / After Selectors */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wide text-[var(--app-text-secondary,#6B7280)]">
                      {t('v4.vaultBefore')}
                    </label>
                    <select
                      value={beforePhoto?.id || ''}
                      onChange={(e) => setBeforeId(e.target.value)}
                      className="w-full min-h-[38px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-2.5 text-xs font-semibold text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
                    >
                      {photos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {`${p.label} (${p.photoDate})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase tracking-wide text-[#0D5BFF]">
                      {t('v4.vaultAfter')}
                    </label>
                    <select
                      value={afterPhoto?.id || ''}
                      onChange={(e) => setAfterId(e.target.value)}
                      className="w-full min-h-[38px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-2.5 text-xs font-semibold text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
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
                    className="relative w-full aspect-[3/4] max-h-[380px] mx-auto rounded-2xl overflow-hidden bg-[#F1F4F9] border border-[var(--app-border,#E8EDF5)] cursor-ew-resize select-none shadow-sm"
                  >
                    <img
                      src={afterPhoto.dataUrl}
                      alt={`After: ${afterPhoto.label}`}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />

                    <img
                      src={beforePhoto.dataUrl}
                      alt={`Before: ${beforePhoto.label}`}
                      draggable={false}
                      style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />

                    {/* Crisp Metadata Badges */}
                    <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-white/90 backdrop-blur-sm border border-[#E8EDF5] text-[10px] shadow-sm">
                      <p className="font-extrabold text-[#111827] uppercase leading-none">
                        {t('v4.vaultBefore')} • {beforePhoto.label}
                      </p>
                      <p className="text-[#6B7280] mt-0.5 tabular-nums font-medium">
                        {beforePhoto.photoDate}
                        {beforePhoto.weightKg ? ` • ${beforePhoto.weightKg}kg` : ''}
                      </p>
                    </div>

                    <div className="pointer-events-none absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-white/90 backdrop-blur-sm border border-[#BFDBFE] text-[10px] text-right shadow-sm">
                      <p className="font-extrabold text-[#0D5BFF] uppercase leading-none">
                        {t('v4.vaultAfter')} • {afterPhoto.label}
                      </p>
                      <p className="text-[#6B7280] mt-0.5 tabular-nums font-medium">
                        {afterPhoto.photoDate}
                        {afterPhoto.weightKg ? ` • ${afterPhoto.weightKg}kg` : ''}
                      </p>
                    </div>

                    {/* Clean Royal Blue Divider Line & Handle */}
                    <div
                      style={{ left: `${splitPct}%` }}
                      className="pointer-events-none absolute inset-y-0 -translate-x-1/2 w-0.5 bg-white shadow-md"
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0D5BFF] border-2 border-white text-white flex items-center justify-center shadow-lg">
                        <GripVertical size={16} strokeWidth={2.4} />
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-xs text-[var(--app-text-secondary,#6B7280)] text-center">
                  {t('v4.vaultDragHint')}
                </p>
              </div>
            )
          ) : activeTab === 'add' ? (
            <form onSubmit={handleSavePhoto} className="space-y-3.5">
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
                className="w-full rounded-2xl border-2 border-dashed border-[#0D5BFF]/30 bg-[var(--app-subtle,#F8FAFC)] hover:border-[#0D5BFF]/60 p-5 flex flex-col items-center justify-center gap-2 transition-colors"
              >
                {compressing ? (
                  <>
                    <Loader2 size={22} className="animate-spin text-[#0D5BFF]" />
                    <span className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)]">
                      Compressing privately (max 900px)...
                    </span>
                  </>
                ) : previewPhoto ? (
                  <div className="w-full space-y-2">
                    <img
                      src={previewPhoto.dataUrl}
                      alt="Selected preview"
                      className="w-full max-h-[210px] object-contain rounded-xl bg-black/5"
                    />
                    <p className="text-xs font-semibold text-[#0D5BFF] text-center tabular-nums">
                      Ready • Compressed to {previewPhoto.sizeKb} KB • Tap to replace
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center">
                      <ImagePlus size={22} />
                    </div>
                    <span className="text-sm font-bold text-[var(--app-text,#111827)]">
                      Tap to Select Progress Photo
                    </span>
                    <span className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                      Auto-compressed • Stored privately on this device only
                    </span>
                  </>
                )}
              </button>

              {/* Milestone Preset Pills */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[var(--app-text-secondary,#6B7280)]">
                  Milestone Label
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MILESTONE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMilestoneLabel(preset)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        milestoneLabel === preset
                          ? 'bg-[#0D5BFF] text-white'
                          : 'bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[var(--app-text,#111827)]'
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
                  className="w-full min-h-[42px] rounded-xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-3 text-sm text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)] flex items-center gap-1">
                    <Calendar size={11} />
                    <span>Date</span>
                  </label>
                  <input
                    type="date"
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-2.5 text-xs font-semibold tabular-nums text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--app-text-secondary,#6B7280)] flex items-center gap-1">
                    <Scale size={11} />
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
                    className="w-full min-h-[42px] rounded-xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] px-3 text-xs font-semibold tabular-nums text-[var(--app-text,#111827)] focus:outline-none focus:border-[#0D5BFF]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!previewPhoto || saving}
                className="w-full h-12 rounded-full bg-gradient-to-r from-[#00B4FF] to-[#0D5BFF] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Saving Locally...</span>
                  </>
                ) : (
                  <>
                    <Lock size={15} />
                    <span>Save to Private Device Vault</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            /* Gallery View */
            <div className="space-y-3">
              {photos.length === 0 ? (
                <div className="rounded-2xl bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] p-6 text-center space-y-2">
                  <p className="text-sm font-extrabold text-[var(--app-text,#111827)]">
                    {t('v4.vaultEmptyTitle')}
                  </p>
                  <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                    {t('v4.vaultEmptyDesc')}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="rounded-2xl overflow-hidden bg-[var(--app-subtle,#F8FAFC)] border border-[var(--app-border,#E8EDF5)] flex flex-col"
                      >
                        <div className="relative aspect-[3/4] bg-[#E8EDF5]">
                          <img
                            src={photo.dataUrl}
                            alt={photo.label}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(photo.id)}
                            aria-label={`Delete ${photo.label}`}
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-rose-600 hover:bg-rose-50 flex items-center justify-center shadow-sm"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div className="p-2.5 text-xs">
                          <p className="font-bold text-[var(--app-text,#111827)] truncate">
                            {photo.label}
                          </p>
                          <p className="text-[11px] text-[var(--app-text-secondary,#6B7280)] tabular-nums mt-0.5">
                            {photo.photoDate}
                            {photo.weightKg ? ` • ${photo.weightKg}kg` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Separate Explicit Clear Vault Action */}
                  <div className="pt-2.5 border-t border-[var(--app-border,#E8EDF5)] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--app-text-muted,#9CA3AF)]">
                      Protected from Fresh Start reset
                    </span>
                    <button
                      type="button"
                      onClick={handleClearVault}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        confirmClearAll
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                      }`}
                    >
                      {confirmClearAll ? 'Tap Again to Delete All' : 'Clear Vault'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 border-t border-[var(--app-border,#E8EDF5)] p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-full bg-[var(--app-subtle,#F1F4F9)] hover:opacity-90 text-[var(--app-text,#111827)] font-bold text-sm transition-opacity"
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
