/**
 * Complete 51-Exercise Form Breakdown & Real-World Video Demo Registry:
 * - All 23 Handstand Curriculum Exercises
 * - All 24 V5 Full-Body Strength Exercises
 * - All 4 V5 Active Recovery & Mobility Drills
 * Includes crisp 3-step Setup / Execution / Avoid This Mistake breakdowns in EN & සිංහල
 * plus curated YouTube real-athlete form demonstration links (zero broken embeds).
 */

function ytSearch(query) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

const LEGACY_FORM_ALIASES = {
  'push-ups': 'decline_pushups',
  'db-floor-press': 'db_floor_press',
  'db-shoulder-press': 'db_overhead_press',
  'db-lateral-raises': 'single_arm_lateral_raise',
  'chair-dips': 'heavy_overhead_tricep_ext',
  'overhead-db-tricep-ext': 'heavy_overhead_tricep_ext',
  'pull-ups': 'pullups_chinups',
  'chin-ups': 'pullups_chinups',
  'one-arm-db-row': 'heavy_single_arm_row',
  'db-rear-delt-fly': 'single_arm_rear_delt_fly',
  'db-bicep-curls': 'alternating_bicep_curls',
  'db-hammer-curls': 'db_hammer_curls',
  'db-goblet-squats': 'heavy_goblet_squat',
  'bulgarian-split-squats': 'bulgarian_split_squat',
  'db-rdl': 'db_rdl',
  'single-leg-calf-raises': 'single_leg_weighted_calf_raise',
  'leg-raises': 'lying_hanging_leg_raises',
  'rest-stretching': 'hip_hamstring_mobility',
};

