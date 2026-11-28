function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildAthletesCsv(athletes = []) {
  const headers = [
    'Name',
    'Email',
    'Joined Date',
    'Phase',
    'Unlocked Day',
    'Streak (days)',
    'Completed Workouts',
    'Best Hold PB (s)',
    'Latest Wrist Comfort',
    'Latest Difficulty',
    'Screening Flag',
  ];

  const rows = athletes.map((a) => [
    a.fullName,
    a.email,
    a.joinedDate,
    a.currentPhase,
    a.currentDay,
    a.currentStreak,
    a.completedWorkoutsCount,
    a.bestHoldSec,
    a.latestWristComfort || 'N/A',
    a.latestDifficulty || 'N/A',
    a.screeningFlag ? 'Yes' : 'No',
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadAthletesCsv(athletes = []) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const csv = buildAthletesCsv(athletes);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const datePart = new Date().toISOString().split('T')[0];

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `handstand-athletes-${datePart}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
