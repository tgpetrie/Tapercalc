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
