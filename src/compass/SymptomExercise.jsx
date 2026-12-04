import React, { useId, useLayoutEffect, useRef } from 'react';
import { CURATED_VIDEOS } from '../data/resources.js';
import { VIDEO_METADATA } from '../data/videoMetadata.js';
import { SYMPTOM_EXERCISES } from './symptomExercises.js';

export function SymptomExerciseCard({ symptom, onOpen }) {
  const title = useId();
  const { title: name, summary } = SYMPTOM_EXERCISES[symptom];
  return <section className="symptom-exercise-card" aria-labelledby={title}>
    <div>
      <h4 id={title}>{name}</h4>
      <p>{summary}</p>
    </div>
    <button className="door symptom-exercise-card__action" type="button"
      aria-haspopup="dialog" aria-describedby={title} onClick={event => onOpen(symptom, event.currentTarget)}>Exercise →</button>
  </section>;
}

export function SymptomExerciseDialog({ symptom, trigger, onClose, onNavigate }) {
  const title = useId();
  const ref = useRef(null);
  const exercise = SYMPTOM_EXERCISES[symptom];
  const [videoId, offset] = exercise.video;
  const video = CURATED_VIDEOS.find(entry => entry.id === videoId);
  const chapter = VIDEO_METADATA[videoId]?.chapters?.find(([seconds]) => seconds === offset);

  useLayoutEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    return () => { if (trigger.isConnected) trigger.focus({ preventScroll: true }); };
  }, [trigger]);

  return <dialog className="clinical-dialog symptom-exercise-dialog" ref={ref} aria-labelledby={title} onClose={onClose}>
    <header className="symptom-exercise-dialog__header">
      <h2 id={title}>{exercise.title}</h2>
      <button className="door" type="button" autoFocus onClick={() => ref.current.close()}><span aria-hidden="true">× </span>Close</button>
    </header>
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
      {exercise.sources.map(([name, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{name}</a></li>)}
    </ul>
  </dialog>;
}
