import React from 'react';
import { DrawnFigure, NumbersTable, Readout, ShapeChart, pct } from './LibraryChart.jsx';
import { CROSSOVER_DAYS, LONG_ACTING, SHORT_ACTING, WAVE_CUT_DAYS, compassProjection, crossoverSwitch,
  swing, wavePattern } from './libraryFigures.js';

/**
 * Figures for Library pages, by name. A page lists them in `figures` in
 * librarySections.js. Each is an illustration with a written description,
 * a caption and a table, and none of them models a particular medicine.
 */

const ofAverage = level => `${Math.round(level * 2)}%`;

function CrossoverLevelsFigure() {
  const short = swing(SHORT_ACTING);
  const long = swing(LONG_ACTING);
  const series = [
    { key: 'short', label: 'Short-acting', points: SHORT_ACTING, kind: 'line' },
    { key: 'long', label: 'Long-acting', points: LONG_ACTING, kind: 'line' },
  ];
  return <DrawnFigure id="crossover-levels" title="Why a longer-acting medicine can smooth the day"
    caption={<>A medicine that leaves the body quickly rises and falls between doses, even when it is taken three
      times a day. One that leaves slowly stays closer to its average. This is the reason a prescriber may
      suggest crossing over before a taper. The curves are a sketch, not a model of any medicine.</>}
    after={<NumbersTable caption="Level over a day, as a share of each medicine’s average"
      head={['Medicine', 'Lowest', 'Highest']}
      rows={[['Short-acting, three times a day', ofAverage(short.low), ofAverage(short.high)],
        ['Long-acting, once a day', ofAverage(long.low), ofAverage(long.high)]]} />}>
    {({ drawn, run }) => <>
      <ShapeChart xMax={72} xStart="0 h" xEnd="72 hours" yMax={80} drawn={drawn} run={run} height={190} legend
        yTicks={[[0, 'none'], [50, 'average']]} title="Level in the blood over three days" series={series}
        describe={`The short-acting medicine rises and falls three times a day, between about ${ofAverage(short.low)} and ${ofAverage(short.high)} of its average. The long-acting one stays between about ${ofAverage(long.low)} and ${ofAverage(long.high)}.`} />
      <Readout rows={[
        ['Short-acting', `swings from about ${ofAverage(short.low)} to ${ofAverage(short.high)} of its average`],
        ['Long-acting', `stays between about ${ofAverage(long.low)} and ${ofAverage(long.high)}`],
      ]} />
    </>}
  </DrawnFigure>;
}

function CrossoverSwitchFigure() {
  const { original, incoming, together } = crossoverSwitch();
  const series = [
    { key: 'together', points: together },
    { key: 'original', label: 'First medicine', points: original },
    { key: 'incoming', label: 'Second medicine', points: incoming, labelNudge: 16 },
  ];
  return <DrawnFigure id="crossover-switch" title="A gradual crossover, a quarter at a time"
    caption={<>The first medicine is replaced a quarter at a time by an equivalent amount of the second, so the
      total stays level while the switch happens. The taper itself starts once the switch has settled.
      Timing and amounts are set by the prescriber; equivalent amounts are estimates, and longer-acting
      medicines can build up, especially in older adults.</>}
    after={<NumbersTable caption="A crossover in four changes, as a percent of the starting amount"
      head={['Day', 'First medicine', 'Second medicine', 'Together']}
      rows={CROSSOVER_DAYS.map((day, i) => [String(day), pct(original[i][1]), pct(incoming[i][1]), pct(together[i][1])])} />}>
    {({ drawn, run }) => <ShapeChart xMax={15} xStart="day 0" xEnd="day 15" drawn={drawn} run={run}
      title="Share of the starting amount, in equivalent terms" series={series}
      notes={[{ x: 0.4, y: 100, text: 'Together', anchor: 'start', dy: -7 }]}
      describe="Over twelve days the first medicine falls from 100% to zero in four equal changes while the second rises from zero to 100%. Together they stay at 100% throughout." />}
  </DrawnFigure>;
}

