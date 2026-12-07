export const SYMPTOM_TAGS = [
  { id: 'breathing', label: 'Trouble breathing', level: 'emergency' },
  { id: 'seizure', label: 'Seizure', level: 'emergency' },
  { id: 'suicidal', label: 'Suicidal thoughts / chemical SI', level: 'immediate' },
  { id: 'harm', label: 'Thoughts of harming someone else', level: 'immediate' },
  { id: 'delirium', label: 'Delirium tremens', level: 'immediate' },
  { id: 'hallucinations', label: 'Hallucinations / psychosis', level: 'immediate' },
  { id: 'mood', label: 'Catatonia, mania, or severe worsening depression', level: 'immediate' },
  { id: 'heart', label: 'Chest pain, palpitations, or fast heartbeat', level: 'prompt' },
  { id: 'confusion', label: 'Confusion or severe agitation / restlessness', level: 'prompt' },
];

export function symptomLabels(tags = []) {
  return SYMPTOM_TAGS.filter(tag => tags.includes(tag.id)).map(tag => tag.label);
}

// Urgent warning signs, most urgent first. UrgentGuidance (Today, Hard Day)
// and the Library's escalation list both render these words.
export const URGENT_TIERS = [
  { level: 'emergency', label: 'Emergency care now', icon: 'tier-emergency',
    action: 'Call 911 in the U.S. or go to the nearest emergency department immediately.',
    signs: 'Trouble breathing, including after taking opioids or alcohol, or a seizure.' },
  { level: 'immediate', label: 'Get help right away', icon: 'tier-now',
    action: 'Contact a healthcare professional or crisis service immediately.',
    signs: 'Thoughts of suicide or harming someone else, delirium tremens (which can involve shaking, chills, sweating, and an irregular heartbeat), hallucinations or psychosis, catatonia, mania, or severe worsening depression. If you or someone else is in immediate danger, call your local emergency number.' },
  { level: 'prompt', label: 'Get checked promptly', icon: 'tier-prompt',
    action: 'Seek prompt medical evaluation.',
    signs: 'Chest pain, heart palpitations, fast heartbeat, confusion, or severe agitation or restlessness.' },
];
