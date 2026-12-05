import { CLINICAL_RESOURCES as sources } from '../data/resources.js';

export const LIBRARY_GUIDES = [
  {
    id: 'vision-and-sensory-symptoms',
    title: 'Vision, Agoraphobia & Surprising Sensory Symptoms',
    hint: 'what can fluctuate during withdrawal and when to get checked',
    topics: [
      ['Vision and light sensitivity', 'Blurred vision and light sensitivity can come and go during benzodiazepine withdrawal. If your focus feels unstable, your eyes feel dry or sore, you see double, or you notice floaters or visual static, tell your care team what changed. These symptoms have several possible causes. Arrange an eye exam for new, persistent, or one-eye symptoms, and get double vision checked even if it comes and goes.', [
        ['FDA benzodiazepine safety communication', sources.fda], ['NHS guidance on double vision', 'https://www.nhs.uk/symptoms/double-vision/'],
      ]],
      ['When vision changes are urgent', 'Seek urgent assessment for sudden double vision or eye pain with a change in vision. Get emergency care right away for sudden vision loss, a dark curtain or shadow, flashes of light, or a sudden shower of new floaters.', [
        ['NHS guidance on eye pain', 'https://www.nhs.uk/symptoms/eye-pain/'],
        ['National Eye Institute on retinal detachment', 'https://www.nei.nih.gov/eye-health-information/eye-conditions-and-diseases/retinal-detachment'],
      ]],
      ['Overwhelm leaving home', 'Withdrawal can involve periods of high alert and panic. During a flare, crowds, a shop, or a trip away from home can feel overwhelming. That alarm response can ease as the flare settles. If fear of leaving home persists, worsens, or limits your day, bring it up with your care team. They can assess whether agoraphobia or another cause needs support.', [
        ['NHS guide to agoraphobia', 'https://www.nhs.uk/mental-health/conditions/agoraphobia/'],
        ['Joint benzodiazepine tapering guideline', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12463801/'],
      ]],
      ['Surprising body and sensory sensations', 'Withdrawal can include ringing in the ears, dizziness, unsteady or “jelly” legs, tingling, and muscle twitches. Some people feel detached from themselves (depersonalization) or feel that their surroundings are unreal (derealization). Tell your care team about new, persistent, or worsening symptoms so they can check for other causes.', [
        ['Joint guideline table of withdrawal signs and symptoms', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12463801/'],
      ]],
    ],
  },
  {
    id: 'dependence-and-addiction',
    title: 'Addiction vs. Physical Dependence',
    hint: 'what withdrawal, tolerance, and use disorder mean',
    topics: [
      ['Physical dependence', 'The body adapts to regular use. A reduction or abrupt stop can then cause withdrawal, even when you have taken every dose exactly as prescribed. Withdrawal alone does not establish that someone has a use disorder.'],
      ['Tolerance', 'Tolerance means the same dose has less of a particular effect over time. It can occur alongside physical dependence. Both describe how the body responds to the medicine.'],
      ['Addiction and benzodiazepine use disorder', 'Use disorder describes a pattern that can involve difficulty controlling use and continuing despite harm. Physical dependence can occur with or without a use disorder. A clinician can assess the full pattern and help you find support.'],
      ['What to discuss with your prescriber', 'Bring questions about withdrawal symptoms, any difficulty controlling use, and what support would help. If you take a benzodiazepine regularly, speak with your prescriber before reducing or stopping it. Abrupt discontinuation can cause serious withdrawal.'],
    ],
    links: [['ASAM patient guide', sources.patient], ['FDA benzodiazepine boxed warning', sources.fda]],
  },
  {
    id: 'benzodiazepine-supplements',
    title: 'Vitamins & Supplements While Taking Benzodiazepines',
    hint: 'documented interactions and what the evidence can tell us',
    topics: [
      ['Vitamins and minerals', 'People may need a vitamin or mineral for a documented deficiency or another health reason. The ASAM tapering guideline does not recommend a routine vitamin or supplement regimen for benzodiazepine withdrawal. Check the dose and ingredients with a pharmacist, especially if you take several products.', [
        ['NIH Office of Dietary Supplements', 'https://ods.od.nih.gov/factsheets/WYNTK-Consumer/'], ['ASAM benzodiazepine tapering guideline', sources.guideline],
      ]],
      ['Kava and valerian', 'NIH’s National Center for Complementary and Integrative Health advises against combining kava with benzodiazepines and against taking valerian with sedatives. Bring the full ingredient list of any sleep or calming blend to your pharmacist.', [
        ['NCCIH on kava', 'https://www.nccih.nih.gov/health/kava'], ['NCCIH on valerian', 'https://www.nccih.nih.gov/health/valerian'],
      ]],
      ['St. John’s wort and alprazolam', 'A small study in healthy volunteers found that St. John’s wort lowered alprazolam exposure. The result concerns alprazolam and the product studied. Ask a pharmacist before starting or stopping St. John’s wort, which can interact with many medicines.', [
        ['Alprazolam interaction study', 'https://pubmed.ncbi.nlm.nih.gov/13129991/'], ['NCCIH on St. John’s wort', 'https://www.nccih.nih.gov/health/st-johns-wort'],
      ]],
      ['Prescription cannabidiol and clobazam', 'Epidiolex prescribing information reports that prescription cannabidiol increased exposure to an active clobazam breakdown product by about threefold in a study. If you take clobazam, bring any CBD product to your pharmacist for review. Product strength and formulation matter.', [
        ['Epidiolex prescribing information, sections 7.2 and 12.3', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8bf27097-4870-43fb-94f0-f3d0871d1eec'],
      ]],
      ['Magnesium and withdrawal reports', 'ASAM records patient-panel reports of difficulty tolerating some products, including magnesium, during protracted withdrawal. These reports describe patient experiences. They do not establish an interaction or show that everyone taking a benzodiazepine should avoid magnesium. Review why you take it and any symptoms with your care team.', [
        ['ASAM guideline, patient-panel observations', sources.guideline + '#page=63'],
      ]],
    ],
  },
  {
    id: 'benzodiazepine-vaccination',
    title: 'Vaccination While Taking Benzodiazepines',
    hint: 'what CDC screening guidance says and what to tell your provider',
    topics: [
      ['Is taking a benzodiazepine a reason to skip a vaccine?', 'CDC’s general and adult vaccine screening tables do not list benzodiazepine use as a universal contraindication. A vaccination provider checks the specific vaccine and your health history. Tell them your medication, whether you are tapering, any current illness, and any past severe vaccine reaction.', [
        ['CDC adult vaccine contraindications and precautions', 'https://www.cdc.gov/vaccines/hcp/imz-schedules/adult-appendix.html'],
      ]],
      ['What might change the decision?', 'Depending on the vaccine, a severe allergic reaction to a previous dose or ingredient can rule out that product. A moderate or severe acute illness can lead to postponement. Certain live vaccines have additional restrictions in pregnancy or severe immune suppression.', [
        ['CDC vaccine screening guidance', 'https://www.cdc.gov/vaccines/hcp/imz-best-practices/contraindications-precautions.html'],
      ]],
      ['What to expect and how to prepare', 'Ask for the information sheet for the specific vaccine, including expected side effects and when to seek care. Discuss any change to your benzodiazepine with the prescriber. Stopping suddenly after regular use can cause serious withdrawal.', [
        ['CDC Vaccine Information Statements', 'https://www.cdc.gov/vaccines/hcp/current-vis/'], ['FDA benzodiazepine boxed warning', sources.fda],
      ]],
    ],
  },
  {
    id: 'psychedelics-and-tapering',
    title: "Psychedelics, 'How to Change Your Mind' & Tapering",
    hint: 'what the studies can tell us, medication interactions, and when to discuss timing',
    category: 'Medication / Taper Education',
    tags: ['psychedelics', 'psilocybin', 'mdma', 'ketamine', 'esketamine', 'how to change your mind', 'pollan', 'ayahuasca'],
    boundary: {
      title: 'Research & Educational Context — Not a Taper Treatment',
      text: 'Psilocybin, MDMA, and ketamine have different main drug targets from benzodiazepines, which act at GABA-A receptors. None is an established way to prevent physical benzodiazepine withdrawal or withdrawal seizures. Follow the gradual taper agreed with your prescriber. Keep taking your medicines as prescribed while you discuss any trial or therapy.',
    },
    topics: [
      ['Why people ask about it', 'Michael Pollan’s book and documentary series, “How to Change Your Mind,” brought psychedelic research to a wider audience. Researchers have studied psilocybin for depression and for anxiety associated with serious illness, MDMA-assisted therapy for PTSD, and ketamine for treatment-resistant depression. These studies enrolled screened participants in supervised settings. They did not test treatment for active benzodiazepine withdrawal.', [
        ['FDA guidance on psychedelic clinical trials', 'https://www.fda.gov/regulatory-information/search-fda-guidance-documents/psychedelic-drugs-considerations-clinical-investigations'],
        ['Psilocybin trials for depression', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10472268/'],
        ['Psilocybin trial for anxiety and depression in people with cancer', 'https://pubmed.ncbi.nlm.nih.gov/27909165/'],
        ['MDMA-assisted therapy trial for PTSD', 'https://pubmed.ncbi.nlm.nih.gov/37709999/'],
        ['Ketamine trial for treatment-resistant depression', 'https://pubmed.ncbi.nlm.nih.gov/16894061/'],
      ]],
      ['Blunting and overstimulation', 'Some supervised psychedelic protocols keep a benzodiazepine available for severe distress when reassurance is insufficient. It can dampen acute anxiety and may blunt aspects of the experience. Effects vary by compound. Psychedelic sessions can involve intense fear, temporary rises in blood pressure or heart rate, and changes in perception. During active withdrawal, those effects may be harder to tolerate. Direct evidence is limited on whether they worsen visual static or sensory overload during a benzodiazepine taper.', [
        ['Clinical research safety guidelines', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3056407/'],
        ['Study of concurrent benzodiazepines and response to ketamine', 'https://pubmed.ncbi.nlm.nih.gov/33005153/'],
        ['Joint benzodiazepine tapering guideline', sources.guideline],
      ]],
      ['Concurrent medications matter', 'Bring your complete list of prescriptions, over-the-counter medicines, supplements, and other substances to a clinician or pharmacist. Some SSRIs and SNRIs can change or blunt MDMA’s effects. Combining MDMA with a monoamine oxidase inhibitor (MAOI) has caused life-threatening serotonin toxicity. Ayahuasca contains compounds that inhibit MAO and can raise the risk of serotonin syndrome when combined with serotonergic antidepressants. Benzodiazepines can also increase sedation with ketamine or esketamine.', [
        ['Human study of the SNRI duloxetine and MDMA', 'https://pubmed.ncbi.nlm.nih.gov/22574166/'],
        ['Case series on MDMA and an MAOI', 'https://pubmed.ncbi.nlm.nih.gov/21570786/'],
        ['Report on ayahuasca and serotonin reuptake inhibitors', 'https://pubmed.ncbi.nlm.nih.gov/9924842/'],
        ['Esketamine prescribing information', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d81a6a79-a74a-44b7-822c-0dfa3036eaed'],
      ]],
      ['What to discuss with your prescriber', 'If you’re curious about a clinical trial or a legally available supervised option such as ketamine-assisted psychotherapy, ask your prescriber about timing, current symptoms, and your full medication history. If withdrawal symptoms are active or changing, ask whether it makes sense to wait until they have stabilized before introducing a new psychoactive treatment. Ask what screening, monitoring, and follow-up the service provides. Any medication changes should be coordinated with your prescriber.'],
    ],
  },
  {
    id: 'interactions',
    title: 'Other Medicines, Alcohol & Interactions',
    hint: 'bring your full medicine list to a review',
    topics: [
      ['Opioids, alcohol & other sedatives', 'Combining benzodiazepines with opioids, alcohol, or other medicines that cause sedation can dangerously slow breathing and increase overdose risk. In FDA data from 2013–2017, 55% of U.S. overdose deaths involving benzodiazepines also involved prescription opioids.'],
      ['Decide which medicine to review first', 'If you and your prescriber plan to reduce more than one dependence-forming medicine, agree on which to reduce first. NICE recommends taking into account why each medicine is prescribed, the urgency of reducing it, and how other medicines could affect withdrawal.'],
      ['Antibiotics & new prescriptions', 'Tell the prescriber or pharmacist that you are tapering whenever you start a new medicine. Ask specifically about fluoroquinolones such as ciprofloxacin or levofloxacin. FDA warnings describe possible nervous system and mental health side effects, including symptoms that can overlap with withdrawal. Your care team can weigh the benefits of treating the infection, the risks, and available alternatives.'],
      ['Bring your full list', 'Add prescriptions, over-the-counter medicines, and supplements in Setup or under Concurrent Medications in Settings. Tell your care team about alcohol and other substances you use. Your medication list appears on the Clinician Printout and the pocket card.'],
    ],
    links: [['FDA benzodiazepine boxed warning', sources.fda], ['FDA combined-use warning', sources.opioids],
      ['NICE NG215 withdrawal recommendations', sources.niceRecommendations], ['FDA ciprofloxacin prescribing information', sources.fluoroquinolones]],
  },
  {
    id: 'what-to-expect',
    title: 'What to Expect Along the Way',
    hint: 'delayed withdrawal, rebound, and returning symptoms',
    topics: [
      ['Symptoms can arrive late', 'ASAM notes that symptoms after a reduction may take up to a week to appear and can become more noticeable near the end of a taper. NICE also recognizes delayed onset and symptoms that change over time. Record the date and what you noticed so you and your prescriber can look at the pattern together.'],
      ['Withdrawal, rebound, or returning symptoms?', 'A surge in anxiety, restlessness, or insomnia after a reduction can reflect withdrawal or rebound. New symptoms or familiar symptoms that feel different can be clues. A single difficult day cannot tell you whether the original condition has returned or how long symptoms will last. Ask your care team to help assess the pattern and other causes.'],
    ],
    links: [['ASAM Patient Guide', sources.patient], ['FDA benzodiazepine boxed warning', sources.fda],
      ['NICE NG215 withdrawal recommendations', sources.niceRecommendations]],
  },
  {
    id: 'persistent-symptoms',
    title: 'Longer Recovery Windows',
    hint: 'when symptoms linger after a taper, for some people',
    evidence: 'guideline',
    intro: 'Most people find that withdrawal symptoms ease within weeks of a dose change. A smaller group notices symptoms that linger for months after tapering, sometimes called protracted withdrawal. It affects only a subset of people, and recovery timelines vary. Lingering symptoms deserve a careful look with your care team, not alarm.',
    topics: [
      ['Prepare for a follow-up', 'Bring a short timeline of dose changes, symptoms, and what makes daily life harder. Ask your care team to consider withdrawal alongside other possible causes and agree on follow-up.'],
      ['What the BIND survey can tell us', 'Some researchers use BIND, short for benzodiazepine-induced neurological dysfunction, to describe enduring symptoms reported by some patients. A 2023 survey documented experiences from people who chose to respond. It could not establish how common those symptoms are or determine their cause for an individual.'],
    ],
    links: [['ASAM Joint Clinical Practice Guideline', sources.guideline], ['FDA benzodiazepine boxed warning', sources.fda]],
  },
  {
    id: 'behavioral-tools',
    title: 'Evidence-Backed Support & Therapies',
    hint: 'CBT, CBT-I, DBT skills, grounding, and hard mornings',
    intro: 'Choose one exercise for the moment you are in. You can pause, make it smaller, or ask someone to help.',
    topics: [
      ['Getting out of bed on a hard morning', 'Pick a first step you can do safely. Change position, sit up with support, or put your feet on the floor if you feel steady. Pause there. For washing, choose what fits today: a cloth at the bedside, a wash at the sink, or a short assisted rinse if you need one. You can stop at any point.'],
      ['Offer help without pressure', 'Ask what would make the next step easier. Offer two choices, such as quiet company or bringing a washcloth. Give the person time to decide and honor a request to pause.'],
      ['DBT-informed pause', 'Pause before reacting. Create a little space, notice a body sensation or an urge, and choose one action that fits the situation. Try it with a small frustration first so it is familiar on harder days.'],
      ['Ground with one neutral sensation', 'Notice a point of contact, such as fabric against your hand or the chair supporting you. Describe one detail quietly to yourself. On a sensory-heavy day, one detail is enough.'],
      ['Give a fear spike a little time', 'Name what you know, such as when the symptoms started, and what you are still unsure about. Pick one way to get support or an answer. If symptoms are new or severe, contact your care team rather than assuming they come from withdrawal.'],
      ['Try a smaller step outside', 'If going out feels daunting and it is safe to practice, choose one step: open the door, pause at the threshold, or step out briefly with someone you trust. Decide beforehand where you will stop.'],
      ['Make a short menu for hard moments', 'Write down one familiar sensory comfort, one simple activity to occupy your attention, and one person you can ask for help. You can keep the list by your bed or in your Grounding Kit.'],
      ['CBT thought record', 'Write down what happened, the thought that showed up, and what supports or complicates it. End with a balanced possibility or one question to ask.'],
      ['CBT and CBT-I', 'ASAM recommends offering behavioral support tailored to the person, including CBT and CBT for insomnia. Bring a separate sleep record to a therapist and ask how they can coordinate with your prescriber. Record wake time, nighttime awakenings, and how you felt in the morning.'],
      ['What studies have found about support', 'A 2025 review of people using benzodiazepines or related sleep medicines for insomnia found that patient education, medication reviews, and pharmacist-led education may help more people stop. The reviewers rated the evidence as uncertain. A separate trial in older adults compared two supervised tapers combined with behavioral support. Ask which kinds of support are available to you.'],
    ],
    links: [['VA dialectical behavior therapy program', 'https://www.va.gov/houston-health-care/programs/dialectical-behavior-therapy-program/'],
      ['NHS thought record exercise', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/'],
      ['VA CBT-i Coach', sources.cbtCoach], ['Fung et al. clinical trial', sources.fung]],
  },
  {
    id: 'cbd-and-tapering',
    title: 'CBD and Medication Tapering',
    hint: 'cannabidiol, sedation, and questions for a pharmacist',
    intro: 'Evidence does not establish over-the-counter CBD as a treatment for medication withdrawal. The FDA identifies risks including drug interactions, sleepiness, and liver injury.',
    topics: [['Review the actual product', 'If you already use CBD or are considering it, bring the product label and your full medication list to a pharmacist or prescriber. Ask about sedation, interactions, and any ingredients you should check.']],
    links: [['FDA consumer guide to CBD', 'https://www.fda.gov/consumers/consumer-updates/what-you-need-know-and-what-were-working-find-out-about-products-containing-cannabis-or-cannabis']],
  },
  {
    id: 'nervous-system',
    title: 'The Dysregulated Nervous System',
    hint: 'recognize patterns and choose a gentler next step',
    intro: 'GABA helps quiet brain activity, like a brake. Glutamate supports excitation, and noradrenaline helps the body respond to stress. With regular benzodiazepine use, the nervous system adapts. Changes in dose can leave it temporarily more reactive while it adjusts. It can feel involuntary and intensely physical, even when you follow your taper plan closely.',
    topics: [
      ['Gentle ways to lower the load', 'Talk with your prescriber about holding at a Rest Point if symptoms flare. Try dimming lights, stepping away from screens, sitting with your feet on the floor, or holding something comfortably cool or warm. If comfortable, let your belly relax as you breathe and allow a slow, easy exhale. Small daily anchors like regular meals, hydration, and wake times can help you feel oriented. A short, easy daylight walk is optional if you feel steady. If you feel dizzy or unsteady, sit down and ask for help.'],
      ['What can add to the load', 'Ask about postponing the next reduction if you feel overwhelmed or are trying to meet a calendar date. Consider stepping away from intense workouts, chaotic settings, and late-night scrolling if they make you feel worse. Avoid adding energy drinks or extra caffeine or nicotine to push through symptoms. Ask your care team about alcohol and check with a pharmacist before trying any “GABA” or calming supplement. Discuss any change in dose with your prescriber.'],
      ['Have other causes checked', 'Persistent palpitations, dizziness, or major mood changes deserve medical evaluation. Symptoms can have more than one cause. Bring the timing, severity, and recent medicine changes to your care team.'],
    ],
    links: [['ASAM Patient Guide', sources.patient], ['ASAM Joint Clinical Practice Guideline', sources.guideline],
      ['NICE NG215 on identifying withdrawal', sources.niceRecommendations + '#identifying-and-managing-withdrawal-symptoms']],
  },
].map(guide => ({ ...guide, categories: [] }));