export const EXERCISE_VIDEO_DEMOS = {
  /* ===================== 23 HANDSTAND EXERCISES ===================== */
  wrist_prep: {
    category: 'handstand',
    youtubeQuery: 'handstand wrist warm up routine proper form calisthenics',
    en: {
      setup: 'Kneel in tabletop with palms flat, fingers spread wide, and elbows locked straight.',
      execution: 'Lean shoulders gently forward past wrists, pulse through finger pads, and circle smoothly both ways.',
      mistake: 'Bending elbows or forcing deep leans too fast when wrist joints feel cold or stiff.',
    },
    si: {
      setup: 'දණගසා අත්ල බිම තබා ඇඟිලි පුළුල් කර වැලමිටි කෙළින් තබන්න.',
      execution: 'උරහිස් සෙමෙන් මැණික් කටුවෙන් ඉදිරියට නමා ඇඟිලි තුඩු තද කර දෙපසට කරකවන්න.',
      mistake: 'වැලමිටි නැමීම හෝ උණුසුම් නොවී මැණික් කටුවට තද බරක් යෙදීමෙන් වළකින්න.',
    },
  },
  plank: {
    category: 'handstand',
    youtubeQuery: 'hollow body plank proper form handstand alignment',
    en: {
      setup: 'Stack shoulders directly over wrists (or elbows) with feet together and glutes squeezed.',
      execution: 'Push the floor away to protract shoulder blades and tuck tailbone into a rigid straight line.',
      mistake: 'Letting hips sag toward the mat or arching the lower back as fatigue sets in.',
    },
    si: {
      setup: 'උරහිස් අත් වලට කෙළින් ඉහළින් තබා පාද එකට තබා තට්ටම් තද කරන්න.',
      execution: 'උරහිස් ඉහළට තල්ලු කර උදරය තද කර හිසේ සිට විලුඹ දක්වා කෙළින් තබන්න.',
      mistake: 'උකුල පහළට එල්ලා වැටීම හෝ පහළ පිටුපස වකුටු වීමෙන් වළකින්න.',
    },
  },
  hollow_hold: {
    category: 'handstand',
    youtubeQuery: 'hollow body hold proper form gymnastics tutorial',
    en: {
      setup: 'Lie supine on the mat, pull ribs down, and press your lower back completely flat into the floor.',
      execution: 'Lift shoulder blades and straight legs off the floor with pointed toes and arms framing ears.',
      mistake: 'Allowing a gap to open under your lower back—raise legs higher or bend one knee to keep it flat.',
    },
    si: {
      setup: 'පිටුපසින් වැතිර පහළ පිටුපස බිමට සම්පූර්ණයෙන් තද කර ඉළ ඇට පහළට ගන්න.',
      execution: 'උරහිස් සහ කෙළින් පාද මදක් ඉහළට ඔසවා දෑත් කන් අසලින් දිගු කර රඳවාගන්න.',
      mistake: 'පහළ පිටුපස බිමෙන් ඉහළට එසවීමෙන් වළකින්න; අපහසු නම් පාද තරමක් ඉහළට තබන්න.',
    },
  },
  glute_bridge: {
    category: 'handstand',
    youtubeQuery: 'glute bridge proper form posterior pelvic tilt tutorial',
    en: {
      setup: 'Lie on your back with knees bent, heels tucked near glutes, and ribs softly knitted down.',
      execution: 'Drive through heels to lift hips into a straight knee-hip-shoulder line and squeeze glutes 1s.',
      mistake: 'Flaring your ribs or hyperextending your lower back instead of squeezing your glutes.',
    },
    si: {
      setup: 'දණහිස් නමා විලුඹ තට්ටම් ළඟ තබා පිටුපසින් වැතිරෙන්න.',
      execution: 'විලුඹෙන් තල්ලු කර උකුල කෙළින් ඉහළට ඔසවා තත්පර 1ක් තට්ටම් තද කරන්න.',
      mistake: 'තට්ටම් වෙනුවට පහළ පිටුපස අධිකව නැමීමෙන් වළකින්න.',
    },
  },
  scapular_pushups: {
    category: 'handstand',
    youtubeQuery: 'scapular push ups proper form shoulder protraction tutorial',
    en: {
      setup: 'Start in a strict high plank with elbows completely locked out and core braced.',
      execution: 'Sink chest smoothly between shoulder blades (retract), then push tall spreading blades wide (protract).',
      mistake: 'Bending your elbows or shrugging shoulders up toward your ears.',
    },
    si: {
      setup: 'වැලමිටි සම්පූර්ණයෙන් කෙළින් තබා උස Plank ඉරියව්වට එන්න.',
      execution: 'අත් නොනමා පපුව උරහිස් අතරට පහළට ගෙන නැවත උරහිස් ඉහළට තල්ලු කරන්න.',
      mistake: 'වැලමිටි නැමීම හෝ බෙල්ල තද කිරීමෙන් වළකින්න.',
    },
  },
  wall_plank: {
    category: 'handstand',
    youtubeQuery: 'wall plank handstand drill proper form tutorial',
    en: {
      setup: 'Start facing away from a wall, place palms under shoulders, and walk feet up to hip height.',
      execution: 'Press firmly into the floor through straight arms, lock ribs down, and hold a hollow line.',
      mistake: 'Dropping your hips into a banana arch or letting elbows unlock.',
    },
    si: {
      setup: 'බිත්තියට පිටුපා අත් උරහිස් යටින් තබා පාද උකුල මට්ටමට බිත්තියේ තබන්න.',
      execution: 'අත් කෙළින් තබා බිම ශක්තිමත්ව තල්ලු කරමින් ශරීරය කෙළින් රඳවාගන්න.',
      mistake: 'උකුල පහළට එල්ලා වැටීම හෝ වැලමිටි නැමීමෙන් වළකින්න.',
    },
  },
  pike_hold: {
    category: 'handstand',
    youtubeQuery: 'pike handstand hold proper form elevated box tutorial',
    en: {
      setup: 'Set hands shoulder-width apart and walk feet in (or onto a sturdy box) until hips stack over shoulders.',
      execution: 'Push tall through locked arms, gaze softly between thumbs, and grip the floor with fingertips.',
      mistake: 'Leaning shoulders far behind your hands or looking forward which crunches the neck.',
    },
    si: {
      setup: 'අත් උරහිස් පළලින් තබා උකුල උරහිස් වලට ඉහළින් සිටින සේ පාද ළං කරන්න.',
      execution: 'අත් කෙළින් තබා ඉහළට තල්ලු කරමින් මහපට ඇඟිලි අතර බිම දෙස බලන්න.',
      mistake: 'බෙල්ල ඉහළට නමා ඉදිරිය බැලීමෙන් හෝ උරහිස් පසුපසට යැවීමෙන් වළකින්න.',
    },
  },
  pike_pushups: {
    category: 'handstand',
    youtubeQuery: 'pike push ups proper form tripod overhead strength',
    en: {
      setup: 'Enter a tall pike with weight shifted slightly onto your fingertips and elbows tracking inward.',
      execution: 'Lower crown of head forward in front of hands (tripod triangle), then press back through shoulders.',
      mistake: 'Lowering straight down between hands with flared 90° elbows.',
    },
    si: {
      setup: 'උස Pike ඉරියව්වේ සිට බර ඇඟිලි තුඩු වෙත ගෙන වැලමිටි ඇතුළට තබන්න.',
      execution: 'හිස අත් වලට ඉදිරියෙන් ත්‍රිකෝණාකාරව පහළට ගෙන ශක්තිමත්ව ඉහළට තල්ලු කරන්න.',
      mistake: 'වැලමිටි දෙපසට 90° විහිදුවීමෙන් වළකින්න.',
    },
  },
  hollow_rocks: {
    category: 'handstand',
    youtubeQuery: 'hollow body rocks proper form gymnastics core tutorial',
    en: {
      setup: 'Lock into a crisp hollow body hold with lower back rounded into the mat and toes pointed.',
      execution: 'Initiate a tight, smooth rock from glutes to mid-back while keeping limbs frozen in one piece.',
      mistake: 'Kicking your legs or swinging arms to create momentum instead of rocking as a solid banana.',
    },
    si: {
      setup: 'පහළ පිටුපස බිමට තද කළ Hollow Body ඉරියව්වට ස්ථාවරව එන්න.',
      execution: 'අත් හා පාද නොසොල්වා එකම හැඩයෙන් තට්ටම් සිට පිටුපස මැදට සුමටව පැද්දෙන්න.',
      mistake: 'පාද හෝ අත් පැද්දීමෙන් වේගය ගැනීමෙන් වළකින්න.',
    },
  },
  wall_walk: {
    category: 'handstand',
    youtubeQuery: 'wall walk handstand proper form calisthenics tutorial',
    en: {
      setup: 'Begin in a push-up position with feet pressed against the base of the wall.',
      execution: 'Step feet up slowly as you walk hands back in small controlled steps, keeping core hollow.',
      mistake: 'Rushing down with a sagging lower back—always walk hands out deliberately before stepping down.',
    },
    si: {
      setup: 'පාද බිත්තියට ස්පර්ශ වන සේ පුෂ්-අප් ඉරියව්වෙන් අරඹන්න.',
      execution: 'පාද බිත්තිය දිගේ ඉහළට තබමින් කුඩා පියවර වලින් අත් බිත්තිය දෙසට ගෙන යන්න.',
      mistake: 'පහළට බසින විට වේගයෙන් ඇද වැටීමෙන් වළකින්න—පාලනයෙන් අත් ඉදිරියට ගන්න.',
    },
  },
  chest_to_wall_hold: {
    category: 'handstand',
    youtubeQuery: 'chest to wall handstand proper form line drill',
    en: {
      setup: 'Wall walk inward until hands sit 1–2 hand lengths from the wall with only toes and nose near wall.',
      execution: 'Push tall through shoulders (elevate toward ears), tuck ribs, point toes, and breathe steadily.',
      mistake: 'Arching your back so your belly touches the wall instead of keeping a tight hollow line.',
    },
    si: {
      setup: 'බිත්තියට ළං වී අත් බිත්තියෙන් අඩියක් පමණ දුරින් තබා පාද ඇඟිලි පමණක් ස්පර්ශ කරන්න.',
      execution: 'උරහිස් කන් දෙසට ඉහළට තල්ලු කර උදරය තද කර කෙළින් රේඛාව රඳවාගන්න.',
      mistake: 'පිටුපස නමා උදරය බිත්තියට ස්පර්ශ කිරීමෙන් වළකින්න.',
    },
  },
  wall_shoulder_taps: {
    category: 'handstand',
    youtubeQuery: 'wall handstand shoulder taps proper form tutorial',
    en: {
      setup: 'Hold a stable chest-to-wall handstand with legs tight and hips slightly open for lateral balance.',
      execution: 'Shift weight gently over one locked arm, tap opposite shoulder cleanly, and set palm back softly.',
      mistake: 'Bending the supporting elbow or twisting hips wildly to yank the hand off the floor.',
    },
    si: {
      setup: 'ස්ථාවර Chest-to-Wall Handstand ඉරියව්වේ සිට පාද හා උදරය තද කරන්න.',
      execution: 'බර එක් කෙළින් අතකට මාරු කර අනෙක් අතින් උරහිස සෙමෙන් ස්පර්ශ කර නැවත තබන්න.',
      mistake: 'බර දරන වැලමිට නැමීම හෝ උකුල අධිකව දෙපසට පැද්දීමෙන් වළකින්න.',
    },
  },
  handstand_shrugs: {
    category: 'handstand',
    youtubeQuery: 'handstand shrugs shoulder elevation proper form drill',
    en: {
      setup: 'Enter a chest-to-wall handstand (or tall pike) with elbows locked 100% straight.',
      execution: 'Let shoulders sink slightly toward hands, then push aggressively upward to touch shoulders to ears.',
      mistake: 'Bending elbows even slightly—every millimeter of movement must come strictly from the scapulae.',
    },
    si: {
      setup: 'වැලමිටි 100% කෙළින් තබා Chest-to-Wall Handstand හෝ උස Pike ඉරියව්වට එන්න.',
      execution: 'උරහිස් මදක් පහළට ගෙන නැවත කන් දෙසට ශක්තිමත්ව ඉහළට තල්ලු කරන්න.',
      mistake: 'වැලමිටි මදක් හෝ නැමීමෙන් වළකින්න.',
    },
  },
  toe_pulls: {
    category: 'handstand',
    youtubeQuery: 'handstand toe pulls wall balance drill tutorial',
    en: {
      setup: 'Start in a crisp chest-to-wall handstand with fingers gripping the floor like claws (cambered hands).',
      execution: 'Press fingertips hard into the mat to float toes cleanly off the wall into freestanding balance.',
      mistake: 'Pushing off the wall with your feet instead of pulling balance with your fingers and shoulders.',
    },
    si: {
      setup: 'Chest-to-Wall ඉරියව්වේ සිට ඇඟිලි තුඩු වලින් බිම තදින් අල්ලාගන්න.',
      execution: 'පාද වලින් තල්ලු නොකර ඇඟිලි තුඩු පීඩනයෙන් පාද බිත්තියෙන් සෙමෙන් වෙන් කර සමබර වන්න.',
      mistake: 'පාද වලින් බිත්තියට පයින් ගසා ඉවත් වීමෙන් වළකින්න.',
    },
  },
  heel_pulls: {
    category: 'handstand',
    youtubeQuery: 'handstand heel pulls back to wall balance drill',
    en: {
      setup: 'Kick up gently into a back-to-wall handstand with hands 6–8 inches from the wall and heels resting lightly.',
      execution: 'Press through the base of your palms and stack hips gently so heels peel off into balance.',
      mistake: 'Snapping heels off with a big lower-back arch instead of a calm controlled pelvic shift.',
    },
    si: {
      setup: 'අත් බිත්තියෙන් අඟල් 6–8ක් දුරින් තබා Back-to-Wall Handstand ඉරියව්වට එන්න.',
      execution: 'අත්ල පාදමෙන් තල්ලු කර උකුල කෙළින් කරමින් විලුඹ බිත්තියෙන් සෙමෙන් වෙන් කරන්න.',
      mistake: 'පිටුපස අධිකව නමා විලුඹ එක්වරම වෙන් කිරීමෙන් වළකින්න.',
    },
  },
  back_to_wall_kickups: {
    category: 'handstand',
    youtubeQuery: 'handstand kick up to wall proper form beginner tutorial',
    en: {
      setup: 'Place hands shoulder-width apart 6–8 inches from the wall, arms locked, and lunge lead foot forward.',
      execution: 'Kick top leg smoothly up with straight arms while pushing softly off the bottom foot to land lightly.',
      mistake: 'Slamming heels hard into the wall or bending arms upon entry.',
    },
    si: {
      setup: 'අත් බිත්තියෙන් අඟල් 6–8ක් දුරින් උරහිස් පළලින් තබා වැලමිටි කෙළින් තබන්න.',
      execution: 'අත් කෙළින් තබාගෙනම එක් පාදයක් ඉහළට ඔසවා විලුඹ බිත්තියේ මෘදුව තබන්න.',
      mistake: 'බිත්තියේ වේගයෙන් වැදීම හෝ අත් නැමීමෙන් වළකින්න.',
    },
  },
  kickups_away_from_wall: {
    category: 'handstand',
    youtubeQuery: 'freestanding handstand kick up scissor entry tutorial',
    en: {
      setup: 'Spread fingers firmly on clear floor space, stack shoulders over wrists, and lock elbows straight.',
      execution: 'Kick lead leg to vertical first, let trailing leg meet softly at the top, and catch balance with fingers.',
      mistake: 'Throwing both legs together wildly—keep a brief controlled scissor split to find the balance line.',
    },
    si: {
      setup: 'ඉඩකඩ ඇති බිමක ඇඟිලි පුළුල් කර අත් කෙළින් තබා උරහිස් අත් වලට ඉහළින් තබන්න.',
      execution: 'පළමු පාදය කෙළින් ඉහළට ගෙන අනෙක් පාදය සෙමෙන් එක් කර ඇඟිලි තුඩු වලින් සමබර කරන්න.',
      mistake: 'පාද දෙකම එක්වරම වේගයෙන් ඉහළට විසි කිරීමෙන් වළකින්න.',
    },
  },
  cartwheel_bailout: {
    category: 'handstand',
    youtubeQuery: 'handstand cartwheel bailout safe exit tutorial',
    en: {
      setup: 'Practice from a low kick-up in clear space so stepping out sideways becomes automatic.',
      execution: 'As weight tips forward, pivot onto one locked hand, lift the other hand, and step feet down sideways.',
      mistake: 'Freezing with both hands stuck on the floor or bending elbows while falling over.',
    },
    si: {
      setup: 'ඉඩකඩ ඇති තැනක අඩු උසකින් පටන් ගෙන පැත්තට බැසීම හුරු කරන්න.',
      execution: 'ඉදිරියට ඇදෙන විට එක් අතක් මත භ්‍රමණය වී පාද පැත්තෙන් බිමට සුමටව තබන්න.',
      mistake: 'බිය වී අත් දෙකම බිම අල්ලාගෙන හෝ වැලමිටි නමා වැටීමෙන් වළකින්න.',
    },
  },
  forward_roll_bailout: {
    category: 'handstand',
    youtubeQuery: 'handstand forward roll bailout safe exit mat tutorial',
    en: {
      setup: 'Practice strictly on a padded mat with zero obstacles ahead.',
      execution: 'Tuck your chin tightly to your chest, bend elbows softly, round upper back, and roll cleanly down spine.',
      mistake: 'Leaving your head up—always tuck your chin deeply so your upper back touches first, never your head.',
    },
    si: {
      setup: 'මෘදු මැට් එකක් මත ඉදිරියෙන් බාධක නැති තැනක පමණක් පුහුණු වන්න.',
      execution: 'නිකට පපුවට තද කර වැලමිටි මෘදුව නමා ඉහළ පිටුපසින් ඉදිරියට පෙරළෙන්න.',
      mistake: 'හිස ඉහළට තබා ගැනීමෙන් වළකින්න—සෑම විටම නිකට පපුවට තද කරන්න.',
    },
  },
  freestanding_attempts: {
    category: 'handstand',
    youtubeQuery: 'freestanding handstand balance fingertips technique tutorial',
    en: {
      setup: 'Grip the mat with active cambered fingers, lock elbows, and fix your gaze calmly between your thumbs.',
      execution: 'Stack wrists, shoulders, hips, and toes vertically; press fingertips when falling forward and palm heel when falling back.',
      mistake: 'Holding your breath or chasing balance with bent elbows instead of micro-adjusting through hands.',
    },
    si: {
      setup: 'ඇඟිලි තුඩු සක්‍රීයව බිම තද කර වැලමිටි කෙළින් තබා මහපට ඇඟිලි අතර බලන්න.',
      execution: 'මැණික් කටු, උරහිස්, උකුල සහ පාද එකම රේඛාවක තබා ඇඟිලි තුඩු වලින් සමබරතාව පාලනය කරන්න.',
      mistake: 'හුස්ම රඳවා ගැනීම හෝ වැලමිටි නමා සමබර වීමට උත්සාහ කිරීමෙන් වළකින්න.',
    },
  },
  shoulder_stretch: {
    category: 'handstand',
    youtubeQuery: 'butchers block overhead shoulder stretch handstand mobility',
    en: {
      setup: 'Kneel facing a wall or sturdy bench and place hands/elbows elevated at shoulder width.',
      execution: 'Exhale slowly and allow your chest and armpits to melt gently downward while keeping ribs tucked.',
      mistake: 'Over-arching your lower back to fake overhead depth instead of opening your lats and thoracic spine.',
    },
    si: {
      setup: 'බිත්තියක් හෝ පුටුවක් ඉදිරියේ දණගසා අත් උරහිස් පළලින් ඉහළින් තබන්න.',
      execution: 'සෙමෙන් හුස්ම හෙළමින් පපුව සහ කිහිලි පහළට මෘදුව දිගු කරන්න.',
      mistake: 'පහළ පිටුපස අධිකව නැමීමෙන් වළකින්න; උරහිස් පමණක් විවෘත කරන්න.',
    },
  },
  wrist_stretch: {
    category: 'handstand',
    youtubeQuery: 'wrist extensor flexor cooldown stretch handstand recovery',
    en: {
      setup: 'Kneel softly on the mat and place the backs of your hands down with fingers pointing toward your knees.',
      execution: 'Keep arms straight and lean hips gently backward for a mild forearm stretch, then shake wrists loose.',
      mistake: 'Forcing heavy body weight onto the backs of your hands—keep pressure light and pain-free.',
    },
    si: {
      setup: 'මැට් එක මත දණගසා අත් පිටුපස බිම තබා ඇඟිලි දණහිස් දෙසට හරවන්න.',
      execution: 'අත් කෙළින් තබා උකුල සෙමෙන් පසුපසට ගෙන මෘදුව දිගු කර පසුව අත් ලිහිල් කරන්න.',
      mistake: 'අත් පිටුපසට අධික බරක් දීමෙන් වළකින්න—වේදනාවක් නැතිව මෘදුව කරන්න.',
    },
  },
  childs_pose: {
    category: 'handstand',
    youtubeQuery: 'childs pose shoulder relaxation cooldown stretch',
    en: {
      setup: 'Sit hips smoothly back onto your heels with knees wide and big toes touching.',
      execution: 'Walk fingertips far forward, rest forehead on the mat, and take slow deep breaths into your ribcage.',
      mistake: 'Tensing your neck or shoulders—let arms and upper back fully soften on every exhale.',
    },
    si: {
      setup: 'දණහිස් පුළුල් කර උකුල විලුඹ මතට සුවපහසුව තබන්න.',
      execution: 'දෑත් ඉදිරියට දිගු කර නළල බිම තබා ගැඹුරින් සෙමෙන් හුස්ම ගන්න.',
      mistake: 'බෙල්ල සහ උරහිස් තද කර ගැනීමෙන් වළකින්න—සම්පූර්ණයෙන් ලිහිල් වන්න.',
    },
  },

  /* ===================== 24 V5 STRENGTH EXERCISES ===================== */
  db_floor_press: {
    category: 'strength',
    youtubeQuery: 'dumbbell floor press proper form chest triceps tutorial',
    en: {
      setup: 'Lie flat on your mat with knees bent, shoulder blades tucked down, and dumbbells stacked over elbows.',
      execution: 'Lower at ~45° until triceps softly touch the floor, pause cleanly, then press straight up to lockout.',
      mistake: 'Bouncing elbows off the floor or flaring upper arms straight out to 90°.',
    },
    si: {
      setup: 'දණහිස් නමා මැට් එකේ වැතිර උරහිස් පසුපසට තද කර ඩම්බෙල් වැලමිටි වලට ඉහළින් තබන්න.',
      execution: 'වැලමිටි ~45° කෝණයෙන් බිම ස්පර්ශ කර කෙටි විරාමයකින් පපුව මතින් ඉහළට තල්ලු කරන්න.',
      mistake: 'වැලමිටි බිම වැදී පැනීමට ඉඩ දීම හෝ අත් 90° දෙපසට විහිදුවීමෙන් වළකින්න.',
    },
  },
  decline_pushups: {
    category: 'strength',
    youtubeQuery: 'decline feet elevated push ups proper form upper chest',
    en: {
      setup: 'Place toes on a sturdy bench or chair, hands slightly wider than shoulders, and lock core into a plank.',
      execution: 'Lower upper chest under control between your hands with elbows ~45°, then drive evenly to lockout.',
      mistake: 'Letting hips sag downward or dropping your head ahead of your chest.',
    },
    si: {
      setup: 'පාද ස්ථාවර පුටුවක් මත තබා අත් උරහිස් පළලට වඩා මදක් පළලින් තබා ශරීරය කෙළින් තබන්න.',
      execution: 'වැලමිටි ~45° කෝණයෙන් ඉහළ පපුව බිමට ළං කර පාලනයෙන් ඉහළට තල්ලු කරන්න.',
      mistake: 'උකුල පහළට එල්ලා වැටීම හෝ හිස පමණක් පහළට ගැනීමෙන් වළකින්න.',
    },
  },
  db_floor_flyes: {
    category: 'strength',
    youtubeQuery: 'dumbbell floor chest flyes proper form tutorial',
    en: {
      setup: 'Lie supine holding dumbbells over chest with palms facing inward and a soft 15° elbow bend.',
      execution: 'Open arms wide in a smooth arc until backs of upper arms touch the floor, then hug back together.',
      mistake: 'Straightening elbows completely or turning the movement into a regular press.',
    },
    si: {
      setup: 'මැට් එකේ වැතිර අත්ල මුහුණට මුහුණ සිටින සේ ඩම්බෙල් පපුව මතින් තබා වැලමිටි මදක් නමන්න.',
      execution: 'ඉහළ අත් බිම ස්පර්ශ වන තුරු දෙපසට විහිදුවා පපුව තද කර නැවත එක් කරන්න.',
      mistake: 'වැලමිටි සම්පූර්ණයෙන් කෙළින් කිරීම හෝ බර වේගයෙන් පහළ දැමීමෙන් වළකින්න.',
    },
  },
  db_overhead_press: {
    category: 'strength',
    youtubeQuery: 'standing dumbbell overhead shoulder press proper form',
    en: {
      setup: 'Stand tall with glutes and abs braced, dumbbells at ear height, and forearms vertical under wrists.',
      execution: 'Press both dumbbells smoothly overhead until biceps frame your ears, then lower with control.',
      mistake: 'Leaning backward and flaring your ribs to heave the dumbbells overhead.',
    },
    si: {
      setup: 'කෙළින් සිටගෙන උදරය හා තට්ටම් තද කර ඩම්බෙල් කන් මට්ටමේ සිරස්ව තබන්න.',
      execution: 'දෑත් කන් අසලට එන තුරු ඩම්බෙල් හිසට ඉහළින් කෙළින් ඔසවා සෙමෙන් පහළ ගන්න.',
      mistake: 'පිටුපසට නැමීම හෝ ඉළ ඇට ඉදිරියට පැනීමට ඉඩ දීමෙන් වළකින්න.',
    },
  },
  single_arm_lateral_raise: {
    category: 'strength',
    youtubeQuery: 'strict single arm dumbbell lateral raise proper form side delts',
    en: {
      setup: 'Hold a light dumbbell in one hand with a 15° elbow bend and brace your free hand on your hip.',
      execution: 'Lead with your elbow slightly forward of torso to shoulder height (90°), pause 1s, and lower slowly.',
      mistake: 'Swinging your torso for momentum or shrugging your upper trap toward your ear.',
    },
    si: {
      setup: 'සැහැල්ලු ඩම්බෙල් එකක් අතට ගෙන වැලමිට 15° නමා අනෙක් අත උකුලේ තබන්න.',
      execution: 'වැලමිට උරහිස් මට්ටමට (90°) සෙමෙන් ඔසවා තත්පර 1ක් රඳවා පාලනයෙන් පහළ දමන්න.',
      mistake: 'ශරීරය පැද්දීම හෝ උරහිස කන දෙසට ඔසවා ගැනීමෙන් වළකින්න.',
    },
  },
  heavy_overhead_tricep_ext: {
    category: 'strength',
    youtubeQuery: 'two hand overhead dumbbell tricep extension proper form',
    en: {
      setup: 'Cup the top plate of your heavy dumbbell overhead with both hands and brace your ribcage down.',
      execution: 'Pin upper arms beside ears, lower deep behind your head for a full stretch, and extend to lockout.',
      mistake: 'Flaring elbows far out to the sides or arching your lower back.',
    },
    si: {
      setup: 'දෑතින්ම බර ඩම්බෙල් එක හිසට ඉහළින් තදින් අල්ලා උදරය තද කරන්න.',
      execution: 'ඉහළ අත් කන් අසල ස්ථාවරව තබා හිස පිටුපසට ගැඹුරින් නමා නැවත ඉහළට දිගු කරන්න.',
      mistake: 'වැලමිටි දෙපසට විහිදුවීම හෝ පහළ පිටුපස නැමීමෙන් වළකින්න.',
    },
  },
  plate_wrist_curls: {
    category: 'strength',
    youtubeQuery: 'wrist curls and reverse wrist curls forearm strength proper form',
    en: {
      setup: 'Sit with your forearm braced flat on your thigh or bench and wrist overhanging freely with a plate.',
      execution: 'Curl smoothly through full wrist flexion (palm up) and reverse extension (palm down) with zero elbow lift.',
      mistake: 'Jerking the forearm off your thigh or rushing partial half-reps.',
    },
    si: {
      setup: 'වාඩි වී අත කලවා හෝ බංකුව මත තබා මැණික් කටුව කෙළවරින් නිදහස්ව ප්ලේට් එක අල්ලන්න.',
      execution: 'අත නොඔසවා අත්ල ඉහළට සහ පහළට හරවා මැණික් කටුව සම්පූර්ණ පරාසයෙන් සෙමෙන් කරකවන්න.',
      mistake: 'අත කලවා වලින් ඉහළට එසවීම හෝ ඉක්මන් අර්ධ චලන කිරීමෙන් වළකින්න.',
    },
  },
  lying_hanging_leg_raises: {
    category: 'strength',
    youtubeQuery: 'lying leg raises proper form lower abs flat back tutorial',
    en: {
      setup: 'Lie flat (or hang actively from bar), tuck pelvis under, and keep lower back glued down.',
      execution: 'Raise straight legs cleanly to 90° and lower slowly while maintaining strict pelvic tilt.',
      mistake: 'Letting your lower back arch off the floor on the descent or swinging hips wildly.',
    },
    si: {
      setup: 'මැට් එකේ වැතිර පහළ පිටුපස බිමට තද කර (හෝ බාර් එකේ එල්ලී) උදරය තද කරන්න.',
      execution: 'කෙළින් පාද 90° දක්වා ඔසවා පහළ පිටුපස නොඑසවෙන සේ සෙමෙන් පහළ දමන්න.',
      mistake: 'පාද පහළ දමන විට පහළ පිටුපස බිමෙන් එසවීමෙන් වළකින්න.',
    },
  },
  pullups_chinups: {
    category: 'strength',
    youtubeQuery: 'pull ups and chin ups proper form lats dead hang tutorial',
    en: {
      setup: 'Hang from the bar with active depressed shoulders, core braced, and legs straight together.',
      execution: 'Drive elbows down toward your ribs until chest/chin clears the bar, then lower for 2–3s to dead hang.',
      mistake: 'Kipping with legs, shrugging shoulders at top, or stopping halfway down.',
    },
    si: {
      setup: 'බාර් එකේ එල්ලී උරහිස් පහළට තද කර උදරය සහ පාද ස්ථාවරව තබන්න.',
      execution: 'වැලමිටි ඉළ ඇට දෙසට ඇද පපුව හා නිකට බාර් එකට ඉහළට ගෙන සෙමෙන් සම්පූර්ණයෙන් බසින්න.',
      mistake: 'පාද පැද්දීම හෝ අඩක් පමණ පහළට බැස නැවත ඇදීමෙන් වළකින්න.',
    },
  },
  heavy_single_arm_row: {
    category: 'strength',
    youtubeQuery: 'single arm dumbbell row proper form lats back thickness',
    en: {
      setup: 'Hinge hips back with a rigid flat spine and brace your free hand firmly on a chair or bench.',
      execution: 'Sweep the heavy dumbbell toward your hip pocket, squeeze your lat at the top, and stretch fully down.',
      mistake: 'Pulling straight up to your shoulder/chest or twisting your lower back.',
    },
    si: {
      setup: 'පිටුපස කෙළින් තබා ඉදිරියට නැමී නිදහස් අත පුටුව මත තදින් තබන්න.',
      execution: 'බර ඩම්බෙල් එක උකුල දෙසට ඇද ඉහළදී පිටුපස තද කර සම්පූර්ණයෙන් පහළට දිගු කරන්න.',
      mistake: 'උරහිස දෙසට කෙළින් ඇදීම හෝ පිටුපස ඇඹරීමෙන් වළකින්න.',
    },
  },
  heavy_db_pullover: {
    category: 'strength',
    youtubeQuery: 'dumbbell pullover proper form lats serratus tutorial',
    en: {
      setup: 'Lie supine with upper back braced, ribs tucked, and hands cupping a heavy dumbbell above chest.',
      execution: 'Keep a slight elbow lock and arc the dumbbell deep behind your head, then pull cleanly back over chest.',
      mistake: 'Flaring your lower back sky-high at the bottom stretch or turning it into a tricep extension.',
    },
    si: {
      setup: 'ඉහළ පිටුපස ස්ථාවරව තබා දෑතින් බර ඩම්බෙල් එක පපුවට ඉහළින් අල්ලන්න.',
      execution: 'වැලමිටි මදක් නමා ඩම්බෙල් එක හිස පිටුපසට ගැඹුරින් දිගු කර නැවත පපුව මතට අදින්න.',
      mistake: 'පහළ පිටුපස අධිකව ඉහළට එසවීමෙන් වළකින්න.',
    },
  },
  heavy_db_shrugs: {
    category: 'strength',
    youtubeQuery: 'dumbbell shrugs proper form upper traps squeeze',
    en: {
      setup: 'Stand tall holding dumbbells at your sides with arms completely straight and chin tucked neutral.',
      execution: 'Elevate shoulders straight up toward your ears, hold a strict 1–2s squeeze, and lower fully.',
      mistake: 'Rolling shoulders in circles or bending elbows to pull the weight upward.',
    },
    si: {
      setup: 'කෙළින් සිටගෙන දෑත් සම්පූර්ණයෙන් කෙළින් තබා ඩම්බෙල් දෙපසින් අල්ලන්න.',
      execution: 'උරහිස් කන් දෙසට කෙළින් ඉහළට ඔසවා තත්පර 1–2ක් තද කර සම්පූර්ණයෙන් පහළ දමන්න.',
      mistake: 'උරහිස් රවුමට කරකැවීම හෝ වැලමිටි නැමීමෙන් වළකින්න.',
    },
  },
  single_arm_rear_delt_fly: {
    category: 'strength',
    youtubeQuery: 'single arm bent over rear delt fly dumbbell proper form',
    en: {
      setup: 'Hinge torso flat (~60°), brace your free hand on a chair/knee, and hold a light dumbbell underneath.',
      execution: 'Sweep arm out wide in a broad arc leading with the back of your shoulder, pause, and lower slowly.',
      mistake: 'Rowing the dumbbell back with your lat or heaving your torso upward.',
    },
    si: {
      setup: 'පිටුපස කෙළින් තබා ඉදිරියට නැමී නිදහස් අත පුටුවේ තබා සැහැල්ලු ඩම්බෙල් අල්ලන්න.',
      execution: 'පසු උරහිස යොදා අත පැත්තට පුළුල්ව ඔසවා කෙටි විරාමයකින් සෙමෙන් පහළ දමන්න.',
      mistake: 'ශරීරය ඉහළට පැද්දීමෙන් වළකින්න.',
    },
  },
  alternating_bicep_curls: {
    category: 'strength',
    youtubeQuery: 'alternating dumbbell bicep curls supination proper form',
    en: {
      setup: 'Stand tall with elbows quietly pinned beside your ribs and dumbbells resting at your sides.',
      execution: 'Curl one dumbbell smoothly while rotating your pinky upward (supination), squeeze, and lower slowly.',
      mistake: 'Swinging your lower back backward or letting elbows drift far behind your torso.',
    },
    si: {
      setup: 'කෙළින් සිටගෙන වැලමිටි ඉළ ඇට අසල ස්ථාවරව තබා ඩම්බෙල් දෙපසින් අල්ලන්න.',
      execution: 'එක් අතකින් අත්ල ඉහළට හරවමින් සෙමෙන් ඔසවා බයිසෙප් තද කර පාලනයෙන් පහළ දමන්න.',
      mistake: 'කොඳු ඇට පෙළ පසුපසට නමා බර පැද්දීමෙන් වළකින්න.',
    },
  },
  db_hammer_curls: {
    category: 'strength',
    youtubeQuery: 'dumbbell hammer curls proper form brachialis forearms',
    en: {
      setup: 'Hold dumbbells in a strict neutral grip (thumbs pointing forward/up) with shoulders packed down.',
      execution: 'Keep upper arms motionless and curl smoothly toward shoulders, pausing 1s to squeeze forearms.',
      mistake: 'Letting wrists collapse backward or swinging elbows forward.',
    },
    si: {
      setup: 'මහපට ඇඟිලි ඉදිරියට/ඉහළට සිටින සේ ඩම්බෙල් අල්ලා ඉහළ අත් ස්ථාවරව තබන්න.',
      execution: 'මැණික් කටු කෙළින් තබා උරහිස් දෙසට ඔසවා තත්පර 1ක් තද කර සෙමෙන් පහළ දමන්න.',
      mistake: 'මැණික් කටු නැමීම හෝ ශරීරය පැද්දීමෙන් වළකින්න.',
    },
  },
  double_plate_pinch_hold: {
    category: 'strength',
    youtubeQuery: 'two plate pinch grip hold forearm strength tutorial',
    en: {
      setup: 'Stack two smooth plates flat together in each hand and clamp hard with thumb against fingertips.',
      execution: 'Stand tall with shoulders back and hold steady for 30–45 seconds without letting plates slide apart.',
      mistake: 'Hooking fingertips underneath the plate lip—use pure pinch friction on the flat sides.',
    },
    si: {
      setup: 'ප්ලේට් දෙකක් එකට තබා මහපට ඇඟිල්ල සහ ඇඟිලි තුඩු වලින් තදින් අල්ලාගන්න.',
      execution: 'කෙළින් සිටගෙන ප්ලේට් ලිස්සා නොයන සේ තත්පර 30–45ක් ස්ථාවරව රඳවාගන්න.',
      mistake: 'ප්ලේට් යටින් ඇඟිලි නැමීමෙන් වළකින්න—පැති වලින් තද කර අල්ලන්න.',
    },
  },
  heavy_goblet_squat: {
    category: 'strength',
    youtubeQuery: 'heavy dumbbell goblet squat proper form depth tutorial',
    en: {
      setup: 'Cup one heavy dumbbell vertically tight against your chest with elbows tucked down and feet shoulder-width.',
      execution: 'Sit hips straight down between your heels with proud chest and knees tracking over toes, then drive tall.',
      mistake: 'Letting heels lift off the floor or letting knees collapse inward.',
    },
    si: {
      setup: 'බර ඩම්බෙල් එක පපුවට තදින් තබා වැලමිටි පහළට තබා පාද උරහිස් පළලින් තබන්න.',
      execution: 'පපුව කෙළින් තබා දණහිස් පාද ඇඟිලි දිශාවට යවමින් ගැඹුරට වාඩි වී විලුඹෙන් නැගිටින්න.',
      mistake: 'විලුඹ බිමෙන් එසවීම හෝ දණහිස් ඇතුළට නැමීමෙන් වළකින්න.',
    },
  },
  bulgarian_split_squat: {
    category: 'strength',
    youtubeQuery: 'dumbbell bulgarian split squat proper form quads glutes',
    en: {
      setup: 'Rest rear laces lightly on a chair behind you, hold dumbbells tall at sides, and brace your core.',
      execution: 'Drop back knee straight down toward the mat while keeping front shin stable, then drive through front heel.',
      mistake: 'Standing too narrow like a tightrope or letting your front knee cave inward.',
    },
    si: {
      setup: 'පසුපස පාදය පුටුව මත තබා ඩම්බෙල් දෙපසින් අල්ලා කෙළින් සිටගන්න.',
      execution: 'පසුපස දණහිස කෙළින් පහළට ගෙන ඉදිරි විලුඹෙන් ශක්තිමත්ව ඉහළට නැගිටින්න.',
      mistake: 'ඉදිරි දණහිස ඇතුළට නැමීම හෝ පිටුපසට අධිකව බර දීමෙන් වළකින්න.',
    },
  },
  db_rdl: {
    category: 'strength',
    youtubeQuery: 'dumbbell romanian deadlift RDL proper form hamstrings',
    en: {
      setup: 'Stand tall with soft 15° knee bend, lats packed tight, and dumbbells resting against front thighs.',
      execution: 'Push hips straight back while skimming dumbbells down shins until deep hamstring tension, then snap hips forward.',
      mistake: 'Rounding your lower back or letting dumbbells drift forward away from your legs.',
    },
    si: {
      setup: 'දණහිස් මදක් (15°) නමා පිටුපස කෙළින් තබා ඩම්බෙල් කලවා ඉදිරියෙන් තබන්න.',
      execution: 'ඩම්බෙල් කකුල් අසලින්ම පහළට යවමින් උකුල පසුපසට යවා තට්ටම් තද කර කෙළින් වන්න.',
      mistake: 'පහළ පිටුපස වකුටු කිරීම හෝ ඩම්බෙල් කකුල් වලින් ඈත් කිරීමෙන් වළකින්න.',
    },
  },
  heavy_weighted_glute_bridge: {
    category: 'strength',
    youtubeQuery: 'weighted dumbbell glute bridge proper form glutes tutorial',
    en: {
      setup: 'Lie supine with knees bent, heels planted under knees, and hold a heavy dumbbell steady across your hip crease.',
      execution: 'Drive through heels to lock hips into a straight line, squeeze glutes hard for 1s, and lower under control.',
      mistake: 'Pushing through toes or hyperextending your lumbar spine instead of locking hips with glutes.',
    },
    si: {
      setup: 'දණහිස් නමා විලුඹ බිම තබා බර ඩම්බෙල් එක උකුල මත ස්ථාවරව අල්ලාගන්න.',
      execution: 'විලුඹෙන් තල්ලු කර උකුල කෙළින් ඉහළට ඔසවා තත්පර 1ක් තට්ටම් තද කර සෙමෙන් පහළ දමන්න.',
      mistake: 'පහළ පිටුපස අධිකව නැමීමෙන් වළකින්න.',
    },
  },
  heavy_sumo_squat: {
    category: 'strength',
    youtubeQuery: 'heavy dumbbell sumo squat proper form inner thighs glutes',
    en: {
      setup: 'Take a wide stance with toes turned out 35–45° and grip one heavy dumbbell vertically centered between legs.',
      execution: 'Sink hips straight down pushing knees wide over toes, then drive tall squeezing inner thighs and glutes.',
      mistake: 'Pitching your chest far forward or letting knees collapse inside your ankles.',
    },
    si: {
      setup: 'පාද පුළුල්ව තබා ඇඟිලි 35–45° පිටතට හරවා බර ඩම්බෙල් එක මැදින් අල්ලන්න.',
      execution: 'පපුව කෙළින් තබා දණහිස් පිටතට තල්ලු කරමින් පහළට වාඩි වී ඇතුළු කලවා තද කර නැගිටින්න.',
      mistake: 'පපුව ඉදිරියට නැමීම හෝ දණහිස් ඇතුළට වැටීමෙන් වළකින්න.',
    },
  },
  single_leg_weighted_calf_raise: {
    category: 'strength',
    youtubeQuery: 'single leg weighted dumbbell calf raise proper form',
    en: {
      setup: 'Hold a heavy dumbbell in the working-side hand and steady your balance lightly with the other hand.',
      execution: 'Rise as high as possible onto the big-toe ball of your foot, pause 1 full second, and lower slowly.',
      mistake: 'Bouncing rapidly at the bottom without pausing at peak calf contraction.',
    },
    si: {
      setup: 'බර ඩම්බෙල් එකක් අතට ගෙන අනෙක් අතින් සමබරතාව රැකගෙන එක් පාදයකින් සිටගන්න.',
      execution: 'පාද ඇඟිලි තුඩු මත උපරිමයට එසවී තත්පර 1ක් රඳවා සෙමෙන් විලුඹ පහළ දමන්න.',
      mistake: 'වේගයෙන් පැනීමෙන් වළකින්න—සෑම වාරයකම පාලනයෙන් කරන්න.',
    },
  },
  weighted_back_extension: {
    category: 'strength',
    youtubeQuery: 'weighted superman floor back extension proper form lower back',
    en: {
      setup: 'Lie face-down on your mat holding a light plate (or bodyweight) with eyes looking straight down.',
      execution: 'Squeeze glutes and spinal erectors to lift chest and thighs smoothly off the floor, hold 1s, and lower softly.',
      mistake: 'Jerking your head backward or cranking your neck—keep your gaze down on the mat.',
    },
    si: {
      setup: 'මුනින් අතට වැතිර බිම දෙස බලාගෙන සැහැල්ලු ප්ලේට් එකක් (හෝ හිස් අතින්) ඉදිරියට තබන්න.',
      execution: 'තට්ටම් සහ පහළ පිටුපස තද කර පපුව සහ කලවා සෙමෙන් ඔසවා තත්පර 1ක් රඳවා පහළ දමන්න.',
      mistake: 'හිස හදිසියේ පසුපසට ඇදීමෙන් වළකින්න—බෙල්ල කෙළින් තබන්න.',
    },
  },
  heavy_suitcase_carry: {
    category: 'strength',
    youtubeQuery: 'heavy dumbbell suitcase carry march proper form obliques',
    en: {
      setup: 'Hold a heavy dumbbell in one hand at your side while keeping both shoulders and hips dead level.',
      execution: 'Brace your opposite oblique hard and march slowly in place (or walk) for 30–45s per side without tilting.',
      mistake: 'Leaning away from or toward the weight—your torso must look completely symmetrical.',
    },
    si: {
      setup: 'එක් අතකින් බර ඩම්බෙල් එක අල්ලා උරහිස් දෙකම සමාන මට්ටමක තබා කෙළින් සිටගන්න.',
      execution: 'පැති උදරය තද කර ශරීරය දෙපසට නොනැමී තත්පර 30–45ක් සෙමෙන් ඇවිදින්න.',
      mistake: 'බර ඇති පැත්තට හෝ අනෙක් පැත්තට ඇලවීමෙන් වළකින්න.',
    },
  },

  /* ===================== 4 ACTIVE RECOVERY DRILLS ===================== */
  thoracic_shoulder_opener: {
    category: 'recovery',
    youtubeQuery: 'puppy pose thoracic spine shoulder opener mobility stretch',
    en: {
      setup: 'Kneel on the mat with hips stacked directly above knees and reach both arms long ahead.',
      execution: 'Exhale slowly to melt chest softly toward the floor while opening lats and upper back.',
      mistake: 'Forcing sharp shoulder pinch—keep stretch gentle (4/10) and focus on slow exhales.',
    },
    si: {
      setup: 'උකුල දණහිස් වලට ඉහළින් තබා දණගසා දෑත් ඉදිරියට දිගු කරන්න.',
      execution: 'සෙමෙන් හුස්ම හෙළමින් පපුව බිම දෙසට මෘදුව පහළට ගෙන උරහිස් විවෘත කරන්න.',
      mistake: 'උරහිස් සන්ධියේ තියුණු වේදනාවක් එන තෙක් තද කිරීමෙන් වළකින්න.',
    },
  },
  wrist_decompression_flow: {
    category: 'recovery',
    youtubeQuery: 'wrist decompression mobility flow recovery calisthenics',
    en: {
      setup: 'Begin in relaxed tabletop with palms softly planted and shoulders loose.',
      execution: 'Glide gently forward, backward, and side-to-side, then flip to gentle palm-up stretches and shake out.',
      mistake: 'Loading wrists heavily—Active Recovery is purely gentle blood flow and tendon decompression.',
    },
    si: {
      setup: 'සැහැල්ලු Tabletop ඉරියව්වේ සිට අත්ල මෘදුව බිම තබන්න.',
      execution: 'සෙමෙන් ඉදිරියට, පසුපසට සහ දෙපසට නැමී මැණික් කටු ලිහිල් කරන්න.',
      mistake: 'මැණික් කටුවට අධික බරක් යෙදීමෙන් වළකින්න.',
    },
  },
  hip_hamstring_mobility: {
    category: 'recovery',
    youtubeQuery: 'kneeling hip flexor lunge to half split hamstring mobility flow',
    en: {
      setup: 'Step one foot forward into a tall half-kneeling stance on the mat.',
      execution: 'Glide hips forward to open the hip flexor, then shift hips back straightening the front leg for hamstrings.',
      mistake: 'Rounding your back deeply on the hamstring fold—keep spine long and breath smooth.',
    },
    si: {
      setup: 'මැට් එක මත එක් පාදයක් ඉදිරියට තබා දණගැසූ Lunge ඉරියව්වට එන්න.',
      execution: 'උකුල ඉදිරියට ගෙන පසුව පසුපසට ගෙන ඉදිරි පාදය කෙළින් කරමින් සුමටව මාරු වන්න.',
      mistake: 'පිටුපස අධිකව වකුටු කිරීමෙන් වළකින්න.',
    },
  },
  recovery_box_breathing: {
    category: 'recovery',
    youtubeQuery: 'box breathing 4 4 4 4 recovery nervous system guide',
    en: {
      setup: 'Sit comfortably cross-legged or upright with relaxed shoulders and tongue resting softly.',
      execution: 'Inhale cleanly for 4s, hold 4s, exhale slowly for 4s, and pause empty for 4s via nose.',
      mistake: 'Shrugging shoulders during inhales—let your belly and lower ribs expand softly instead.',
    },
    si: {
      setup: 'උරහිස් ලිහිල් කර කෙළින් සුවපහසුව වාඩි වී නාසයෙන් හුස්ම ගැනීමට සූදානම් වන්න.',
      execution: 'තත්පර 4ක් ආශ්වාස, 4ක් රඳවා, 4ක් ප්‍රශ්වාස සහ 4ක් විවේක ගනිමින් චක්‍රය පවත්වන්න.',
      mistake: 'හුස්ම ගන්නා විට උරහිස් ඉහළට එසවීමෙන් වළකින්න—උදරයෙන් ගැඹුරින් හුස්ම ගන්න.',
    },
  },
};