function WavesFigure() {
  const { dose, symptoms } = wavePattern();
  const peakIn = (from, to) => symptoms.filter(([day]) => day >= from && day <= to)
    .reduce((best, point) => (point[1] > best[1] ? point : best));
  const [waveDay, waveLevel] = peakIn(50, 75);
  const rules = WAVE_CUT_DAYS.map(day => ({ x: day }));
  // The two charts share one time axis, so their plots line up.
  const pads = { padLeft: 56, padRight: 100 };
  return <DrawnFigure id="waves" title="One made-up stretch of waves and windows"
    caption={<>Each dotted line is a cut. Here the harder stretch arrives some days after each cut, rises,
      and settles again, and the weeks of the hold bring a steadier window. Real patterns are rarely this
      tidy: waves can come late, last longer or arrive without a cut. Noting dates in Today is what lets
      you and your prescriber see your own pattern.</>}
    after={<NumbersTable caption="The illustration week by week"
      head={['Week', 'Dose', 'How it felt (0 easier, 100 harder)']}
      rows={Array.from({ length: 17 }, (_, week) => {
        const day = week * 7;
        const onDose = dose.filter(([d]) => d <= day).at(-1)[1];
        return [String(week), pct(onDose), String(Math.round(symptoms[day][1]))];
      })} />}>
    {({ drawn, run }) => <>
      <ShapeChart xMax={112} xStart="week 0" xEnd="week 16" drawn={drawn} run={run} height={140} {...pads}
        title="Dose, as a share of the starting dose" yMax={100} rules={rules}
        yTicks={[[0, '0%'], [100, '100%']]}
        series={[{ key: 'dose', label: 'Dose', points: dose }]}
        describe="Three cuts of 10% each, at weeks 1, 4 and 7, then the dose holds level." />
      <ShapeChart xMax={112} xStart="week 0" xEnd="week 16" drawn={drawn} run={run} {...pads}
        title="How the days felt" yMax={100} rules={rules}
        yTicks={[[0, 'easier'], [100, 'harder']]}
        series={[{ key: 'symptom', label: 'How it felt', points: symptoms, kind: 'line' }]}
        notes={[{ x: waveDay, y: waveLevel, text: 'wave', dy: -8 }, { x: 96, y: symptoms[96][1], text: 'window', dy: -16 }]}
        describe="After each cut the line rises some days later and then settles. The third rise is the largest. During the hold it eases into a lower, steadier stretch." />
    </>}
  </DrawnFigure>;
}

function CompassProjectionFigure() {
  const { walked, ahead, points, rests, todayWeek } = compassProjection();
  const futureRest = rests.find(([from]) => from >= todayWeek);
  const restDose = points.find(([week]) => week === futureRest[0])[1];
  return <DrawnFigure id="projection" title="How a route is drawn"
    caption={<>The solid line is what was recorded. The dashed line is the pencil: a projection worked out
      again each time you look, from where you are today. Each cut here is 10% of the latest amount,
      rounded to something you can measure, with a four-week rest point after every four cuts. Change
      the plan and only the pencil moves; the past stays as it was walked.</>}
    after={<NumbersTable caption="The illustrated route, as a percent of the starting dose"
      head={['Week', 'Amount', 'Part']}
      rows={points.slice(0, -1).map(([week, amount]) => [String(week), pct(amount), week < todayWeek ? 'recorded' : 'in pencil'])} />}>
    {({ drawn, run }) => <ShapeChart xMax={40} xStart="week 0" xEnd="week 40" drawn={drawn} run={run} height={210}
      title="Amount, as a share of the starting dose" rules={[{ x: todayWeek, label: 'today' }]}
      series={[
        { key: 'walked', style: 'past', label: 'Recorded', points: walked, labelAt: 2, labelSide: 'below' },
        { key: 'ahead', style: 'future', label: 'In pencil', points: ahead, labelAt: 28, labelSide: 'above' },
      ]}
      notes={[{ x: (futureRest[0] + futureRest[1]) / 2, y: restDose, text: 'rest point', dy: -22 }]}
      describe="A staircase that falls a little at each cut. The part before today is solid. The part after today is dashed and includes flat four-week rest points after every four cuts." />}
  </DrawnFigure>;
}

export const LIBRARY_FIGURES = {
  'crossover-levels': CrossoverLevelsFigure,
  'crossover-switch': CrossoverSwitchFigure,
  waves: WavesFigure,
  projection: CompassProjectionFigure,
};

export function LibraryFigures({ names = [] }) {
  return names.map(name => {
    const Figure = LIBRARY_FIGURES[name];
    return Figure ? <Figure key={name} /> : null;
  });
}
