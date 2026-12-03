import React, { useState } from 'react';
import { peakTiming, summarizeCheckIns, TIMING_BUCKETS } from './patternStats.js';

const weekRate = phase => phase.days ? (7 * phase.symptomDays / phase.days).toFixed(1) : '—';
const percent = (count, total) => Math.round(count * 100 / total);
const namedCounts = rows => rows.map(row => `${row.label} (${row.count} days)`).join(' · ');

export default function PatternStats({ state, today }) {
  const [days, setDays] = useState(30);
  const stats = summarizeCheckIns(state, days, today);
  const { trackedDays, symptoms, phases, prnDays, prnTiming, steadyActivities } = stats;
  const { near, other } = prnTiming;
  return <section className="pattern-stats num">
    <h2>Pattern &amp; Statistics Summary</h2>
    <label className="check-in-field">Window
      <select value={days} onChange={event => setDays(Number(event.target.value))}>
        <option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={0}>All time</option>
      </select>
    </label>
    <p>{trackedDays ? `${trackedDays} checked-in ${trackedDays === 1 ? 'day' : 'days'} in this window.` : 'No daily check-ins in this window yet.'}</p>
    {trackedDays > 0 && <>
      <h3>Top logged symptoms</h3>
      {symptoms.length === 0 ? <p>No symptoms logged in these check-ins.</p> : <ul className="pattern-bars">
        {symptoms.map(symptom => <li key={symptom.label}>
          <div className="pattern-bar__caption"><strong>{symptom.label}</strong><span>{symptom.count} · {symptom.percent}%</span></div>
          <div className="pattern-bar" aria-hidden="true"><span style={{ width: `${symptom.percent}%` }} /></div>
          <details className="pattern-timing">
            <summary>{symptom.peaks.length > 1 ? 'Most logged windows' : 'Most logged window'} · {peakTiming(symptom)}</summary>
            <dl>{TIMING_BUCKETS.map((bucket, index) => <div key={bucket.label}>
              <dt>{bucket.label}</dt><dd>{symptom.timing[index]}</dd>
            </div>)}</dl>
          </details>
        </li>)}
      </ul>}
      <h3>Cut periods &amp; Rest Points</h3>
      <dl className="pattern-phases">
        <div><dt>During cut periods</dt><dd>{weekRate(phases.cutting)} symptom days per 7 check-ins ({phases.cutting.days} check-ins)</dd></div>
        <div><dt>During Rest Points</dt><dd>{weekRate(phases.resting)} symptom days per 7 check-ins ({phases.resting.days} check-ins)</dd></div>
      </dl>
      <p className="check-in-muted">Cut periods include the day of a recorded reduction and the next 14 days, excluding Rest Point days.</p>
      <h3>As-needed meds &amp; supports</h3>
      <p>As-needed or supplemental meds were logged on {prnDays} of {trackedDays} checked-in days.</p>
      {prnDays > 0 && <p>{near.days && other.days
        ? `${percent(near.logged, near.days)}% of check-ins in days 0–7 after a recorded cut included a PRN med, and ${percent(other.logged, other.days)}% of other check-ins did.`
        : 'The two timing groups both need check-ins before their PRN rates can be compared.'}</p>}
      {steadyActivities.length > 0 && <p>Most logged activities on steadier days (Rest Points or days outside a cut period) · {namedCounts(steadyActivities.slice(0, 3))}</p>}
    </>}
    <p className="check-in-muted">These patterns are personal observations to help you and your prescriber spot what pace and supports work best—not a medical diagnosis.</p>
  </section>;
}

export function RecentPatterns({ state, today }) {
  const recent = summarizeCheckIns(state, 30, today);
  const longer = summarizeCheckIns(state, 90, today);
  const stats = recent.trackedDays ? recent : longer;
  const days = recent.trackedDays ? 30 : 90;
  if (!longer.trackedDays) return null;
  return <section className="clinical-patterns" aria-label="Recent Symptom & Support Patterns">
    <strong>Recent Symptom &amp; Support Patterns (Last 30–90 Days)</strong>
    <p>Last {days} days · {stats.trackedDays} check-ins.
      {stats.symptoms.length > 0 ? ` Top symptoms: ${namedCounts(stats.symptoms.slice(0, 3))}.` : ' No symptoms logged.'}
    </p>
    {stats.symptoms[0] && <p>Peak timing for {stats.symptoms[0].label} · {peakTiming(stats.symptoms[0])}.</p>}
    {stats.medications.length > 0 && <p>Most logged as-needed or supplemental meds · {namedCounts(stats.medications.slice(0, 3))}.</p>}
    {longer.urgent.length > 0 && <p className="urgent-guidance"><strong>Urgent symptoms logged in last 90 days</strong>{' '}
      {longer.urgent.map(({ date, label }) => `${date} (${label})`).join(' · ')}</p>}
  </section>;
}
