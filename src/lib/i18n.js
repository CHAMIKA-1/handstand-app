/**
 * Lightweight EN / සිංහල (Sinhala) i18n dictionary for 6 Month Handstand & Strength PWA.
 * Technical exercise names remain clear in English, paired with concise Sinhala cues when `si` is active.
 */

export const SUPPORTED_LANGUAGES = [
  { id: 'en', shortLabel: 'EN', label: 'English' },
  { id: 'si', shortLabel: 'සිං', label: 'සිංහල' },
];

const LANG_STORAGE_KEY = 'handstand_lang_v1';

export function getStoredLanguage() {
  if (typeof window === 'undefined' || !window.localStorage) return 'en';
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    return val === 'si' ? 'si' : 'en';
  } catch {
    return 'en';
  }
}

export function setStoredLanguage(lang) {
  const safe = lang === 'si' ? 'si' : 'en';
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, safe);
    } catch {
      // Ignore storage quota errors
    }
  }
  return safe;
}

export const TRANSLATIONS = {
  en: {
    // Bottom Navigation Tabs
    'nav.workout': 'Workout',
    'nav.roadmap': 'Roadmap',
    'nav.health': 'Health',
    'nav.strength': 'Strength',
    'nav.profile': 'Profile',

    // Header & Greeting
    'greeting.morning': 'Good Morning',
    'greeting.afternoon': 'Good Afternoon',
    'greeting.evening': 'Good Evening',
    'greeting.thisWeek': 'This Week',
    'greeting.daysActive': '{count}/7 days active',
    'greeting.leaderboard': 'Leaderboard',
    'greeting.freezeReady': '{count} Freeze Ready',
    'greeting.freezeProtected': 'Protected Today',
    'greeting.freezeUsed': '0 Freezes Left',

    // Workout & Strength Primary CTAs
    'workout.trainingPlan': 'Training Plan',
    'workout.freestandingHold': 'Freestanding Hold',
    'workout.todaysWorkout': "Today's Workout",
    'workout.sixMonthProgress': '6-Month Progress',
    'workout.startDayWorkout': 'Start Day {day} Workout',
    'workout.startDayTest': 'Start Day {day} Workout / Test',
    'workout.startWorkout': 'Start Workout',
    'workout.completeSet': 'Complete Set',
    'workout.focusMode': 'Focus Mode',
    'workout.restTimer': 'Rest Timer',
    'workout.expressMode': '10-Min Express',
    'workout.expressSub': 'Busy day? Protect your streak & earn +50 XP',
    'workout.launchStopwatch': 'Launch Freestanding Hold Stopwatch',
    'workout.progressionPath': '26-Week Progression Path',
    'workout.wristSafetyLabel': 'Wrist Safety:',
    'workout.wristSafetyText': 'Warm up wrists thoroughly; stop immediately on sharp joint pain.',
    'workout.placementPrompt': 'Already experienced with wall handstands?',
    'workout.placementLink': 'Placement Test →',
    'workout.completeRestDay': 'Complete Rest Day {day} & Unlock Day {next}',
    'workout.completeFinalDay': 'Complete Final Day {day}',
    'workout.completingRest': 'Completing Rest Day...',

    // Strength Module
    'strength.eyebrow': '4-Day Cycle & Daily Habits',
    'strength.title': 'Strength & Daily Routine',
    'strength.tabStrength': 'Strength',
    'strength.tabRoutine': 'Daily Routine',
    'strength.tabBulk': 'Bulk Progress',
    'strength.bodyRecovery': 'Body Recovery',
    'strength.completeWorkout': "Complete Today's Workout",
    'strength.customizeRoutine': 'Customize Routine',
    'strength.logWeight': 'Log Body Weight (kg)',

    // Quick Tour Modal (3 Steps)
    'tour.skip': 'Skip',
    'tour.back': 'Back',
    'tour.next': 'Next',
    'tour.startTraining': 'Start Training',
    'tour.step1.eyebrow': 'Step 1 of 3 • Workout Tab',
    'tour.step1.title': '6-Month Handstand Progression',
    'tour.step1.desc':
      'Follow a structured Day 1 → Day 182 sequential unlock path across 6 training phases. Complete today’s session to unlock tomorrow—and safely replay any completed day anytime without losing progress.',
    'tour.step1.b1': 'Sequential unlock keeps form & wrist strength progressing safely',
    'tour.step1.b2': 'Built-in Freestanding Hold stopwatch tracks your Personal Best curve',
    'tour.step2.eyebrow': 'Step 2 of 3 • Strength Tab',
    'tour.step2.title': '4-Day Strength & Daily Routine',
    'tour.step2.desc':
      'Pair your handstand skills with a 4-day Dumbbell & Bodyweight strength cycle (Push, Pull, Legs & Core, Rest Day), a customizable Daily Routine timeline, and a Bulk Weight progress tracker.',
    'tour.step2.b1': 'Completion-based cycle—missed days never skip a muscle group',
    'tour.step2.b2': 'Customize your Daily Routine by adding personal habits anytime',
    'tour.step3.eyebrow': 'Step 3 of 3 • Smart Coaching',
    'tour.step3.title': 'Live Animations, Timers & Cloud Sync',
    'tour.step3.desc':
      'Every single exercise includes a smooth 2D form animation with Play/Pause and 0.5x Slow-Mo, interactive Hold & Rest timers with Voice Coach and haptics, progressive overload hints, and automatic Cloud Sync.',
    'tour.step3.b1': 'Tap any set checkbox to auto-start your glowing circular Rest Timer',
    'tour.step3.b2': 'Works offline and syncs automatically when back online',

    // Help & Safety Modal
    'help.title': 'Help & Safety Center',
    'help.subtitle': 'App cheat sheet, wrist safety & install guide',
    'help.replayTour': 'Replay 3-Step Quick Tour',
    'help.cheatSheet': 'Tab-by-Tab Cheat Sheet',
    'help.tab.workout': 'Your sequential Day 1–182 Handstand program, 10-Min Express & Freestanding Hold stopwatch.',
    'help.tab.roadmap': '6-phase milestone map showing completed days, benchmarks, and check-ins.',
    'help.tab.health': 'Muscle Recovery Map, BMI/BMR telemetry, 26-week consistency heatmap & wrist logs.',
    'help.tab.strength': '4-Day Strength Cycle, customizable Daily Routine timeline, and Bulk Weight tracker.',
    'help.tab.profile': 'Avatar & photo crop, XP Rank, Leaderboard, achievements, language, themes & reset.',
    'help.safetyTitle': 'Wrist & Shoulder Safety',
    'help.safety1': 'Always spend 3–5 minutes warming up wrist circles, leans, and scapular pushes before inverting.',
    'help.safety2': 'Stop immediately if you feel sharp joint pinching—mild forearm muscle fatigue is normal, sharp wrist pain is not.',
    'help.safety3': 'Respect Day 4 Rest Days so wrist & shoulder tendons adapt stronger each week.',
    'help.pwaTitle': 'Install as Phone App (PWA)',
    'help.pwaAndroid': 'Tap the Install banner or open browser menu → Add to Home screen.',
    'help.pwaIos': 'Tap the Share icon in Safari’s bottom bar, then select Add to Home Screen.',
    'help.close': 'Close Guide',

    // Wrist Readiness Check
    'wrist.eyebrow': 'Handstand Safety Check',
    'wrist.question': 'How do your wrists feel today?',
    'wrist.badgeLabel': 'Wrists',
    'wrist.checkLabel': 'Check Wrists',
    'wrist.fresh': 'Fresh',
    'wrist.freshDesc': 'Zero discomfort — ready for full handstand work.',
    'wrist.tight': 'Tight',
    'wrist.tightDesc': 'A little stiff — add a quick 60s guided wrist warm-up pulse.',
    'wrist.sore': 'Sore',
    'wrist.soreDesc': 'Tender joints — use fists/parallettes or swap to gentle mobility.',
    'wrist.tightTitle': 'Recommended: 60s Wrist Pulse Warm-Up',
    'wrist.tightTip': 'Spend 60 seconds doing slow wrist circles, gentle palm leans, and finger pulses before loading your hands.',
    'wrist.soreTitle': 'Protect Your Wrists Today',
    'wrist.soreTip': 'Switch floor holds to fists or parallettes (neutral wrist angle) or focus on gentle mobility only. Stop immediately on sharp joint pain.',
    'wrist.timerWarmup': '60s Wrist Warm-Up',
    'wrist.timerMobility': '60s Gentle Mobility',
    'wrist.do60s': 'Do 60s',
    'wrist.pause': 'Pause',
    'wrist.again': 'Again',
    'wrist.complete': 'Complete!',
    'wrist.restToday': 'Rest Today',
    'wrist.startWorkout': 'Start Workout →',
    'wrist.proceedCarefully': 'Proceed Carefully',
    'wrist.continueWorkout': 'Continue to Workout',

    // Profile Settings
    'settings.language': 'App Language',
    'settings.languageDesc': 'Instant 1-tap switch between English & සිංහල',
    'settings.accentTheme': 'Neon Accent Theme',
    'settings.soundTitle': 'Timer Sound Effects',
    'settings.soundDesc': '3-2-1 beeps & finish chimes',
    'settings.hapticsTitle': 'Vibration / Haptics',
    'settings.hapticsDesc': 'Tactile pulse on set checks & unlocks',
    'settings.voiceTitle': 'Hands-Free Voice Coach',
    'settings.voiceDesc': 'Spoken countdowns, halfway & rest cues',
    'settings.voiceUnsupported': 'Not supported on this browser',
    'settings.test': 'Test',
    'settings.helpTour': 'Help & Quick Tour',
    'settings.exportJson': 'Export Progress (JSON)',
    'settings.on': 'ON',
    'settings.off': 'OFF',

    // Athlete XP & Rank
    'rank.title': 'Athlete Rank & XP',
    'rank.level': 'Level {level}',
    'rank.nextRank': '{xp} XP to {rank}',
    'rank.maxRank': 'Maximum Rank Achieved!',
    'rank.roadmap': 'Rank Ladder',

    // Community Leaderboard
    'leaderboard.title': 'Community Leaderboard',
    'leaderboard.subtitle': 'Compete by XP, Streak & Best Hold',
    'leaderboard.joinTitle': 'Join Community Leaderboard',
    'leaderboard.joinDesc': 'Opt in to share your display name, avatar, XP, streak & hold PR. Emails are never shared.',
    'leaderboard.tabXp': 'Top XP',
    'leaderboard.tabStreak': 'Top Streaks',
    'leaderboard.tabHold': 'Longest Hold',
    'leaderboard.you': 'You',
    'leaderboard.emptyTitle': 'Be the #1 athlete on the board!',
    'leaderboard.emptyDesc': 'Toggle "Join Community Leaderboard" above to claim the first spot and inspire other athletes.',
    'leaderboard.loading': 'Loading leaderboard...',
    'leaderboard.close': 'Close',

    // Express Mode & Streak Freeze
    'express.title': '10-Min Busy Day Express',
    'express.subtitle': 'Quick streak-saver circuit • +50 XP',
    'express.start': 'Start Circuit',
    'express.finish': 'Complete Express (+50 XP)',
    'express.note': 'Protects your streak & lights up today’s week dot without skipping your locked Day X.',
    'freeze.title': 'Weekly Streak Freeze',
    'freeze.modalTitle': 'Protect Today’s Streak?',
    'freeze.modalDesc': 'Resting, traveling, or feeling unwell? Activate your Weekly Streak Freeze to protect your {streak}d streak for today. Refreshes to 1 free freeze every Monday.',
    'freeze.activate': 'Activate Freeze for Today',
    'freeze.alreadyActive': 'Today’s Streak is Protected',
    'freeze.noneLeft': 'Used this week — refreshes Monday',
    'freeze.cancel': 'Cancel',

    // V4: Form-Check Alignment Camera
    'v4.formCam': 'Form Check Cam',
    'v4.formCamTitle': 'Form-Check Alignment Cam',
    'v4.formCamSub': 'Plumb-line laser grid • 15s clip • Instant slow-mo',
    'v4.gridOn': 'Grid On',
    'v4.gridOff': 'Grid Off',
    'v4.flipCam': 'Flip',
    'v4.selfTimer': 'Timer',
    'v4.startRecord': 'Start Recording',
    'v4.stopRecord': 'Stop Recording',
    'v4.recordAgain': 'Record Again',
    'v4.downloadClip': 'Download Clip',
    'v4.playbackSpeed': 'Slow-Mo Speed',
    'v4.camUnavailable': 'Camera Access Unavailable',

    // V4: Visual Handstand Skill Tree
    'v4.skillTree': 'Skill Tree',
    'v4.weekPlan': '26-Week Plan',
    'v4.skillTreeTitle': 'Handstand Skill Tree',
    'v4.skillTreeSub': '9 progressive milestones synced to your live training & hold PR',
    'v4.statusUnlocked': 'Unlocked',
    'v4.statusInProgress': 'In Progress',
    'v4.statusLocked': 'Locked',
    'v4.requirement': 'Unlock Requirement',
    'v4.keyDrills': 'Key Drills',

    // V4: Private Before/After Progress Vault
    'v4.vaultTitle': 'Progress Vault (Private)',
    'v4.vaultBadge': '100% Private • Stored Only on Your Device',
    'v4.vaultSub': 'Compare Before & After transformation photos locally via IndexedDB',
    'v4.vaultAddPhoto': 'Add Progress Photo',
    'v4.vaultCompare': 'Before & After Slider',
    'v4.vaultGallery': 'My Vault Photos',
    'v4.vaultBefore': 'Before',
    'v4.vaultAfter': 'After',
    'v4.vaultDragHint': 'Drag glowing divider left or right to compare',
    'v4.vaultEmptyTitle': 'Your Private Vault is Empty',
    'v4.vaultEmptyDesc': 'Add your Day 1 photo now—compressed locally and never uploaded to any server.',

    // V4: Monthly Fitness Wrapped
    'v4.wrappedTitle': 'Fitness Wrapped',
    'v4.wrappedSub': 'Your monthly consistency, tonnage & handstand recap',
    'v4.wrappedShare': 'Share Wrapped Card',
    'v4.wrappedConsistency': 'Consistency',
    'v4.wrappedTonnage': 'Iron Volume',
    'v4.wrappedGravity': 'Gravity Defied',
    'v4.wrappedSummary': 'Athlete Summary',

    // V4: Guided Breathing & Cooldown Visualizer
    'v4.breatheBtn': 'Breathe & Recover',
    'v4.breatheTitle': 'Guided Breathing & Cooldown',
    'v4.breatheSub': 'Calm your nervous system & lower heart rate',
    'v4.boxMode': 'Box Breathing (4-4-4-4)',
    'v4.relaxMode': 'Post-Workout Relax (4-7-8)',
    'v4.inhale': 'Inhale',
    'v4.hold': 'Hold',
    'v4.exhale': 'Exhale',
    'v4.sessionVolume': 'Session Volume',
  },
  si: {
    // Bottom Navigation Tabs
    'nav.workout': 'ව්‍යායාම',
    'nav.roadmap': 'සැලැස්ම',
    'nav.health': 'සෞඛ්‍යය',
    'nav.strength': 'ශක්තිය',
    'nav.profile': 'ගිණුම',

    // Header & Greeting
    'greeting.morning': 'සුභ උදෑසනක්',
    'greeting.afternoon': 'සුභ දහවලක්',
    'greeting.evening': 'සුභ සැන්දෑවක්',
    'greeting.thisWeek': 'මෙම සතිය',
    'greeting.daysActive': 'දින {count}/7 සක්‍රීයයි',
    'greeting.leaderboard': 'ප්‍රමුඛ පුවරුව',
    'greeting.freezeReady': 'ආරක්ෂාව {count}',
    'greeting.freezeProtected': 'අද ආරක්ෂිතයි',
    'greeting.freezeUsed': 'ආරක්ෂාව 0',

    // Workout & Strength Primary CTAs
    'workout.trainingPlan': 'පුහුණු සැලැස්ම',
    'workout.freestandingHold': 'නිදහස් සමබරතාව',
    'workout.todaysWorkout': 'අද දින ව්‍යායාමය',
    'workout.sixMonthProgress': 'මාස 6 ප්‍රගතිය',
    'workout.startDayWorkout': 'දින {day} ව්‍යායාමය අරඹන්න',
    'workout.startDayTest': 'දින {day} පරීක්ෂණය අරඹන්න',
    'workout.startWorkout': 'ව්‍යායාමය අරඹන්න',
    'workout.completeSet': 'සෙට් සම්පූර්ණයි',
    'workout.focusMode': 'අවධාන ප්‍රකාරය',
    'workout.restTimer': 'විවේක ටයිමරය',
    'workout.expressMode': 'මිනිත්තු 10 කෙටි ව්‍යායාමය',
    'workout.expressSub': 'කාර්යබහුලද? Streak රැකගෙන +50 XP ලබාගන්න',
    'workout.launchStopwatch': 'නිදහස් Handstand ටයිමරය අරඹන්න',
    'workout.progressionPath': 'සති 26 ප්‍රගති මාර්ගය',
    'workout.wristSafetyLabel': 'මැණික් කටු ආරක්ෂාව:',
    'workout.wristSafetyText': 'ව්‍යායාමයට පෙර මැණික් කටු හොඳින් උණුසුම් කරන්න; තියුණු වේදනාවක් ආවොත් වහා නවත්වන්න.',
    'workout.placementPrompt': 'Wall Handstand පිළිබඳ පෙර පළපුරුද්ද තිබේද?',
    'workout.placementLink': 'මට්ටම් පරීක්ෂණය →',
    'workout.completeRestDay': 'දින {day} විවේකය අවසන් කර දින {next} විවෘත කරන්න',
    'workout.completeFinalDay': 'අවසාන දින {day} සම්පූර්ණ කරන්න',
    'workout.completingRest': 'සුරකිමින් පවතී...',

    // Strength Module
    'strength.eyebrow': 'දින 4 චක්‍රය සහ දෛනික පුරුදු',
    'strength.title': 'ශක්ති පුහුණුව සහ දින චර්යාව',
    'strength.tabStrength': 'ශක්තිය',
    'strength.tabRoutine': 'දින චර්යාව',
    'strength.tabBulk': 'බර ප්‍රගතිය',
    'strength.bodyRecovery': 'මාංශපේශි සුවවීම',
    'strength.completeWorkout': 'අද ශක්ති පුහුණුව සම්පූර්ණයි',
    'strength.customizeRoutine': 'චර්යාව සකසන්න',
    'strength.logWeight': 'ශරීර බර සටහන් කරන්න (kg)',

    // Quick Tour Modal (3 Steps)
    'tour.skip': 'මඟහරින්න',
    'tour.back': 'ආපසු',
    'tour.next': 'ඊළඟ',
    'tour.startTraining': 'පුහුණුව අරඹන්න',
    'tour.step1.eyebrow': 'පියවර 1/3 • ව්‍යායාම පිටුව',
    'tour.step1.title': 'මාස 6 Handstand පුහුණු මාර්ගය',
    'tour.step1.desc':
      'දින 1 සිට දින 182 දක්වා අදියර 6 කින් පිළිවෙළට ඉදිරියට යන්න. අද ව්‍යායාමය අවසන් කළ විට හෙට දිනය විවෘත වේ—පෙර දින නැවත පුහුණු වීමටද පුළුවන.',
    'tour.step1.b1': 'පිළිවෙළට දින විවෘත වීම නිසා මැණික් කටු සහ ඉරියව් ආරක්ෂිතව දියුණු වේ',
    'tour.step1.b2': 'නිදහස් Handstand ටයිමරය මගින් ඔබේ හොඳම කාලය සටහන් කරයි',
    'tour.step2.eyebrow': 'පියවර 2/3 • ශක්ති පිටුව',
    'tour.step2.title': 'දින 4 ශක්ති චක්‍රය සහ දින චර්යාව',
    'tour.step2.desc':
      'Handstand පුහුණුව සමඟ Dumbbell සහ Bodyweight දින 4 ශක්ති චක්‍රය (Push, Pull, Legs & Core, Rest), දෛනික පුරුදු සටහන සහ බර ප්‍රගතිය එකම තැනකින් පාලනය කරන්න.',
    'tour.step2.b1': 'දිනයක් මඟහැරුණත් කිසිදු මාංශපේශි කොටසක් මඟනොහැරේ',
    'tour.step2.b2': 'ඔබේ දින චර්යාවට පුද්ගලික පුරුදු ඕනෑම වෙලාවක එකතු කරගත හැක',
    'tour.step3.eyebrow': 'පියවර 3/3 • ස්මාර්ට් පුහුණුකරු',
    'tour.step3.title': 'සජීවී ඇනිමේෂන්, ටයිමර් සහ Cloud Sync',
    'tour.step3.desc':
      'සෑම ව්‍යායාමයකටම 2D ඇනිමේෂන් (Play/Pause සහ 0.5x Slow-Mo), හඬ පුහුණුකරු (Voice Coach) සහිත Hold/Rest ටයිමර් සහ ස්වයංක්‍රීය Cloud Sync ඇතුළත් වේ.',
    'tour.step3.b1': 'සෙට් එකක් සලකුණු කළ වහාම විවේක ටයිමරය ස්වයංක්‍රීයව ඇරඹේ',
    'tour.step3.b2': 'අන්තර්ජාලය නැති විටදීත් වැඩ කරන අතර සම්බන්ධ වූ විට ස්වයංක්‍රීයව Sync වේ',

    // Help & Safety Modal
    'help.title': 'උදව් සහ ආරක්ෂක මධ්‍යස්ථානය',
    'help.subtitle': 'යෙදුම් මාර්ගෝපදේශය, ආරක්ෂාව සහ ස්ථාපන උපදෙස්',
    'help.replayTour': 'පියවර 3 මාර්ගෝපදේශය නැවත බලන්න',
    'help.cheatSheet': 'පිටු හැඳින්වීම',
    'help.tab.workout': 'දින 1–182 Handstand වැඩසටහන, මිනිත්තු 10 කෙටි ව්‍යායාමය සහ නිදහස් ටයිමරය.',
    'help.tab.roadmap': 'අදියර 6 ප්‍රගති සිතියම, සම්පූර්ණ කළ දින සහ පරීක්ෂණ ප්‍රතිඵල.',
    'help.tab.health': 'මාංශපේශි සුවවීමේ සිතියම, BMI/BMR, සති 26 Heatmap සහ මැණික් කටු සටහන්.',
    'help.tab.strength': 'දින 4 ශක්ති චක්‍රය, දින චර්යාව සහ බර ප්‍රගති සටහන.',
    'help.tab.profile': 'පැතිකඩ ඡායාරූපය, XP මට්ටම, ප්‍රමුඛ පුවරුව, භාෂාව, තේමා වර්ණ සහ Reset.',
    'help.safetyTitle': 'මැණික් කටු සහ උරහිස් ආරක්ෂාව',
    'help.safety1': 'Handstand පුහුණුවට පෙර සෑම විටම මිනිත්තු 3–5ක් මැණික් කටු හා උරහිස් උණුසුම් කරන්න.',
    'help.safety2': 'සන්ධි තුළ තියුණු වේදනාවක් දැනේ නම් වහාම නවත්වන්න—විවේක ගැනීම ඉතා වැදගත්ය.',
    'help.safety3': 'මාංශපේශි හා සන්ධි ශක්තිමත් වීමට දින 4 විවේක දිනය නිසි පරිදි පිළිපදින්න.',
    'help.pwaTitle': 'දුරකථන ඇප් එකක් ලෙස ස්ථාපනය (PWA)',
    'help.pwaAndroid': 'Install බැනරය ඔබන්න හෝ බ්‍රවුසර් මෙනුව → Add to Home screen තෝරන්න.',
    'help.pwaIos': 'Safari පහළ Share අයිකනය ඔබා "Add to Home Screen" තෝරන්න.',
    'help.close': 'වසන්න',

    // Wrist Readiness Check
    'wrist.eyebrow': 'Handstand ආරක්ෂක පරීක්ෂාව',
    'wrist.question': 'අද ඔබේ මැණික් කටු තත්ත්වය කෙසේද?',
    'wrist.badgeLabel': 'මැණික් කටු',
    'wrist.checkLabel': 'මැණික් කටු පරීක්ෂාව',
    'wrist.fresh': 'සුවපහසුයි (Fresh)',
    'wrist.freshDesc': 'වේදනාවක් නැත — සම්පූර්ණ Handstand පුහුණුවට සූදානම්.',
    'wrist.tight': 'තද ගතියක් (Tight)',
    'wrist.tightDesc': 'මදක් තදයි — තත්පර 60 උණුසුම් ව්‍යායාමයක් එකතු කරන්න.',
    'wrist.sore': 'වේදනාවක් (Sore)',
    'wrist.soreDesc': 'සන්ධි සංවේදීයි — මිට මෙළවා (fists/parallettes) හෝ සැහැල්ලු චලන පමණක් කරන්න.',
    'wrist.tightTitle': 'නිර්දේශය: තත්පර 60 මැණික් කටු උණුසුම් කිරීම',
    'wrist.tightTip': 'බර යෙදීමට පෙර සෙමෙන් මැණික් කටු කරකැවීම සහ ඇඟිලි තද කිරීම් තත්පර 60ක් කරන්න.',
    'wrist.soreTitle': 'අද මැණික් කටු ආරක්ෂා කරගන්න',
    'wrist.soreTip': 'මිට මෙළවා (fists/parallettes) ව්‍යායාම කරන්න හෝ සැහැල්ලු stretching පමණක් කරන්න. තියුණු වේදනාවක් ආවොත් වහා නවත්වන්න.',
    'wrist.timerWarmup': 'තත්පර 60 උණුසුම් කිරීම',
    'wrist.timerMobility': 'තත්පර 60 සැහැල්ලු චලන',
    'wrist.do60s': '60s අරඹන්න',
    'wrist.pause': 'විරාමය',
    'wrist.again': 'නැවත',
    'wrist.complete': 'සම්පූර්ණයි!',
    'wrist.restToday': 'අද විවේක ගන්න',
    'wrist.startWorkout': 'ව්‍යායාමය අරඹන්න →',
    'wrist.proceedCarefully': 'ප්‍රවේශමෙන් ඉදිරියට',
    'wrist.continueWorkout': 'ව්‍යායාමයට යන්න',

    // Profile Settings
    'settings.language': 'යෙදුම් භාෂාව',
    'settings.languageDesc': 'English සහ සිංහල අතර එක ක්ලික් එකකින් මාරු වන්න',
    'settings.accentTheme': 'නියොන් තේමා වර්ණය',
    'settings.soundTitle': 'ටයිමර් ශබ්ද',
    'settings.soundDesc': '3-2-1 බීප් සහ අවසන් ශබ්ද',
    'settings.hapticsTitle': 'කම්පන සංඥා (Haptics)',
    'settings.hapticsDesc': 'සෙට් සලකුණු කිරීමේදී මෘදු කම්පනය',
    'settings.voiceTitle': 'හඬ පුහුණුකරු (Voice Coach)',
    'settings.voiceDesc': 'ගණන් කිරීම, අඩක් අවසන් සහ විවේක හඬ උපදෙස්',
    'settings.voiceUnsupported': 'මෙම බ්‍රවුසරයේ සහය නොදක්වයි',
    'settings.test': 'පරීක්ෂා',
    'settings.helpTour': 'උදව් සහ මාර්ගෝපදේශය',
    'settings.exportJson': 'ප්‍රගතිය බාගන්න (JSON)',
    'settings.on': 'සක්‍රීයයි',
    'settings.off': 'අක්‍රීයයි',

    // Athlete XP & Rank
    'rank.title': 'ක්‍රීඩක ශ්‍රේණිය සහ XP',
    'rank.level': 'මට්ටම {level}',
    'rank.nextRank': '{rank} වෙත තව {xp} XP',
    'rank.maxRank': 'ඉහළම ශ්‍රේණියට ළඟා විය!',
    'rank.roadmap': 'ශ්‍රේණි මාර්ගය',

    // Community Leaderboard
    'leaderboard.title': 'ප්‍රජා ප්‍රමුඛ පුවරුව',
    'leaderboard.subtitle': 'XP, Streak සහ හොඳම Hold අනුව ශ්‍රේණිගත කිරීම',
    'leaderboard.joinTitle': 'ප්‍රමුඛ පුවරුවට එක්වන්න',
    'leaderboard.joinDesc': 'ඔබේ නම, ඡායාරූපය, XP, Streak සහ හොඳම Hold කාලය පමණක් පෙන්වයි. Email කිසිදා පෙන්වන්නේ නැත.',
    'leaderboard.tabXp': 'ඉහළම XP',
    'leaderboard.tabStreak': 'දිගුම Streak',
    'leaderboard.tabHold': 'දිගුම Hold',
    'leaderboard.you': 'ඔබ',
    'leaderboard.emptyTitle': 'ප්‍රමුඛ පුවරුවේ #1 ක්‍රීඩකයා වන්න!',
    'leaderboard.emptyDesc': 'ඉහත "ප්‍රමුඛ පුවරුවට එක්වන්න" සක්‍රීය කර පළමු ස්ථානය හිමිකර ගන්න.',
    'leaderboard.loading': 'පූරණය වෙමින් පවතී...',
    'leaderboard.close': 'වසන්න',

    // Express Mode & Streak Freeze
    'express.title': 'මිනිත්තු 10 කෙටි ව්‍යායාමය',
    'express.subtitle': 'කාර්යබහුල දින සඳහා Streak රැකගන්න • +50 XP',
    'express.start': 'අරඹන්න',
    'express.finish': 'කෙටි ව්‍යායාමය සම්පූර්ණයි (+50 XP)',
    'express.note': 'ඔබේ දින X අනුපිළිවෙළ මඟනොහැර අද දින Streak එක ආරක්ෂා කර +50 XP ලබා දෙයි.',
    'freeze.title': 'සතිපතා Streak ආරක්ෂාව',
    'freeze.modalTitle': 'අද Streak එක ආරක්ෂා කරන්නද?',
    'freeze.modalDesc': 'විවේක ගන්නා හෝ අසනීප දිනයක්ද? ඔබේ දින {streak} Streak එක නොකැඩී රැකගැනීමට Streak Freeze සක්‍රීය කරන්න. සෑම සඳුදාම නව ආරක්ෂාවක් ලැබේ.',
    'freeze.activate': 'අදට Freeze සක්‍රීය කරන්න',
    'freeze.alreadyActive': 'අද Streak එක ආරක්ෂිතයි',
    'freeze.noneLeft': 'මෙම සතියේ භාවිතා කර ඇත — සඳුදා අලුත් වේ',
    'freeze.cancel': 'අවලංගු කරන්න',

    // V4: Form-Check Alignment Camera
    'v4.formCam': 'ඉරියව් කැමරාව',
    'v4.formCamTitle': 'ඉරියව් පරීක්ෂා කැමරාව',
    'v4.formCamSub': 'සමබර රේඛා ජාලය • 15s වීඩියෝ • Slow-Mo පරීක්ෂාව',
    'v4.gridOn': 'ජාලය සක්‍රීයයි',
    'v4.gridOff': 'ජාලය අක්‍රීයයි',
    'v4.flipCam': 'මාරු කරන්න',
    'v4.selfTimer': 'ටයිමරය',
    'v4.startRecord': 'පටිගත කිරීම අරඹන්න',
    'v4.stopRecord': 'නවත්වන්න',
    'v4.recordAgain': 'නැවත පටිගත කරන්න',
    'v4.downloadClip': 'වීඩියෝව බාගන්න',
    'v4.playbackSpeed': 'Slow-Mo වේගය',
    'v4.camUnavailable': 'කැමරා අවසරය නොමැත',

    // V4: Visual Handstand Skill Tree
    'v4.skillTree': 'කුසලතා සිතියම',
    'v4.weekPlan': 'සති 26 සැලැස්ම',
    'v4.skillTreeTitle': 'Handstand කුසලතා ගස',
    'v4.skillTreeSub': 'ඔබේ සැබෑ ප්‍රගතිය අනුව විවෘත වන අදියර 9',
    'v4.statusUnlocked': 'විවෘතයි',
    'v4.statusInProgress': 'පුහුණුවෙමින්',
    'v4.statusLocked': 'අගුලු දමා ඇත',
    'v4.requirement': 'විවෘත වීමේ සුදුසුකම',
    'v4.keyDrills': 'ප්‍රධාන අභ්‍යාස',

    // V4: Private Before/After Progress Vault
    'v4.vaultTitle': 'පුද්ගලික ප්‍රගති ඡායාරූප',
    'v4.vaultBadge': '100% පුද්ගලිකයි • ඔබේ උපාංගයේ පමණයි',
    'v4.vaultSub': 'පෙර සහ පසු ශරීර වෙනස උපාංගය තුළම සසඳන්න',
    'v4.vaultAddPhoto': 'ඡායාරූපයක් එක් කරන්න',
    'v4.vaultCompare': 'පෙර සහ පසු සැසඳීම',
    'v4.vaultGallery': 'මගේ ඡායාරූප',
    'v4.vaultBefore': 'පෙර',
    'v4.vaultAfter': 'පසු',
    'v4.vaultDragHint': 'සැසඳීමට මැද රේඛාව දෙපසට අදින්න',
    'v4.vaultEmptyTitle': 'පුද්ගලික ගබඩාව හිස්ය',
    'v4.vaultEmptyDesc': 'දින 1 ඡායාරූපය එක් කරන්න—මෙය කිසිදා Server එකකට යවන්නේ නැත.',

    // V4: Monthly Fitness Wrapped
    'v4.wrappedTitle': 'මාසික සාරාංශය (Wrapped)',
    'v4.wrappedSub': 'ඔබේ මාසික පුහුණු, බර සහ Handstand වාර්තාව',
    'v4.wrappedShare': 'Wrapped කාඩ්පත බෙදාගන්න',
    'v4.wrappedConsistency': 'නිරන්තරභාවය',
    'v4.wrappedTonnage': 'එසවූ මුළු බර',
    'v4.wrappedGravity': 'Handstand ප්‍රගතිය',
    'v4.wrappedSummary': 'ක්‍රීඩක සාරාංශය',

    // V4: Guided Breathing & Cooldown Visualizer
    'v4.breatheBtn': 'හුස්ම ගැනීමේ විවේකය',
    'v4.breatheTitle': 'මාර්ගෝපදේශිත හුස්ම ගැනීම',
    'v4.breatheSub': 'මනස සන්සුන් කර හෘද ස්පන්දනය සමනය කරන්න',
    'v4.boxMode': 'Box හුස්ම ගැනීම (4-4-4-4)',
    'v4.relaxMode': 'ව්‍යායාම පසු සැහැල්ලුව (4-7-8)',
    'v4.inhale': 'හුස්ම ගන්න',
    'v4.hold': 'රඳවාගන්න',
    'v4.exhale': 'හුස්ම හෙළන්න',
    'v4.sessionVolume': 'මෙම සැසියේ මුළු බර',
  },
};

