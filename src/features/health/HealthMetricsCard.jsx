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
    <div className="space-y-4">
      {/* Interactive BMI Card */}
      <div className="pro-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
              <Scale size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Body Mass Index (BMI)</h3>
              <p className="text-[11px] text-zinc-400">
                {`${heightCm} cm • ${weightKg} kg • Power-to-weight baseline`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`text-[11px] font-bold border px-2.5 py-0.5 rounded-full ${bmi.badgeTone}`}>
              {`${bmi.category} (${bmi.value})`}
            </span>
            <button
              type="button"
              onClick={() => setEditing((p) => !p)}
              aria-label="Edit body metrics"
              className="p-1.5 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white"
            >
              <Pencil size={13} />
            </button>
          </div>
        </div>

        {/* BMI Progress bar + live marker */}
        <div className="space-y-1.5 relative pt-1">
          <div className="h-2.5 w-full bg-zinc-900 rounded-full overflow-hidden flex relative">
            <div className="w-[18%] bg-cyan-500/60" title="Underweight" />
            <div className="w-[32%] bg-[#22C55E]" title="Normal" />
            <div className="w-[25%] bg-amber-500/60" title="Overweight" />
            <div className="w-[25%] bg-rose-500/60" title="Obese" />
          </div>
          <div
            className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0A0F14] shadow absolute top-1 -translate-x-1/2 transition-all duration-300"
            style={{ left: `${bmi.markerPct}%` }}
          />
          <div className="flex justify-between text-[10px] text-zinc-400 font-mono">
            <span>&lt; 18.5</span>
            <span className="text-[#22C55E] font-semibold">18.5 - 24.9</span>
            <span>25.0 - 29.9</span>
            <span>&gt; 30</span>
          </div>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[11px] text-zinc-400 block">Height (cm)</span>
              <input
                type="number"
                step="0.5"
                min="110"
                max="240"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full min-h-[38px] rounded-xl bg-[#0A0F14] border border-white/10 px-2.5 text-zinc-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-zinc-400 block">Weight (kg)</span>
              <input
                type="number"
                step="0.1"
                min="30"
                max="220"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full min-h-[38px] rounded-xl bg-[#0A0F14] border border-white/10 px-2.5 text-zinc-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-zinc-400 block">Age</span>
              <input
                type="number"
                min="16"
                max="100"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full min-h-[38px] rounded-xl bg-[#0A0F14] border border-white/10 px-2.5 text-zinc-100 font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-zinc-400 block">Sex</span>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full min-h-[38px] rounded-xl bg-[#0A0F14] border border-white/10 px-2.5 text-zinc-100"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="col-span-2 min-h-[40px] rounded-xl bg-[#22C55E] text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              <span>{saving ? 'Saving Metrics...' : 'Save Metrics'}</span>
            </button>
          </form>
        )}
        {notice && <p className="text-[11px] text-[#22C55E] font-medium">{notice}</p>}
      </div>

      {/* Live BMR Card */}
      <div className="pro-card rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-950/60 border border-orange-500/30 text-orange-400">
              <Flame size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Basal Metabolic Rate (BMR)</h3>
              <p className="text-[11px] text-zinc-400">Mifflin-St Jeor daily resting energy</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-base font-extrabold text-zinc-100 font-mono">
              {bmr.toLocaleString()}
            </span>
            <span className="text-[10px] text-zinc-400 ml-1">kcal/day</span>
          </div>
        </div>
      </div>
    </div>
  );
}
