import type {
  EquipmentId,
  ExerciseCategory,
  LibraryExercise,
} from "@/types/fitness";

export const STANDARD_EQUIPMENT_OPTIONS: ReadonlyArray<{
  id: EquipmentId;
  label: string;
  group: "home" | "gym" | "both";
}> = [
  { id: "bodyweight", label: "Bodyweight", group: "both" },
  { id: "dumbbells", label: "Dumbbells", group: "both" },
  { id: "resistance_bands", label: "Resistance Bands", group: "home" },
  { id: "adjustable_bench", label: "Adjustable Bench", group: "both" },
  { id: "pull_up_bar", label: "Pull-Up Bar", group: "both" },
  { id: "barbell", label: "Barbell", group: "both" },
  { id: "weight_plates", label: "Weight Plates", group: "both" },
  { id: "gym_machines", label: "Gym Machines & Cables", group: "gym" },
];

export const EXERCISE_CATEGORIES: readonly ExerciseCategory[] = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Abs",
  "Cardio",
];

/**
 * Curated, biomechanically accurate exercise library covering all 12 required
 * categories across Home and Gym training environments.
 */
export const EXERCISE_LIBRARY: readonly LibraryExercise[] = [
  // ======================== CHEST ========================
  {
    id: "ex-tempo-pushup",
    name: "Tempo Push-Ups",
    category: "Chest",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoids", "Triceps", "Core"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Place hands slightly wider than shoulder width with body in a straight plank line.",
      "Lower chest toward the floor over 2–3 seconds with elbows angled roughly 45 degrees from the torso.",
      "Press back smoothly to full elbow extension while bracing the core.",
    ],
    setsRepsGuidance: "3–4 sets × 8–15 reps",
    restPeriodSeconds: 75,
    alternatives: ["Incline Push-Ups", "Dumbbell Floor Press", "Machine Chest Press"],
    safetyConsiderations:
      "Avoid flaring elbows out to 90 degrees or letting the lower back sag; elevate hands on a sturdy bench to scale difficulty.",
  },
  {
    id: "ex-db-bench-press",
    name: "Dumbbell Bench Press",
    category: "Chest",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps", "Anterior Deltoids"],
    equipmentRequired: ["dumbbells", "adjustable_bench"],
    difficulty: "Intermediate",
    instructions: [
      "Lie flat on a bench with feet planted firmly and shoulder blades lightly retracted.",
      "Lower dumbbells with control to chest level keeping forearms vertical.",
      "Drive dumbbells upward in a slight arc without clanging weights together.",
    ],
    setsRepsGuidance: "3–4 sets × 8–12 reps",
    restPeriodSeconds: 90,
    alternatives: ["Dumbbell Floor Press", "Barbell Bench Press", "Tempo Push-Ups"],
    safetyConsiderations:
      "Control the bottom stretch to protect the anterior shoulder capsule; keep wrists stacked directly over elbows.",
  },
  {
    id: "ex-incline-db-press",
    name: "Incline Dumbbell Press",
    category: "Chest",
    primaryMuscle: "Clavicular Pectoralis (Upper Chest)",
    secondaryMuscles: ["Anterior Deltoids", "Triceps"],
    equipmentRequired: ["dumbbells", "adjustable_bench"],
    difficulty: "Intermediate",
    instructions: [
      "Set bench to a 30-degree incline and plant feet solidly.",
      "Lower dumbbells to the upper chest with elbows at ~45 degrees.",
      "Press upward steadily while keeping shoulder blades anchored into the pad.",
    ],
    setsRepsGuidance: "3 sets × 8–12 reps",
    restPeriodSeconds: 90,
    alternatives: ["Decline Push-Ups", "Machine Chest Press"],
    safetyConsiderations:
      "Avoid steep 60-degree inclines that shift load away from the chest onto the front shoulder joint.",
  },
  {
    id: "ex-machine-chest-press",
    name: "Seated Machine Chest Press",
    category: "Chest",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps", "Anterior Deltoids"],
    equipmentRequired: ["gym_machines"],
    difficulty: "Beginner",
    instructions: [
      "Adjust seat height so handles align with mid-chest.",
      "Press handles forward smoothly without locking elbows harshly.",
      "Return under control until a comfortable chest stretch is felt.",
    ],
    setsRepsGuidance: "3–4 sets × 10–12 reps",
    restPeriodSeconds: 90,
    alternatives: ["Dumbbell Bench Press", "Tempo Push-Ups"],
    safetyConsiderations:
      "Keep head and upper back against the pad throughout the set; avoid shrugging shoulders toward ears.",
  },

  // ======================== BACK ========================
  {
    id: "ex-db-row",
    name: "Single-Arm Dumbbell Row",
    category: "Back",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Rear Deltoids", "Biceps"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Brace one hand on a bench or sturdy surface with spine neutral and hips hinged.",
      "Pull the dumbbell toward your hip pocket, leading with the elbow.",
      "Pause briefly at the top and lower smoothly to a full lat stretch.",
    ],
    setsRepsGuidance: "3–4 sets × 10–12 reps / side",
    restPeriodSeconds: 75,
    alternatives: ["Resistance Band Seated Row", "Seated Cable Row", "Inverted Row"],
    safetyConsiderations:
      "Avoid twisting the lower back to jerk the weight upward; use a controlled torso angle.",
  },
  {
    id: "ex-band-row",
    name: "Resistance Band Seated Row",
    category: "Back",
    primaryMuscle: "Mid-Back (Rhomboids & Mid Traps)",
    secondaryMuscles: ["Latissimus Dorsi", "Biceps", "Rear Deltoids"],
    equipmentRequired: ["resistance_bands"],
    difficulty: "Beginner",
    instructions: [
      "Sit upright with legs extended and loop the band securely around mid-feet.",
      "Pull handles toward lower ribs while squeezing shoulder blades together.",
      "Return slowly against band tension without rounding the upper back.",
    ],
    setsRepsGuidance: "3–4 sets × 12–15 reps",
    restPeriodSeconds: 60,
    alternatives: ["Single-Arm Dumbbell Row", "Seated Cable Row"],
    safetyConsiderations:
      "Inspect resistance bands for tears before each use and secure firmly around shoes so the band cannot slip.",
  },
  {
    id: "ex-pullup",
    name: "Pull-Ups (or Band-Assisted Pull-Ups)",
    category: "Back",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps", "Lower Traps", "Forearms"],
    equipmentRequired: ["pull_up_bar"],
    difficulty: "Advanced",
    instructions: [
      "Grip bar slightly wider than shoulders with arms fully extended.",
      "Depress shoulder blades first, then drive elbows down until chin clears the bar.",
      "Lower under full control back to a straight-arm hang.",
    ],
    setsRepsGuidance: "3–4 sets × 5–10 reps",
    restPeriodSeconds: 120,
    alternatives: ["Lat Pulldown", "Single-Arm Dumbbell Row"],
    safetyConsiderations:
      "Avoid kipping or abrupt dropping into the bottom hang; use a resistance band for assistance if reps break form.",
  },
  {
    id: "ex-lat-pulldown",
    name: "Cable Lat Pulldown",
    category: "Back",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps", "Rhomboids", "Rear Deltoids"],
    equipmentRequired: ["gym_machines"],
    difficulty: "Beginner",
    instructions: [
      "Secure thighs under the knee pad and take a slightly wider-than-shoulder grip.",
      "Pull the bar smoothly to upper chest while leaning back slightly (~15 degrees).",
      "Extend arms upward slowly until lats reach a controlled stretch.",
    ],
    setsRepsGuidance: "3–4 sets × 10–12 reps",
    restPeriodSeconds: 90,
    alternatives: ["Pull-Ups (or Band-Assisted Pull-Ups)", "Resistance Band Seated Row"],
    safetyConsiderations:
      "Never pull the bar behind the neck; keep movement smooth without excessive torso swinging.",
  },

  // ======================== SHOULDERS ========================
  {
    id: "ex-pike-pushup",
    name: "Pike Push-Ups",
    category: "Shoulders",
    primaryMuscle: "Anterior & Medial Deltoids",
    secondaryMuscles: ["Triceps", "Upper Traps"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Intermediate",
    instructions: [
      "Start in a downward-dog inverted V position with hips elevated.",
      "Lower the crown of your head forward between your hands with controlled elbows.",
      "Press back along the same path until arms are extended.",
    ],
    setsRepsGuidance: "3 sets × 8–12 reps",
    restPeriodSeconds: 75,
    alternatives: ["Seated Dumbbell Shoulder Press", "Band Overhead Press"],
    safetyConsiderations:
      "Stop immediately if you feel wrist pinching; place hands on push-up handles or dumbbells for neutral wrist alignment.",
  },
  {
    id: "ex-db-ohp",
    name: "Seated Dumbbell Overhead Press",
    category: "Shoulders",
    primaryMuscle: "Anterior & Medial Deltoids",
    secondaryMuscles: ["Triceps", "Upper Chest"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Hold dumbbells at ear height with elbows slightly forward of the shoulders (scapular plane).",
      "Brace your core and press weights overhead without flaring the ribcage.",
      "Lower with control back to ear level.",
    ],
    setsRepsGuidance: "3–4 sets × 8–12 reps",
    restPeriodSeconds: 90,
    alternatives: ["Pike Push-Ups", "Machine Shoulder Press"],
    safetyConsiderations:
      "Avoid arching the lower back excessively; reduce load if neck tension develops.",
  },
  {
    id: "ex-db-lateral-raise",
    name: "Dumbbell Lateral Raises",
    category: "Shoulders",
    primaryMuscle: "Lateral (Medial) Deltoids",
    secondaryMuscles: ["Upper Traps"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Stand tall with dumbbells at your sides and a slight bend in the elbows.",
      "Raise arms out to the sides slightly forward of the torso until parallel with the floor.",
      "Lower slowly over 2 seconds without swinging the hips.",
    ],
    setsRepsGuidance: "3–4 sets × 12–15 reps",
    restPeriodSeconds: 60,
    alternatives: ["Resistance Band Lateral Raises", "Cable Lateral Raises"],
    safetyConsiderations:
      "Use light-to-moderate weight and keep thumbs level rather than pointed sharply down to protect the shoulder joint.",
  },

  // ======================== BICEPS ========================
  {
    id: "ex-db-curl",
    name: "Standing Dumbbell Bicep Curls",
    category: "Biceps",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis", "Forearm Flexors"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Hold dumbbells at your sides with palms facing forward and elbows close to ribs.",
      "Curl weights smoothly toward shoulders without swinging the torso.",
      "Lower under full control to straight arms.",
    ],
    setsRepsGuidance: "3 sets × 10–14 reps",
    restPeriodSeconds: 60,
    alternatives: ["Resistance Band Bicep Curls", "Dumbbell Hammer Curls"],
    safetyConsiderations:
      "Keep wrists neutral and avoid leaning backward to lift heavy loads.",
  },
  {
    id: "ex-band-curl",
    name: "Resistance Band Bicep Curls",
    category: "Biceps",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis"],
    equipmentRequired: ["resistance_bands"],
    difficulty: "Beginner",
    instructions: [
      "Stand on the center of the resistance band with feet shoulder-width apart.",
      "Curl hands upward keeping elbows pinned near your sides.",
      "Pause briefly at peak tension and lower steadily.",
    ],
    setsRepsGuidance: "3 sets × 12–15 reps",
    restPeriodSeconds: 60,
    alternatives: ["Standing Dumbbell Bicep Curls", "Dumbbell Hammer Curls"],
    safetyConsiderations:
      "Anchor band securely beneath both shoes before initiating each rep.",
  },

  // ======================== TRICEPS ========================
  {
    id: "ex-db-tricep-ext",
    name: "Overhead Dumbbell Tricep Extension",
    category: "Triceps",
    primaryMuscle: "Triceps Brachii (Long Head)",
    secondaryMuscles: ["Core Stabilizers"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Hold one dumbbell overhead with both hands cupping the top plate.",
      "Keep elbows pointing upward and lower the dumbbell smoothly behind your head.",
      "Extend elbows to return overhead without flaring ribs.",
    ],
    setsRepsGuidance: "3 sets × 10–14 reps",
    restPeriodSeconds: 60,
    alternatives: ["Diamond / Close-Grip Push-Ups", "Cable Tricep Rope Pushdown"],
    safetyConsiderations:
      "Choose a manageable load and stop if you experience sharp elbow discomfort.",
  },
  {
    id: "ex-close-pushup",
    name: "Close-Grip Push-Ups",
    category: "Triceps",
    primaryMuscle: "Triceps Brachii",
    secondaryMuscles: ["Inner Pectorals", "Anterior Deltoids"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Intermediate",
    instructions: [
      "Set hands slightly narrower than shoulder width in a rigid plank.",
      "Keep elbows tucked close to your torso as you lower chest toward hands.",
      "Press back to full lockout while maintaining core tension.",
    ],
    setsRepsGuidance: "3 sets × 8–12 reps",
    restPeriodSeconds: 60,
    alternatives: ["Overhead Dumbbell Tricep Extension", "Cable Tricep Rope Pushdown"],
    safetyConsiderations:
      "Elevate hands on a bench or drop to knees if elbows flare outward under fatigue.",
  },

  // ======================== FOREARMS ========================
  {
    id: "ex-farmers-carry",
    name: "Dumbbell Farmer's Carry",
    category: "Forearms",
    primaryMuscle: "Forearm Flexors & Grip",
    secondaryMuscles: ["Upper Traps", "Core", "Shoulders"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Pick up a pair of dumbbells with a neutral spine and shoulders packed down.",
      "Walk briskly with tall posture and controlled steps for 30–40 seconds.",
      "Set dumbbells down with a hip hinge rather than rounding the back.",
    ],
    setsRepsGuidance: "3 sets × 30–45 sec walk",
    restPeriodSeconds: 60,
    alternatives: ["Dead Hang (Pull-Up Bar)", "Towel Isometric Grip Hold"],
    safetyConsiderations:
      "Keep walking path clear of obstacles and avoid leaning to one side.",
  },
  {
    id: "ex-dead-hang",
    name: "Bar Dead Hang",
    category: "Forearms",
    primaryMuscle: "Forearm Flexors & Grip",
    secondaryMuscles: ["Latissimus Dorsi", "Shoulder Stabilizers"],
    equipmentRequired: ["pull_up_bar"],
    difficulty: "Beginner",
    instructions: [
      "Grip a pull-up bar with palms facing away at shoulder width.",
      "Hang calmly with active, slightly depressed shoulders for 20–40 seconds.",
      "Step down gently instead of jumping awkwardly onto hard floors.",
    ],
    setsRepsGuidance: "3 sets × 20–40 sec",
    restPeriodSeconds: 60,
    alternatives: ["Dumbbell Farmer's Carry"],
    safetyConsiderations:
      "Avoid relaxing completely into painful shoulder impingement; keep gentle scapular engagement.",
  },

  // ======================== QUADRICEPS ========================
  {
    id: "ex-bulgarian-split-squat",
    name: "Bulgarian Split Squats",
    category: "Quadriceps",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Adductors", "Core"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Intermediate",
    instructions: [
      "Place rear foot laces-down on a sturdy bench or chair about two feet behind you.",
      "Lower back knee smoothly toward the floor while keeping front shin mostly vertical and chest proud.",
      "Drive through the whole front foot to return to standing.",
    ],
    setsRepsGuidance: "3–4 sets × 8–12 reps / leg",
    restPeriodSeconds: 90,
    alternatives: ["Dumbbell Goblet Squats", "Reverse Lunges", "Leg Press Machine"],
    safetyConsiderations:
      "Ensure the rear support cannot slide; use bodyweight first until balance and knee tracking are rock solid.",
  },
  {
    id: "ex-goblet-squat",
    name: "Dumbbell Goblet Squat",
    category: "Quadriceps",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Glutes", "Upper Back", "Core"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Beginner",
    instructions: [
      "Hold one dumbbell vertically against your chest with elbows tucked down.",
      "Sit hips back and down between your knees until thighs reach at least parallel.",
      "Push evenly through mid-foot and heels to stand tall.",
    ],
    setsRepsGuidance: "3–4 sets × 10–14 reps",
    restPeriodSeconds: 90,
    alternatives: ["Bodyweight Tempo Squats", "Barbell Back Squat", "Leg Press Machine"],
    safetyConsiderations:
      "Keep knees tracking in line with toes and avoid collapsing the torso forward.",
  },
  {
    id: "ex-leg-press",
    name: "Machine Leg Press",
    category: "Quadriceps",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Glutes", "Hamstrings"],
    equipmentRequired: ["gym_machines"],
    difficulty: "Beginner",
    instructions: [
      "Position feet shoulder-width near the middle of the sled with back flat against the pad.",
      "Lower sled under control until knees reach ~90 degrees without lifting hips off the seat.",
      "Press through mid-foot back to near-extension without snapping knees locked.",
    ],
    setsRepsGuidance: "3–4 sets × 10–12 reps",
    restPeriodSeconds: 120,
    alternatives: ["Dumbbell Goblet Squat", "Bulgarian Split Squats"],
    safetyConsiderations:
      "Always engage the safety catches and never lock out knees forcefully under heavy weight.",
  },

  // ======================== HAMSTRINGS ========================
  {
    id: "ex-db-rdl",
    name: "Dumbbell Romanian Deadlift (RDL)",
    category: "Hamstrings",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Glutes", "Erector Spinae", "Forearms"],
    equipmentRequired: ["dumbbells"],
    difficulty: "Intermediate",
    instructions: [
      "Hold dumbbells in front of thighs with soft knees and neutral spine.",
      "Push hips straight backward while sliding dumbbells close down the thighs until a clear hamstring stretch is felt.",
      "Drive hips forward to return upright without hyperextending the lower back.",
    ],
    setsRepsGuidance: "3–4 sets × 8–12 reps",
    restPeriodSeconds: 90,
    alternatives: ["Barbell Romanian Deadlift", "Glute-Ham Floor Sliders", "Seated Leg Curl"],
    safetyConsiderations:
      "Stop lowering the moment your lower back begins to round; depth is dictated by hamstring mobility, not touching the floor.",
  },
  {
    id: "ex-bw-hamstring-walkout",
    name: "Glute Bridge Hamstring Walkouts",
    category: "Hamstrings",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Glutes", "Core"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Lie on your back and lift hips into a glute bridge.",
      "Take small controlled heel steps outward until knees are slightly bent, keeping hips elevated.",
      "Walk heels back in smoothly while maintaining glute and hamstring tension.",
    ],
    setsRepsGuidance: "3 sets × 8–10 walkouts",
    restPeriodSeconds: 60,
    alternatives: ["Dumbbell Romanian Deadlift (RDL)", "Seated Leg Curl"],
    safetyConsiderations:
      "Keep ribs tucked down so the lower back does not arch excessively.",
  },

  // ======================== GLUTES ========================
  {
    id: "ex-single-glute-bridge",
    name: "Single-Leg Glute Bridges",
    category: "Glutes",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Hamstrings", "Core"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Lie supine with one foot flat on the floor and the opposite leg lifted.",
      "Drive through the planted heel to lift hips until torso and thigh form a straight line.",
      "Squeeze glute for 1 second at the top and lower smoothly.",
    ],
    setsRepsGuidance: "3 sets × 12–15 reps / side",
    restPeriodSeconds: 60,
    alternatives: ["Dumbbell Hip Thrust", "Bulgarian Split Squats"],
    safetyConsiderations:
      "Avoid pushing through the lower back; keep pelvis level rather than dropping the non-working hip.",
  },
  {
    id: "ex-db-hip-thrust",
    name: "Dumbbell Hip Thrust",
    category: "Glutes",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Hamstrings", "Quadriceps"],
    equipmentRequired: ["dumbbells", "adjustable_bench"],
    difficulty: "Intermediate",
    instructions: [
      "Rest upper shoulder blades against a stable bench with a padded dumbbell across hips.",
      "Drive through heels to extend hips fully while keeping chin tucked forward.",
      "Lower hips smoothly under control.",
    ],
    setsRepsGuidance: "3–4 sets × 10–12 reps",
    restPeriodSeconds: 90,
    alternatives: ["Single-Leg Glute Bridges", "Dumbbell Romanian Deadlift (RDL)"],
    safetyConsiderations:
      "Ensure the bench is braced against a wall so it cannot slide backward.",
  },

  // ======================== CALVES ========================
  {
    id: "ex-standing-calf-raise",
    name: "Elevated Standing Calf Raises",
    category: "Calves",
    primaryMuscle: "Gastrocnemius",
    secondaryMuscles: ["Soleus"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Stand with balls of feet on a stable step edge holding a wall or rail for balance.",
      "Lower heels gently into a stretch, pause 1 second, then rise high onto toes.",
      "Pause briefly at the top and lower with a controlled tempo.",
    ],
    setsRepsGuidance: "3–4 sets × 15–20 reps",
    restPeriodSeconds: 45,
    alternatives: ["Single-Leg Calf Raises", "Dumbbell Standing Calf Raises"],
    safetyConsiderations:
      "Avoid bouncing aggressively at the bottom to protect the Achilles tendon.",
  },

  // ======================== ABS ========================
  {
    id: "ex-dead-bug",
    name: "Dead Bug Core Extensions",
    category: "Abs",
    primaryMuscle: "Transverse Abdominis & Rectus Abdominis",
    secondaryMuscles: ["Hip Flexors", "Obliques"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Lie on your back with arms vertical and knees bent 90 degrees over hips.",
      "Press lower back gently into the floor while slowly extending opposite arm and leg.",
      "Exhale and return to start before alternating sides.",
    ],
    setsRepsGuidance: "3 sets × 10–12 reps / side",
    restPeriodSeconds: 45,
    alternatives: ["Forearm Plank", "Hollow Body Hold"],
    safetyConsiderations:
      "Shorten leg extension range if your lower back starts lifting off the floor.",
  },
  {
    id: "ex-forearm-plank",
    name: "Forearm Plank",
    category: "Abs",
    primaryMuscle: "Rectus & Transverse Abdominis",
    secondaryMuscles: ["Glutes", "Shoulders", "Lower Back"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Support yourself on forearms and toes with elbows directly under shoulders.",
      "Squeeze glutes and brace abs to maintain a straight head-to-heel line.",
      "Breathe steadily for the target hold duration.",
    ],
    setsRepsGuidance: "3 sets × 35–60 sec hold",
    restPeriodSeconds: 45,
    alternatives: ["Dead Bug Core Extensions", "Side Plank"],
    safetyConsiderations:
      "End the hold as soon as hips sag or lower back feels strained rather than forcing extra seconds.",
  },

  // ======================== CARDIO ========================
  {
    id: "ex-zone2-brisk-walk",
    name: "Brisk Zone 2 Walk / Incline Treadmill",
    category: "Cardio",
    primaryMuscle: "Cardiovascular System",
    secondaryMuscles: ["Calves", "Glutes", "Hamstrings"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Maintain a brisk, steady pace where you can speak in short sentences (conversational Zone 2 effort).",
      "Keep tall upright posture and steady arm swing for 20–30 minutes.",
      "Finish with 3 minutes of easy walking cooldown.",
    ],
    setsRepsGuidance: "1 continuous block × 20–30 min",
    restPeriodSeconds: 0,
    alternatives: ["Low-Impact Indoor Marching Intervals", "Stationary Cycling"],
    safetyConsiderations:
      "Wear supportive footwear and build weekly cardio minutes gradually to protect shins and ankles.",
  },
  {
    id: "ex-low-impact-intervals",
    name: "Low-Impact Conditioning Intervals",
    category: "Cardio",
    primaryMuscle: "Cardiovascular System",
    secondaryMuscles: ["Full Body", "Core"],
    equipmentRequired: ["bodyweight"],
    difficulty: "Beginner",
    instructions: [
      "Alternate 40 seconds of brisk step-jacks or mountain climbers with 20 seconds of calm marching.",
      "Complete 12–16 continuous minutes keeping landings soft and controlled.",
      "Cool down with 3–5 minutes of gentle walking and breathing.",
    ],
    setsRepsGuidance: "12–16 rounds × 40s on / 20s off",
    restPeriodSeconds: 20,
    alternatives: ["Brisk Zone 2 Walk / Incline Treadmill"],
    safetyConsiderations:
      "Prioritize soft knee alignment and reduce intensity on days when recovery or sleep is low.",
  },
];

export function isExerciseSupportedByEquipment(
  exercise: LibraryExercise,
  availableEquipment: EquipmentId[]
): boolean {
  return exercise.equipmentRequired.every((req) =>
    availableEquipment.includes(req)
  );
}
