const monitoring = ['asam-symptoms', 373];
const grounding = ['WHO illustrated grounding guide', 'https://www.who.int/publications/i/item/9789240003927'];
const sensoryGuide = ['vision-and-sensory-symptoms', 'Vision, agoraphobia & sensory symptoms'];
const copingGuide = ['behavioral-tools', 'Evidence-Backed Support & Therapies'];

export const SYMPTOM_GUIDE_CARDS = {
  'nervous-system': ['panic', 'restlessness', 'dizziness', 'overload', 'detachment', 'insomnia', 'tension', 'tinnitus', 'nausea'],
  'vision-and-sensory-symptoms': ['vision', 'leaving-home', 'tingling'],
};

export const SYMPTOM_EXERCISES = {
  panic: {
    title: 'Panic & air hunger',
    summary: 'Sudden dread, racing heart, sweating, temperature shifts, or a sense that you cannot get a satisfying breath.',
    happening: 'When your alarm response surges, your heart can beat faster and your breathing can become quick or shallow. That change can intensify the feeling of air hunger and feed the alarm. Withdrawal can make these surges easier to trigger. They may ease as the surge passes, but breathlessness has other possible causes.',
    care: 'Get urgent medical help for new or unexplained breathlessness. Severe breathing difficulty, a heavy or tight chest, or sudden confusion needs emergency care.',
    exercises: [
      ['Easy exhale for a familiar panic surge', 'Sit with your back and arms supported.', 'Let a small, comfortable breath in. Breathe out gently and a little longer only if that feels easy.', 'Repeat for a few breaths. Return to natural breathing if you feel more breathless or dizzy.'],
      ['Look outside the alarm', 'Look at one object at eye level.', 'Describe its color and shape in ordinary words.', 'Find one more object and repeat. Let your breathing do what it needs to do.'],
    ],
    guide: copingGuide,
    video: ['dbt-stop'],
    sources: [['NHS breathing exercises for stress', 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'],
      ['NHS guidance on shortness of breath', 'https://www.nhs.uk/symptoms/shortness-of-breath/']],
  },
  restlessness: {
    title: 'Surging inner restlessness',
    summary: 'Feeling wired, irritable, easily startled, or driven to move even when you want to rest.',
    happening: 'Arousal and muscle readiness can stay high during withdrawal. That can feel like an intense internal urge to move. It may come in waves as the nervous system adjusts. Severe new restlessness also deserves review because medication side effects can produce a similar experience.',
    care: 'Contact your prescriber promptly if the restlessness is new, severe, or makes it hard to sit still, especially after starting or changing a medicine.',
    exercises: [
      ['Give movement a small, safe outlet', 'If you feel steady, choose a short indoor route with a chair at the end.', 'Walk at an easy pace once, then pause and notice whether movement helps.', 'If you feel unsteady, stay seated and try slowly opening and closing your hands instead.'],
      ['Pause before changing anything', 'Name the urge: “I want to move” or “I want to do something now.”', 'Notice where you feel it most, or shift your attention to the chair if that feels better.', 'Choose one action for the next minute, such as asking someone to sit nearby.'],
    ],
    guide: copingGuide,
    video: ['dbt-stop'],
    sources: [grounding, ['ASAM guideline on withdrawal symptoms', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12463801/']],
  },
  dizziness: {
    title: 'Dizziness & unsteady legs',
    summary: 'Lightheadedness or “jelly legs,” especially when changing position.',
    happening: 'Standing can briefly change blood pressure, and the systems that track balance use signals from your eyes, inner ears, and muscles. A flare can make you feel less steady, but dizziness can also come from low blood pressure, dehydration, another medicine, or an inner-ear condition. How it behaves matters more than guessing the cause.',
    care: 'If dizziness recurs or you faint, contact your care team. New dizziness with weakness, speech changes, or sudden vision loss needs emergency assessment.',
    exercises: [
      ['Sit first, then reassess', 'Sit or lie down as soon as you feel unstable.', 'Keep your head still and look at a fixed nearby object if that feels comfortable.', 'When you feel steadier, sit upright first. Stand only when safe and ask for help if you need it.'],
      ['Record the position change', 'Once safe, note whether you were lying down, sitting, or standing at onset.', 'Write down how long it lasted and whether sitting helped.', 'Share the pattern with your care team.'],
    ],
    guide: sensoryGuide,
    video: monitoring,
    sources: [['NHS dizziness guidance', 'https://www.nhs.uk/symptoms/dizziness/']],
  },
  overload: {
    title: 'Light, sound & sensory overload',
    summary: 'Everyday screens, conversation, touch, or crowded settings can suddenly feel like too much.',
    happening: 'When you are already on high alert, competing inputs can be harder to tune out. During a flare, light or sound may feel more intense and require more effort to process. Sensitivity can fluctuate as the flare eases. New visual or hearing changes can have other causes.',
    exercises: [
      ['Lower one input', 'Notice which input bothers you most right now.', 'Make one change: dim a lamp, pause a video, or move away from a competing sound.', 'Stay with that one adjustment for a moment and note whether it helps.'],
      ['Choose a low-input anchor', 'Sit where you can rest your eyes on a plain surface.', 'Pick one steady sensation, such as your sleeve against your arm.', 'If even that feels like too much, pause the exercise and let your surroundings be quiet.'],
    ],
    guide: sensoryGuide,
    video: ['dbt-soothing'],
    sources: [grounding, ['National Eye Institute on dry eye and light sensitivity', 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/dry-eye']],
  },
  detachment: {
    title: 'Detachment, fog & feeling unreal',
    summary: 'Feeling emotionally flat, distant from yourself, mentally slowed, or as if your surroundings are unreal.',
    happening: 'During intense stress, attention and your sense of connection to your surroundings can change. Some people feel foggy or notice a sense of unreality during withdrawal. This may ease as the episode passes. Persistent detachment, worsening confusion, and new changes in awareness need assessment.',
    exercises: [
      ['Orient to place and time', 'Sit somewhere familiar and say where you are.', 'Name the day or look at a calendar if helpful.', 'Choose one small next action, such as picking up a glass or contacting someone you trust.'],
      ['Use a gentle temperature cue', 'Hold a comfortably cool cloth or a room-temperature object.', 'Describe the temperature and texture without trying to change how you feel.', 'Set it down and notice where your feet or back meet a stable surface.'],
    ],
    guide: sensoryGuide,
    video: ['dbt-soothing'],
    sources: [grounding, ['NHS explanation of depersonalization and derealization', 'https://www.nhs.uk/mental-health/conditions/dissociative-disorders/']],
  },
  insomnia: {
    title: 'Withdrawal insomnia',
    summary: 'Trouble falling asleep, frequent waking, or feeling alert when you are exhausted.',
    happening: 'Sleep can become lighter or more broken during withdrawal. Being awake in bed for long stretches can also teach your brain to associate the bed with alertness. Sleep may vary from night to night as you adjust. A sleep diary can help your care team see what is changing.',
    exercises: [
      ['A quiet reset when sleep will not come', 'If you have been awake a while and feel frustrated, stop checking the clock.', 'If it is safe to get up, sit somewhere dim and read something familiar. If you are unsteady, make a quiet reset in bed.', 'Return to your usual sleeping position when you notice sleepiness.'],
      ['Make a short morning sleep record', 'In the morning, estimate when you went to bed and got up.', 'Note any long stretches awake and how rested you feel.', 'Bring several days of observations to a clinician or CBT-I provider.'],
    ],
    guide: copingGuide,
    video: ['va-sleep-coach'],
    sources: [['VA guide to stimulus control for insomnia', 'https://www.veteranshealthlibrary.va.gov/142%2C41435_VA'],
      ['VA overview of CBT-i Coach', 'https://www.ptsd.va.gov/appvid/mobile/cbticoach_app_public.asp']],
  },
  tension: {
    title: 'Muscle tension & twitching',
    summary: 'Tight shoulders, a clenched jaw, or muscles that twitch when you are trying to rest.',
    happening: 'When arousal is high, muscles may brace without you noticing. Tight bands and brief twitches can show up during withdrawal and can vary with rest and activity. New or persistent weakness, numbness, or pain warrants medical review.',
    exercises: [
      ['Release without stretching hard', 'Sit or lie with your arms supported.', 'Let your lower jaw rest and drop your shoulders slightly as you breathe out.', 'Pause and repeat once. Skip any movement that causes pain or more twitching.'],
      ['Try one gentle tense-and-release', 'Choose a comfortable hand or shoulder, away from an injured or painful area.', 'Tense it lightly for a moment, then release the effort completely.', 'Notice the contrast before moving to another comfortable muscle.'],
    ],
    guide: sensoryGuide,
    video: monitoring,
    sources: [['NHS inform progressive muscle relaxation', 'https://www.nhsinform.scot/healthy-living/mental-wellbeing/breathing-and-relaxation-exercises/progressive-muscle-relaxation']],
  },
  tinnitus: {
    title: 'Ringing or buzzing in the ears',
    summary: 'Ringing, buzzing, or hissing that becomes hard to ignore, especially in a quiet room.',
    happening: 'Tinnitus is a sound you perceive without an outside source. Quiet surroundings and stress can make it more noticeable. It has been reported in withdrawal and may fluctuate, but hearing changes, ear problems, and other medicines can also contribute.',
    care: 'Seek urgent assessment for ringing in time with your pulse. Tinnitus with sudden hearing loss, new facial weakness, or after a head injury needs immediate assessment.',
    exercises: [
      ['Add a soft sound', 'Try a fan, gentle rain audio, or another neutral background sound.', 'Keep it low enough to stay comfortable. You do not need to cover the ringing.', 'Try it briefly and turn it off if it adds to sensory overload.'],
      ['Let go of jaw and neck bracing', 'Sit with support and let your teeth rest apart.', 'Relax your shoulders without pulling on your neck or trying to change the sound.', 'Shift your attention to one ordinary task and note if the ringing feels less intrusive.'],
    ],
    guide: sensoryGuide,
    video: ['dbt-soothing'],
    sources: [['NHS tinnitus guidance', 'https://www.nhs.uk/conditions/tinnitus/'],
      ['UCLH audiology tinnitus toolkit', 'https://www.uclh.nhs.uk/patients-and-visitors/patient-information-pages/tinnitus-toolkit']],
  },
  nausea: {
    title: 'Nausea & gut upset',
    summary: 'A queasy stomach, appetite changes, cramps, or bowel symptoms during a flare.',
    happening: 'Stress signals can change how the gut feels and moves. Gastrointestinal symptoms can accompany withdrawal and may come and go. Illness, dehydration, or medication effects can cause similar symptoms, so the timing and severity are useful to record.',
    care: 'Seek medical advice if you cannot keep fluids down, or if symptoms persist or worsen.',
    exercises: [
      ['Start with small sips', 'Sit comfortably upright if that feels better.', 'Try a small sip of water and wait to see how it sits.', 'Continue with small sips if tolerated. Stop and seek advice if you keep vomiting.'],
      ['Try a low-pressure meal reset', 'Move away from a strong smell or other clear trigger.', 'When you feel ready, try a small portion of a familiar food you usually tolerate.', 'Note what happened and any timing around dose changes so you can discuss it.'],
    ],
    guide: ['waves', 'Windows, Waves & Typical Symptoms'],
    video: ['asam-symptoms', 148],
    sources: [['NHS advice for nausea', 'https://www.nhs.uk/symptoms/feeling-sick-nausea/']],
  },
  vision: {
    title: 'Eye strain, unstable focus & light sensitivity',
    summary: 'Blurred or shifting focus, dry or sore eyes, and bright light that feels uncomfortable.',
    happening: 'Dryness and sustained near focus can make vision feel unstable. During withdrawal, light may also feel more intense. Temporary changes can fluctuate, but that pattern does not identify the cause. An eye exam can help separate withdrawal concerns from a problem that needs treatment.',
    care: 'Sudden double vision or eye pain with a vision change needs urgent assessment. Sudden vision loss, flashes, a dark curtain, or a shower of floaters needs immediate eye care.',
    exercises: [
      ['Rest your near focus', 'Pause the task and look away from the screen.', 'Rest your gaze on a comfortable object farther away and blink normally.', 'Resume only if comfortable, with a larger font or shorter session.'],
      ['Reduce glare at the source', 'Move away from a bright reflection or lower the screen brightness.', 'Use a soft room light so there is less difference between the screen and your surroundings.', 'Note whether the change helps and whether one or both eyes are affected.'],
    ],
    guide: ['nervous-system', 'The Dysregulated Nervous System'],
    video: monitoring,
    sources: [['National Eye Institute on dry eye', 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/dry-eye'],
      ['National Eye Institute on retinal detachment red flags', 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/retinal-detachment']],
  },
  'leaving-home': {
    title: 'Overwhelm leaving home',
    summary: 'Trips that used to feel ordinary can become daunting when your alarm system is on high alert.',
    happening: 'When a place gets linked with panic, your brain can start anticipating danger before you leave. Withdrawal-related sensitivity can add to that load. A flare can settle, and if avoidance persists a clinician can help assess it and plan graded support.',
    exercises: [
      ['Choose a doorway-sized step', 'Pick a calm time and one safe action, such as opening the door or standing at the threshold.', 'Decide in advance where you will stop. Ask someone to join you if that helps.', 'Afterward, notice what made the step manageable. Repeat it only when you feel ready.'],
      ['Prepare one supported outing', 'Choose a quiet, familiar destination and agree on how to return.', 'Tell a trusted person what kind of help you want, such as company or a ride.', 'Keep the first outing short and adjust future steps with your care team if needed.'],
    ],
    guide: copingGuide,
    video: ['dbt-stop'],
    sources: [['NHS guide to agoraphobia and treatment', 'https://www.nhs.uk/mental-health/conditions/agoraphobia/']],
  },
  tingling: {
    title: 'Tingling & pins and needles',
    summary: 'Prickling, buzzing, or patchy tingling that can be distracting or unsettling.',
    happening: 'Pressure on a limb, faster breathing, and altered nerve sensations can all cause tingling. Some people notice it during withdrawal, and intermittent sensations may settle as the trigger eases. The location and duration help a clinician assess other causes.',
    care: 'Get sudden one-sided numbness or weakness, speech changes, or facial drooping assessed as an emergency. Ask about tingling that keeps returning or does not go away.',
    exercises: [
      ['Remove pressure and observe', 'Uncross your legs or move a hand away from a hard edge if it is safe.', 'Rest the limb in a comfortable, neutral position.', 'Notice whether the tingling fades. Record where and how long it lasted if it keeps happening.'],
      ['Map where it starts', 'Mark the location on a simple sketch or write it down.', 'Note whether it is on one side or both, and whether you were sitting, standing, or breathing quickly.', 'Bring the description to your care team if the pattern repeats.'],
    ],
    guide: ['waves', 'Windows, Waves & Typical Symptoms'],
    video: monitoring,
    sources: [['NHS guidance on pins and needles', 'https://www.nhs.uk/symptoms/pins-and-needles/'],
      ['NHS stroke symptoms', 'https://www.nhs.uk/conditions/stroke/symptoms/']],
  },
};

/**
 * The hard-morning practice. It lives with the exercises rather than on the
 * therapies page, and the page shows all three starts at once so nobody has
 * to open a selector to find the one that fits.
 */
export const HARD_MORNING_START = {
  title: 'Try one small start',
  label: 'Choose a first step',
  steps: [
    ['Start in bed', 'Shift into a comfortable position or sit up with support. Pause and decide whether to stay there.'],
    ['Move to a seat', 'If you feel steady, place your feet on the floor, pause, and move to a nearby seat with help if needed.'],
    ['Freshen up', 'Pick one option: a washcloth at the bedside, a wash at the sink, or a short rinse if that feels safe.'],
  ],
  note: 'You can stop at any point.',
};

