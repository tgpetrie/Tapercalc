import React, { useState } from 'react';
import { DrawnFigure, NumbersTable, Readout, ShapeChart, StepButtons } from './LibraryChart.jsx';
import { WAVE_CUT_DAYS, supportWeeks, wavePattern } from './libraryFigures.js';

/**
 * The fuller "For Families, Friends & Caregivers" page: a wave seen from the
 * outside, what people around a taper often notice, and practical help for
 * harder and steadier stretches. Written for the person supporting, without
 * dosing advice, and always leaving the choices with the person tapering.
 */

const WEEKS = supportWeeks();
const LAST_WEEK = WEEKS.length - 1;

export const STRETCHES = {
  harder: {
    label: 'A harder stretch',
    help: 'Quiet company, fewer questions and practical jobs, such as a meal, a lift or the pharmacy run. Ask before offering advice.',
  },
  settling: {
    label: 'Settling after a wave',
    help: 'Let the pace stay where it is. Small plans that can be cancelled without guilt. Ask what helped, if they want to talk about it.',
  },
  steadier: {
    label: 'A steadier stretch',
    help: 'Ordinary life: a walk, a film, plans made together. A good time to ask what support they would like on the next hard stretch.',
  },
};

export function SupportWaveFigure() {
  const [week, setWeek] = useState(9);
  const { symptoms } = wavePattern();
  const now = WEEKS[week];
  const peak = WEEKS.reduce((best, entry) => (entry.level > best.level ? entry : best));
  const rules = WAVE_CUT_DAYS.map(day => ({ x: day }));
  const pick = day => setWeek(Math.max(0, Math.min(LAST_WEEK, Math.round(day / 7))));
  return <DrawnFigure id="support-wave" title="A wave, seen from the outside"
    caption={<>One made-up stretch of four months. Each dotted line is a cut, and the solid line marks the week you are looking at. Some days after a cut the
      days can get harder, then settle, and during a hold they often grow steadier. From the outside you may
      only see the evenings: cancelled plans, short sleep, a shorter fuse. Tap the chart or move week by week
      to see what kind of help often fits each stretch. Real patterns are rarely this tidy.</>}
    after={<NumbersTable caption="The illustration week by week"
      head={['Week', 'How it felt (0 easier, 100 harder)', 'Stretch']}
      rows={WEEKS.map(entry => [String(entry.week), String(Math.round(entry.level)), STRETCHES[entry.stretch].label])} />}>
    {({ drawn, run }) => <>
      <ShapeChart xMax={112} xStart="week 0" xEnd="week 16" drawn={drawn} run={run} height={180}
        title="How the days might feel, from easier to harder" yMax={100} rules={rules}
        yTicks={[[0, 'easier'], [100, 'harder']]} active={now.day} onPick={pick} padRight={88}
        series={[{ key: 'symptom', label: 'How it felt', points: symptoms, kind: 'line' }]}
        notes={[{ x: peak.day, y: peak.level, text: 'harder stretch', dy: -10 }, { x: 98, y: symptoms[98][1], text: 'steadier', dy: -24 }]}
        describe="After each of three cuts the line rises some days later and then settles. The third rise is the largest. During the hold that follows it eases into a lower, steadier stretch." />
      <StepButtons step={week} max={LAST_WEEK} onStep={setWeek} unit="week" label="Move through the weeks"
        describe={value => `Week ${value} of ${LAST_WEEK}`} />
      <Readout live rows={[
        [`Week ${week}`, STRETCHES[now.stretch].label],
        ['Help that often fits', STRETCHES[now.stretch].help],
      ]} />
    </>}
  </DrawnFigure>;
}

function Rows({ items, onOpenSection }) {
  return <ul className="taper-practice">
    {items.map(([title, hint, open]) => <li key={title}>
      {open
        ? <button type="button" className="taper-practice__title taper-practice__open" onClick={() => onOpenSection(open)}>{title}</button>
        : <span className="taper-practice__title">{title}</span>}
      <span className="taper-practice__hint">{hint}</span>
    </li>)}
  </ul>;
}

const NOTICE = [
  ['Lighter or broken sleep', 'Waking often, early mornings, or tiredness that a nap does not fix.'],
  ['Sound, light or crowds feel like too much', 'A busy shop or a loud room can be hard to stay in for long.'],
  ['Worry, irritability or tears without an obvious reason', 'Feelings can arrive stronger than the situation. It is rarely about you.'],
  ['Plans changed at short notice', 'A good morning can turn. Saying no is often how the person paces a hard day.'],
  ['Forgetting things or losing a thread', 'Concentration can come and go. Writing things down helps both of you.'],
  ['Body symptoms', 'Muscle tension, headaches, stomach upset or dizziness are commonly described, and they are real even when nothing shows.'],
];