export function getExerciseFormDemo(exerciseId, fallbackName = '', lang = 'en') {
  const canonicalId = EXERCISE_VIDEO_DEMOS[exerciseId]
    ? exerciseId
    : LEGACY_FORM_ALIASES[exerciseId] || exerciseId;
  const entry = EXERCISE_VIDEO_DEMOS[canonicalId];

  if (!entry) {
    const query = `${fallbackName || exerciseId} proper form tutorial`;
    return {
      exerciseId: canonicalId,
      category: 'strength',
      setup:
        lang === 'si'
          ? 'ශරීරය ස්ථාවරව තබා උදරය තද කර නිවැරදි ආරම්භක ඉරියව්වට එන්න.'
          : 'Set a stable posture, brace your core, and align joints cleanly before starting.',
      execution:
        lang === 'si'
          ? 'සම්පූර්ණ පරාසයෙන් පාලනයෙන් හා සුමට වේගයෙන් ව්‍යායාමය සිදු කරන්න.'
          : 'Move smoothly through full range of motion with controlled lowering and strong peak tension.',
      mistake:
        lang === 'si'
          ? 'වේගයෙන් පැද්දීමෙන් හෝ සන්ධි වලට තියුණු පීඩනයක් දීමෙන් වළකින්න.'
          : 'Avoid using momentum, rushing reps, or pushing through sharp joint pain.',
      youtubeUrl: ytSearch(query),
    };
  }

  const locale = lang === 'si' ? entry.si : entry.en;
  return {
    exerciseId: canonicalId,
    category: entry.category,
    setup: locale.setup,
    execution: locale.execution,
    mistake: locale.mistake,
    youtubeUrl: ytSearch(entry.youtubeQuery),
  };
}
