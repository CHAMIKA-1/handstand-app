import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Loader2 } from 'lucide-react';
import phases from '../../data/phases.json';
import { DAYS_PER_STRENGTH_LEVEL } from '../strength/strengthData';
import { useLanguage } from '../i18n/LanguageContext';

/**
 * V8.1 Play Store Swipeable Challenge Hero Carousel:
 * - Card 1: 6-Month Handstand Challenge (/images/challenge-handstand.jpeg crisp on right + left scrim)
 * - Card 2: 6-Level Strength Challenge (/images/challenge-strength.jpeg crisp on right + left scrim)
 */
export function TodayCard({
  dayInfo,
  completedCount = 0,
  strengthTodayPlan = null,
  strengthCompletedInLevel = 0,
  onCompleteRestDay,
  onOpenRoadmap,
  isRestCompleting = false,
}) {
  const { t } = useLanguage();
  if (!dayInfo) return null;

  const phaseDef = phases.find((p) => p.phase === Number(dayInfo.phase)) || phases[0];
  const isRest = dayInfo.type === 'rest';

  // True percentage: 0 completed => 0%, never falsely showing 3%
  const safeCompleted = Math.max(0, Number(completedCount) || 0);
  const handstandPct =
    safeCompleted === 0
      ? 0
      : Math.min(100, Math.max(1, Math.round((safeCompleted / 182) * 100)));

  const strLevel = strengthTodayPlan?.level || 1;
  const strDay = strengthTodayPlan?.programDay || 1;
  const strName = String(strengthTodayPlan?.name || 'Push').toUpperCase();
  const strLevelName = strengthTodayPlan?.levelName || 'Iron Foundation';
  const safeStrCompleted = Math.max(
    0,
    Math.min(DAYS_PER_STRENGTH_LEVEL, Number(strengthCompletedInLevel) || 0)
  );
  const strPct =
    safeStrCompleted === 0
      ? 0
      : Math.min(
          100,
          Math.max(1, Math.round((safeStrCompleted / DAYS_PER_STRENGTH_LEVEL) * 100))
        );

  return (
    <section className="space-y-2.5">
      {/* Section Title: Challenge | Roadmap > */}
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-lg font-extrabold tracking-tight text-[var(--app-text,#111827)]">
          {t('v8.challengeTitle')}
        </h2>
        {onOpenRoadmap ? (
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#0D5BFF] hover:opacity-80 transition-opacity focus:outline-none"
          >
            <span>{t('v8.roadmapLink')}</span>
            <ChevronRight size={16} strokeWidth={2.2} />
          </button>
        ) : (
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#0D5BFF] hover:opacity-80 transition-opacity"
          >
            <span>{t('v8.roadmapLink')}</span>
            <ChevronRight size={16} strokeWidth={2.2} />
          </Link>
        )}
      </div>

      {/* Horizontal Snap-Scroll Carousel */}
      <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-2">
        {/* CARD 1: 6-MONTH HANDSTAND CHALLENGE */}
        <div className="min-w-[88%] snap-start rounded-[24px] overflow-hidden relative min-h-[215px] flex flex-col justify-between p-5 text-white bg-[#0D5BFF] shadow-[0_10px_28px_rgba(13,91,255,0.18)]">
          <img
            src="/images/challenge-handstand.jpeg"
            alt="6-Month Handstand Challenge"
            className="absolute inset-0 w-full h-full object-cover object-[78%_center] opacity-100"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D5BFF] via-[#0D5BFF]/82 via-52% to-transparent" />
          {/* Subtle 6% luxury geometric wing/arc watermark behind left typography */}
          <svg
            aria-hidden="true"
            viewBox="0 0 240 220"
            className="pointer-events-none absolute -left-6 -top-4 w-48 h-48 text-white opacity-[0.06]"
            fill="none"
          >
            <path d="M12 180 C44 96, 118 44, 218 26" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
            <path d="M32 204 C68 134, 134 90, 224 72" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
          </svg>

          <div className="relative z-10 max-w-[66%] space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
              6-MONTH HANDSTAND
            </p>
            <h3 className="text-3xl font-extrabold tracking-tight leading-none text-white tabular-nums">
              DAY {dayInfo.day}
            </h3>
            <p className="text-xs font-medium text-white/95 truncate pt-0.5">
              Phase {dayInfo.phase}: {phaseDef?.name || 'Foundation'}
            </p>
          </div>

          <div className="relative z-10 space-y-3 pt-3">
            <div className="max-w-[60%] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/95 tabular-nums">
                <span>{safeCompleted}/182</span>
                <span>{handstandPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${handstandPct}%` }}
                />
              </div>
            </div>

            {isRest ? (
              <button
                type="button"
                onClick={() => onCompleteRestDay?.(dayInfo.day)}
                disabled={isRestCompleting}
                className="w-full h-11 rounded-full bg-white hover:bg-white/95 text-[#0D5BFF] font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-[0.98] disabled:opacity-70"
              >
                {isRestCompleting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>{t('workout.completingRest')}</span>
                  </>
                ) : (
                  <>
                    <span>COMPLETE REST DAY {dayInfo.day}</span>
                    <ArrowRight size={15} strokeWidth={2.4} />
                  </>
                )}
              </button>
            ) : (
              <Link
                to={`/day/${dayInfo.day}`}
                className="w-full h-11 rounded-full bg-white hover:bg-white/95 text-[#0D5BFF] font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-[0.98]"
              >
                <span>START DAY {dayInfo.day}</span>
                <ArrowRight size={15} strokeWidth={2.4} />
              </Link>
            )}
          </div>
        </div>

        {/* CARD 2: 6-LEVEL STRENGTH CHALLENGE */}
        <div className="min-w-[88%] snap-start rounded-[24px] overflow-hidden relative min-h-[215px] flex flex-col justify-between p-5 text-white bg-[#0F172A] shadow-[0_10px_24px_rgba(15,23,42,0.14)]">
          <img
            src="/images/challenge-strength.jpeg"
            alt="6-Level Strength Challenge"
            className="absolute inset-0 w-full h-full object-cover object-[78%_center] opacity-100"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[#0F172A]/82 via-52% to-transparent" />
          <svg
            aria-hidden="true"
            viewBox="0 0 240 220"
            className="pointer-events-none absolute -left-6 -top-4 w-48 h-48 text-white opacity-[0.06]"
            fill="none"
          >
            <path d="M12 180 C44 96, 118 44, 218 26" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
            <path d="M32 204 C68 134, 134 90, 224 72" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
          </svg>

          <div className="relative z-10 max-w-[68%] space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/85 tabular-nums">
              28-DAY STRENGTH • LEVEL {strLevel}
            </p>
            <h3 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight text-white tabular-nums">
              DAY {strDay} • {strName}
            </h3>
            <p className="text-xs font-medium text-white/90 truncate">
              {strLevelName}
            </p>
          </div>

          <div className="relative z-10 space-y-3 pt-3">
            <div className="max-w-[60%] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/95 tabular-nums">
                <span>{safeStrCompleted}/28</span>
                <span>{strPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${strPct}%` }}
                />
              </div>
            </div>

            <Link
              to="/strength"
              className="w-full h-11 rounded-full bg-white hover:bg-white/95 text-[#0F172A] font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-[0.98]"
            >
              <span>START DAY {strDay}</span>
              <ArrowRight size={15} strokeWidth={2.4} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