const HARDER_DAY = [
  ['Offer two simple choices', 'Quiet company or a meal left at the door. Let them pick either one, or neither.'],
  ['Take on one practical job', 'A lift, the school run, the pharmacy, a load of washing. One finished job can mean more than a long talk.'],
  ['Keep the room calm', 'Lower lights, less noise, fewer questions. Sitting nearby without needing to talk counts.'],
  ['Believe what they tell you', 'Symptoms can be strong even when the person looks fine. Listening without fixing is help.'],
];

const STEADIER_DAY = [
  ['Make ordinary plans', 'A walk, a film, a meal out. Plans that can change if the day does.'],
  ['Ask what helped last time', 'If they would like, note it in Today so it is there on the next hard day.'],
  ['Agree a signal for hard days', 'A word or a short text that means “I need quiet, not questions”, so neither of you has to explain in the moment.'],
];

const APPOINTMENTS = [
  ['Offer to come along', 'NICE suggests prescribers ask whether the person would like a family member, carer or someone close with them at appointments. The person decides.'],
  ['Help keep the record', 'Notes on dates, sleep and symptoms make a visit easier. The daily log can be printed and brought along.', 'print-journal'],
  ['Let them lead', 'They choose what is shared and what is decided. You can ask questions they want asked.'],
];

const PRESSURE = [
  ['Asking when it will be over', 'Timelines differ widely from person to person, and holds are part of the route.'],
  ['Comparing with someone else’s taper', 'Another person’s pace or story says little about this one.'],
  ['Urging a faster pace, or stopping all at once', 'Stopping suddenly can be dangerous. Any change in dose is agreed with the prescriber.'],
  ['Treating a hold or a step back as going backwards', 'Slowing down or returning to a dose that was manageable is a planned part of many tapers.'],
];

const YOURSELF = [
  ['Rest is part of supporting', 'A long taper is a long stretch for the people around it too. Your sleep and time off matter.'],
  ['Share the load', 'A few friends who each take one job, a meal or a lift, can carry more than one person alone.'],
  ['Find people who understand', 'Peer groups for families and carers, and directories of support, are gathered in Find Care.', 'people'],
];

export default function CaregiverGuide({ onOpenSection }) {
  return <div className="taper-shapes caregiver-guide">
    <section aria-labelledby="carer-outside-title">
      <h3 id="carer-outside-title">What a taper can look like from the outside</h3>
      <p>
        Most of a taper happens where no one can see it. The person may look well and still be having a hard
        day. Harder stretches, often called waves, tend to come some days after a cut and then settle. Steadier
        stretches, often called windows, tend to follow. Knowing the shape makes it easier to offer the right
        kind of help at the right time.
      </p>
    </section>

    <SupportWaveFigure />

    <section aria-labelledby="carer-notice-title">
      <h3 id="carer-notice-title">What you might notice</h3>
      <Rows items={NOTICE} onOpenSection={onOpenSection} />
    </section>

    <section aria-labelledby="carer-help-title">
      <h3 id="carer-help-title">Ways to help</h3>
      <h4 className="caregiver-guide__group">On a harder day</h4>
      <Rows items={HARDER_DAY} onOpenSection={onOpenSection} />
      <h4 className="caregiver-guide__group">On a steadier day</h4>
      <Rows items={STEADIER_DAY} onOpenSection={onOpenSection} />
      <h4 className="caregiver-guide__group">Around appointments</h4>
      <Rows items={APPOINTMENTS} onOpenSection={onOpenSection} />
    </section>

    <section aria-labelledby="carer-pressure-title">
      <h3 id="carer-pressure-title">What can add pressure</h3>
      <p>These come from care and worry, and they are easy to say. They can also make a hard day heavier.</p>
      <Rows items={PRESSURE} onOpenSection={onOpenSection} />
    </section>

    <section aria-labelledby="carer-yourself-title">
      <h3 id="carer-yourself-title">Looking after yourself too</h3>
      <Rows items={YOURSELF} onOpenSection={onOpenSection} />
    </section>

    <p className="taper-shapes__note">
      The chart is an illustration, not a forecast. Every taper differs, and waves can come late, last
      longer or arrive without a cut. If something feels different from the usual pattern, the signs below
      say when to get help quickly.
    </p>
  </div>;
}