/**
 * Concise Sinhala form cues paired under clear English exercise names when `si` is active.
 */
export const EXERCISE_SINHALA_CUES = {
  wrist_prep: 'මැණික් කටු උණුසුම් කිරීම • ඇඟිලි පුළුල් කර සෙමෙන් ඉදිරියට බර දෙන්න',
  plank: 'Plank • උරහිස් ඉහළට තල්ලු කර උදරය තද කර ශරීරය කෙළින් තබන්න',
  hollow_hold: 'Hollow Hold • පහළ පිටුපස බිමට තද කර පාද සහ අත් කෙළින් තබන්න',
  wall_plank: 'Wall Plank • පාද බිත්තිය මත තබා උරහිස් ශක්තිමත්ව තල්ලු කරන්න',
  pike_hold: 'Pike Hold • උකුල උරහිස් වලට ඉහළින් තබා අත් කෙළින් තබන්න',
  shoulder_stretch: 'උරහිස් දිගු කිරීම • ගැඹුරින් හුස්ම ගෙන පපුව සෙමෙන් පහළට යවන්න',
  'push-ups': 'පුෂ්-අප් • පපුව පහළට ගෙන පාලනයෙන් ඉහළට තල්ලු කරන්න',
  'db-floor-press': 'බිම ඩම්බෙල් තල්ලු කිරීම • වැලමිටි බිම ස්පර්ශ කර ඉහළට තල්ලු කරන්න',
  'db-shoulder-press': 'උරහිස් තල්ලු කිරීම • උදරය තද කර ඩම්බෙල් හිසට ඉහළින් ඔසවන්න',
  'db-lateral-raises': 'පැති උරහිස් එසවීම • වැලමිටි මදක් නමා උරහිස් මට්ටමට ඔසවන්න',
  'chair-dips': 'පුටු ඩිප්ස් • වැලමිටි 90° දක්වා පහළට ගෙන ඉහළට තල්ලු කරන්න',
  'overhead-db-tricep-ext': 'ට්‍රයිසෙප් දිගු කිරීම • ඉහළ අත් ස්ථාවරව තබා හිස පිටුපසට නමන්න',
  'pull-ups': 'පුල්-අප් • පපුව බාර් එක දෙසට ඇද පාලනයෙන් පහළට බසින්න',
  'chin-ups': 'චින්-අප් • යටි අත ග්‍රහණයෙන් නිකට බාර් එකට ඉහළට ගන්න',
  'one-arm-db-row': 'එක් අත ඩම්බෙල් රෝ • පිටුපස කෙළින් තබා වැලමිට උකුල දෙසට අදින්න',
  'db-rear-delt-fly': 'පසු උරහිස් ෆ්ලයි • ඉදිරියට නැමී දෑත් දෙපසට විහිදුවන්න',
  'db-bicep-curls': 'බයිසෙප් කර්ල් • වැලමිටි ඉළ ඇට අසල තබා සෙමෙන් ඔසවන්න',
  'db-hammer-curls': 'හැමර් කර්ල් • මහපට ඇඟිලි ඉහළට සිටින සේ සමබරව ඔසවන්න',
  'db-goblet-squats': 'ගොබ්ලට් ස්කොට් • පපුව ළඟ ඩම්බෙල් තබා ගැඹුරට වාඩි වී නැගිටින්න',
  'bulgarian-split-squats': 'බල්ගේරියානු ස්ප්ලිට් ස්කොට් • පසුපස දණහිස පහළට ගෙන ඉදිරි විලුඹෙන් නැගිටින්න',
  'db-rdl': 'RDL • පිටුපස කෙළින් තබා උකුල පසුපසට යවමින් ඩම්බෙල් පහළට ගන්න',
  'single-leg-calf-raises': 'තනි පාද කෙණ්ඩ එසවීම • ඇඟිලි තුඩු මත ඉහළට එසවී සෙමෙන් පහළ දමන්න',
  'leg-raises': 'පාද එසවීම • පහළ පිටුපස බිමට තද කර පාද 90° දක්වා ඔසවන්න',
  'light-stretching': 'සැහැල්ලු ශරීර දිගු කිරීම • මැණික් කටු, උරහිස් සහ කකුල් ලිහිල් කරන්න',
  'rest-stretching': 'සැහැල්ලු ශරීර දිගු කිරීම • මැණික් කටු, උරහිස් සහ කකුල් ලිහිල් කරන්න',
};

export function translate(lang, key, params = null) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;
  if (params && typeof text === 'string') {
    Object.entries(params).forEach(([k, v]) => {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    });
  }
  return text;
}
