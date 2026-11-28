/**
 * Pure calculation & formatting helpers for the Freestanding Handstand Hold stopwatch and PB graph.
 */

export function formatHoldTenths(durationMs) {
  const safeMs = Math.max(0, Number(durationMs) || 0);
  const totalTenths = Math.floor(safeMs / 100);
  const seconds = totalTenths / 10;
  const fixed = seconds.toFixed(1);
  return seconds < 10 ? `0${fixed}s` : `${fixed}s`;
}

export function getHoldDurationSec(hold) {
  if (!hold) return 0;
  if (typeof hold.duration_sec === 'number' && !Number.isNaN(hold.duration_sec)) {
    return hold.duration_sec;
  }
  if (typeof hold.duration_ms === 'number' && !Number.isNaN(hold.duration_ms)) {
    return Number((hold.duration_ms / 1000).toFixed(1));
  }
  return 0;
}

export function computeHoldStats(holds = []) {
  const list = Array.isArray(holds) ? holds : [];
  if (list.length === 0) {
    return {
      allTimePbSec: 0,
      recentAvgSec: 0,
      totalLogged: 0,
    };
  }

  const ordered = [...list].sort(
    (a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)
  );
  const durations = ordered.map(getHoldDurationSec);
  const allTimePbSec = Number(Math.max(...durations).toFixed(1));

  const recentSlice = durations.slice(-5);
  const recentAvgSec = Number(
    (recentSlice.reduce((sum, v) => sum + v, 0) / recentSlice.length).toFixed(1)
  );

  return {
    allTimePbSec,
    recentAvgSec,
    totalLogged: ordered.length,
  };
}

export function isNewPersonalBest(candidateSec, existingHolds = []) {
  const value = Number(candidateSec) || 0;
  if (value <= 0) return false;
  const { allTimePbSec } = computeHoldStats(existingHolds);
  return value > allTimePbSec;
}

export function buildProgressChartData(holds = [], width = 320, height = 140) {
  const list = Array.isArray(holds) ? holds : [];
  const ordered = [...list]
    .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
    .slice(-20);

  const padLeft = 32;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 22;
  const plotW = Math.max(40, width - padLeft - padRight);
  const plotH = Math.max(40, height - padTop - padBottom);

  if (ordered.length === 0) {
    return {
      points: [],
      linePath: '',
      areaPath: '',
      yTicks: [
        { value: 60, y: padTop },
        { value: 30, y: padTop + plotH / 2 },
        { value: 0, y: padTop + plotH },
      ],
      maxY: 60,
    };
  }

  const rawMax = Math.max(...ordered.map(getHoldDurationSec), 5);
  const maxY = Math.max(10, Math.ceil((rawMax * 1.15) / 5) * 5);

  let runningBest = 0;
  const points = ordered.map((item, idx) => {
    const durationSec = getHoldDurationSec(item);
    const isPb = durationSec > runningBest;
    if (isPb) runningBest = durationSec;

    const x =
      ordered.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (ordered.length - 1)) * plotW;
    const y = padTop + plotH - (Math.min(maxY, durationSec) / maxY) * plotH;

    return {
      id: item.id || `pt-${idx}`,
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      durationSec,
      date: item.logged_date || '',
      isPb,
    };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const baselineY = padTop + plotH;
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
      : '';

  const yTicks = [
    { value: maxY, y: padTop },
    { value: Math.round(maxY / 2), y: Number((padTop + plotH / 2).toFixed(1)) },
    { value: 0, y: baselineY },
  ];

  return {
    points,
    linePath,
    areaPath,
    yTicks,
    maxY,
  };
}
