import { useState, useEffect } from 'react';
import { Scale, Flame, Pencil, Check, Loader2 } from 'lucide-react';
import { calculateBMI, calculateBMR } from './healthMetricsEngine';

export function HealthMetricsCard({ profile, onSaveMetrics }) {
  const [editing, setEditing] = useState(false);
  const [heightCm, setHeightCm] = useState(() => String(profile?.height_cm || 175));
  const [weightKg, setWeightKg] = useState(() => String(profile?.weight_kg || 68.5));
  const [age, setAge] = useState(() => String(profile?.age || 26));
  const [gender, setGender] = useState(() => profile?.gender || 'male');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (profile?.height_cm) setHeightCm(String(profile.height_cm));
    if (profile?.weight_kg) setWeightKg(String(profile.weight_kg));
    if (profile?.age) setAge(String(profile.age));
    if (profile?.gender) setGender(profile.gender);
  }, [profile?.height_cm, profile?.weight_kg, profile?.age, profile?.gender]);

  const bmi = calculateBMI(Number(weightKg), Number(heightCm));
  const bmr = calculateBMR({
    weightKg: Number(weightKg),
    heightCm: Number(heightCm),
    age: Number(age),
    gender,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    if (!onSaveMetrics) return;
    try {
      setSaving(true);
      setNotice('');
      await onSaveMetrics({
        height_cm: Number(heightCm) || 175,
        weight_kg: Number(weightKg) || 68.5,
        age: Number(age) || 26,
        gender,
      });
      setEditing(false);
      setNotice('Body metrics updated!');
      setTimeout(() => setNotice(''), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Interactive BMI Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0D5BFF] flex items-center justify-center shrink-0">
              <Scale size={17} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
                Body Mass Index (BMI)
              </h3>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)] tabular-nums">
                {`${heightCm} cm • ${weightKg} kg • Power-to-weight baseline`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#0D5BFF] tabular-nums">
              {`${bmi.category} (${bmi.value})`}
            </span>
            <button
              type="button"
              onClick={() => setEditing((p) => !p)}
              aria-label="Edit body metrics"
              className="w-8 h-8 rounded-full bg-[var(--app-subtle,#F1F4F9)] text-[var(--app-text-secondary,#6B7280)] hover:text-[#0D5BFF] flex items-center justify-center"
            >
              <Pencil size={13} />
            </button>
          </div>
        </div>

        {/* BMI Progress bar + live marker */}
        <div className="space-y-1.5 relative pt-1">
          <div className="h-2.5 w-full bg-[var(--app-subtle,#F1F4F9)] rounded-full overflow-hidden flex relative gap-[2px]">
            <div className="w-[18%] bg-[#3B82F6] rounded-l-full" title="Underweight" />
            <div className="w-[32%] bg-[#2DD4BF]" title="Normal" />
            <div className="w-[25%] bg-[#FACC15]" title="Overweight" />
            <div className="w-[25%] bg-[#F43F5E] rounded-r-full" title="Obese" />
          </div>
          <div
            className="w-3 h-3 rounded-full bg-[#111827] border-2 border-white shadow absolute top-0.5 -translate-x-1/2 transition-all duration-300"
            style={{ left: `${bmi.markerPct}%` }}
          />
          <div className="flex justify-between text-[10px] text-[var(--app-text-muted,#9CA3AF)] font-semibold tabular-nums">
            <span>&lt; 18.5</span>
            <span className="text-emerald-600 font-bold">18.5 - 24.9</span>
            <span>25.0 - 29.9</span>
            <span>&gt; 30</span>
          </div>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="pt-3 border-t border-[var(--app-border,#E8EDF5)] grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] block">Height (cm)</span>
              <input
                type="number"
                step="0.5"
                min="110"
                max="240"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3 text-[var(--app-text,#111827)] font-bold tabular-nums focus:outline-none focus:border-[#0D5BFF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] block">Weight (kg)</span>
              <input
                type="number"
                step="0.1"
                min="30"
                max="220"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3 text-[var(--app-text,#111827)] font-bold tabular-nums focus:outline-none focus:border-[#0D5BFF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] block">Age</span>
              <input
                type="number"
                min="16"
                max="100"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3 text-[var(--app-text,#111827)] font-bold tabular-nums focus:outline-none focus:border-[#0D5BFF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-[var(--app-text-secondary,#6B7280)] block">Sex</span>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--app-subtle,#F1F4F9)] border border-[var(--app-border,#E8EDF5)] px-3 text-[var(--app-text,#111827)] font-semibold focus:outline-none focus:border-[#0D5BFF]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="col-span-2 min-h-[42px] rounded-full bg-[#0D5BFF] hover:bg-[#0B4EE0] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              <span>{saving ? 'Saving Metrics...' : 'Save Metrics'}</span>
            </button>
          </form>
        )}
        {notice && <p className="text-xs text-emerald-600 font-semibold">{notice}</p>}
      </div>

      {/* Live BMR Card */}
      <div className="rounded-2xl bg-[var(--app-surface,#FFFFFF)] border border-[var(--app-border,#E8EDF5)] shadow-[0_2px_10px_rgba(15,23,42,0.03)] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Flame size={17} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight text-[var(--app-text,#111827)]">
                Basal Metabolic Rate (BMR)
              </h3>
              <p className="text-xs text-[var(--app-text-secondary,#6B7280)]">
                Daily resting energy baseline
              </p>
            </div>
          </div>
          <div className="text-right shrink-0 tabular-nums">
            <span className="text-base font-extrabold text-[var(--app-text,#111827)]">
              {bmr.toLocaleString()}
            </span>
            <span className="text-xs text-[var(--app-text-secondary,#6B7280)] ml-1">kcal/day</span>
          </div>
        </div>
      </div>
    </div>
  );
}
