import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Loader2 } from 'lucide-react';
import phases from '../../data/phases.json';
import { DAYS_PER_STRENGTH_LEVEL } from '../strength/strengthData';
import { useLanguage } from '../i18n/LanguageContext';

/**
 * V8 Play Store Swipeable Challenge Hero Carousel:
 * - Card 1: 6-Month Handstand Challenge (/images/challenge-handstand.jpeg + Royal Blue gradient)
 * - Card 2: 6-Level Strength Challenge (/images/challenge-strength.jpeg + Slate-Blue gradient)
 */
export function TodayCard({
  dayInfo,
  completedCount = 0,
  strengthTodayPlan = null,
  onCompleteRestDay,
  onOpenRoadmap,
  isRestCompleting = false,
}) {
  const { t } = useLanguage();
  if (!dayInfo) return null;

  const phaseDef = phases.find((p) => p.phase === Number(dayInfo.phase)) || phases[0];
  const isRest = dayInfo.type === 'rest';
  const handstandPct = Math.min(100, Math.max(3, Math.round((completedCount / 182) * 100)));

  const strLevel = strengthTodayPlan?.level || 1;
  const strDay = strengthTodayPlan?.programDay || 1;
  const strDayInLevel = strengthTodayPlan?.dayInLevel || 1;
  const strName = String(strengthTodayPlan?.name || 'Push').toUpperCase();
  const strLevelName = strengthTodayPlan?.levelName || 'Iron Foundation';
  const strPct = Math.min(
    100,
    Math.max(4, Math.round((strDayInLevel / DAYS_PER_STRENGTH_LEVEL) * 100))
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
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#0D5BFF] hover:opacity-80 transition-opacity"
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
      <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-1">
        {/* CARD 1: 6-MONTH HANDSTAND CHALLENGE */}
        <div className="min-w-[88%] snap-start rounded-[24px] overflow-hidden relative min-h-[218px] flex flex-col justify-between p-5 text-white bg-[#0D5BFF] shadow-[0_6px_20px_rgba(13,91,255,0.16)]">
          <img
            src="/images/challenge-handstand.jpeg"
            alt="6-Month Handstand Challenge"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #0D5BFF 0%, rgba(13,91,255,0.88) 48%, rgba(13,91,255,0.18) 100%)',
            }}
          />

          <div className="relative z-10 max-w-[74%] space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              6-MONTH HANDSTAND
            </p>
            <h3 className="text-3xl font-extrabold tracking-tight leading-none text-white tabular-nums">
              DAY {dayInfo.day}
            </h3>
            <p className="text-xs font-medium text-white/90 truncate pt-0.5">
              Phase {dayInfo.phase}: {phaseDef?.name || 'Foundation'}
            </p>
          </div>

          <div className="relative z-10 space-y-3 pt-3">
            <div className="max-w-[66%] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/90 tabular-nums">
                <span>{completedCount}/182</span>
                <span>{handstandPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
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
                className="w-full h-11 rounded-full bg-white hover:bg-white/95 text-[#0D5BFF] font-bold text-sm flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] disabled:opacity-70"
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
                className="w-full h-11 rounded-full bg-white hover:bg-white/95 text-[#0D5BFF] font-bold text-sm flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
              >
                <span>START DAY {dayInfo.day}</span>
                <ArrowRight size={15} strokeWidth={2.4} />
              </Link>
            )}
          </div>
        </div>

        {/* CARD 2: 6-LEVEL STRENGTH CHALLENGE */}
        <div className="min-w-[88%] snap-start rounded-[24px] overflow-hidden relative min-h-[218px] flex flex-col justify-between p-5 text-white bg-[#1E3A5F] shadow-[0_6px_20px_rgba(30,58,95,0.16)]">
          <img
            src="/images/challenge-strength.jpeg"
            alt="6-Level Strength Challenge"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #1E3A5F 0%, rgba(30,58,95,0.88) 50%, rgba(30,58,95,0.22) 100%)',
            }}
          />

          <div className="relative z-10 max-w-[78%] space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80 tabular-nums">
              28-DAY STRENGTH • LEVEL {strLevel}
            </p>
            <h3 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight text-white tabular-nums">
              DAY {strDay} • {strName}
            </h3>
            <p className="text-xs font-medium text-white/85 truncate">
              {strLevelName}
            </p>
          </div>

          <div className="relative z-10 space-y-3 pt-3">
            <div className="max-w-[66%] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/90 tabular-nums">
                <span>{strDayInLevel}/28</span>
                <span>{strPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${strPct}%` }}
                />
              </div>
            </div>

            <Link
              to="/strength"
              className="w-full h-11 rounded-full bg-white hover:bg-white/95 text-[#1E3A5F] font-bold text-sm flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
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
