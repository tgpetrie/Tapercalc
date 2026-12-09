import React, { useId } from 'react';
import { CURATED_VIDEOS } from '../data/resources.js';
import { VIDEO_METADATA } from '../data/videoMetadata.js';
import { SYMPTOM_EXERCISES } from './symptomExercises.js';
import { SourceAttribution } from './ClinicalGuide.jsx';

export function SymptomExerciseCard({ symptom, onOpen }) {
  const title = useId();
  const { title: name, summary } = SYMPTOM_EXERCISES[symptom];
  return <section className="symptom-exercise-card" aria-labelledby={title}>
    <div>
      <h4 id={title}>{name}</h4>
      <p>{summary}</p>
    </div>
    <button className="margin-link symptom-exercise-card__action" type="button"
      aria-describedby={title} onClick={() => onOpen(symptom)}>Exercise →</button>
  </section>;
}

/**
 * An exercise opens as its own quiet page, not a modal: the same shape as a
 * guide, with a back link to wherever it was opened from. Library moves focus
 * to the heading when the page opens.
 */
export function SymptomExercisePage({ symptom, backLabel = '← Back to Library', onBack, onNavigate }) {
  const exercise = SYMPTOM_EXERCISES[symptom];
  const [videoId, offset] = exercise.video;
  const video = CURATED_VIDEOS.find(entry => entry.id === videoId);
  const chapter = VIDEO_METADATA[videoId]?.chapters?.find(([seconds]) => seconds === offset);

  return <div className="reading symptom-exercise-page">
    <button className="back-link" type="button" onClick={onBack}>{backLabel}</button>
    <h2>{exercise.title}</h2>
    <h3>What’s happening</h3>
    <p>{exercise.happening}</p>
    {exercise.care && <aside className="caution">{exercise.care}</aside>}
    <h3>Targeted exercises</h3>
    {exercise.exercises.map(([name, ...steps]) => <section className="symptom-exercise-steps" key={name}>
      <h4>{name}</h4>
      <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
    </section>)}
    <h3>Other resources</h3>
    <ul className="symptom-exercise-links">
      <li><button className="margin-link" type="button" onClick={() => onNavigate(exercise.guide[0])}>{exercise.guide[1]}</button></li>
      <li><button className="margin-link" type="button" onClick={() => onNavigate(`video/${videoId}${chapter ? `/${offset}` : ''}`)}>
        {chapter ? `Video chapter · ${chapter[1]} (${video.source})` : `Video · ${video.title}`}
      </button></li>
    </ul>
    <SourceAttribution links={exercise.sources} />
  </div>;
}
