import { MIN_AGE } from './authConstants';

export function PhysicalMetricsSection({
  fullName,
  onFullNameChange,
  heightCm,
  onHeightChange,
  weightKg,
  onWeightChange,
  age,
  onAgeChange,
  gender,
  onGenderChange,
  isUnderage,
}) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3.5">
      <h3 className="text-sm font-semibold text-zinc-100">Physical Metrics</h3>

      <div className="space-y-1">
        <label className="text-xs font-medium text-zinc-300">Display Name</label>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => onFullNameChange(e.target.value)}
          placeholder="Alex Athlete"
          className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-zinc-300">Height (cm)</label>
          <input
            type="number"
            required
            min="100"
            max="250"
            value={heightCm}
            onChange={(e) => onHeightChange(e.target.value)}
            placeholder="175"
            className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-zinc-300">Weight (kg)</label>
          <input
            type="number"
            required
            step="0.1"
            min="20"
            max="300"
            value={weightKg}
            onChange={(e) => onWeightChange(e.target.value)}
            placeholder="70.5"
            className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-medium text-zinc-300">Age</label>
          <input
            type="number"
            required
            min="10"
            max="100"
            value={age}
            onChange={(e) => onAgeChange(e.target.value)}
            placeholder="24"
            className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-zinc-300">Gender</label>
          <select
            value={gender}
            onChange={(e) => onGenderChange(e.target.value)}
            className="w-full min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-sm text-zinc-100 focus:outline-none focus:border-neon focus:ring-1 focus:ring-neon"
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </div>
      </div>

      {isUnderage && (
        <div className="bg-amber-950/50 border border-amber-700/60 rounded-xl p-3 text-xs text-amber-200 space-y-1">
          <p className="font-semibold text-amber-300">Age Notice ({MIN_AGE}+ Required)</p>
          <p className="text-amber-200/90 leading-relaxed">
            Handstand balance demands high inversion pressure on growing wrists and shoulders. You must be at least {MIN_AGE} years old to begin this curriculum. We recommend focusing on foundational bodyweight conditioning and joining when you reach {MIN_AGE}!
          </p>
        </div>
      )}
    </div>
  );
}
