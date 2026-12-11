import React, { useId } from 'react';
import { DrawnFigure, NumbersTable, Readout, ShapeChart, pct, useWidth } from './LibraryChart.jsx';
import { CROSSOVER_DAYS, LONG_ACTING, SHORT_ACTING, WAVE_CUT_DAYS, compassProjection, crossoverSwitch,
  equivalenceSpread, measuringSteps, swing, wavePattern } from './libraryFigures.js';
import { ASAM_EQUIVALENTS } from './equivalents.js';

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


export function MeasuringStepsFigure() {
  const { exact, tablet, liquid } = measuringSteps();
  const steps = exact.length - 1;
  const series = [
    { key: 'exact', label: 'The planned 10% steps', values: exact, kind: 'line' },
    { key: 'tablet', label: 'Tablet pieces', values: tablet },
    { key: 'liquid', label: 'Measured liquid', values: liquid },
  ];
  return <DrawnFigure id="measuring" title="Why small steps can need a liquid"
    caption={<>The dotted line is a route that takes 10% of the latest amount each time, starting from half
      the starting dose. When every amount has to be made from tablet pieces (here a piece is an eighth of
      the starting dose), the route stalls for weeks and then drops by a whole piece: a quarter, a third,
      a half and finally all of what is left. A liquid measured to 1% of the starting dose can follow the
      plan closely. These are illustrations; what can be measured depends on the products your pharmacy
      can supply and the syringe you are given.</>}
    after={<NumbersTable caption="The same route made from tablet pieces or measured liquid, as a percent of the starting dose"
      head={['Step', 'Planned', 'Tablet pieces', 'Measured liquid']}
      rows={exact.map((value, i) => [i === 0 ? 'Start' : String(i), pct(value), pct(tablet[i]), pct(liquid[i])])} />}>
    {({ drawn, run }) => <ShapeChart xMax={steps} xEnd={`step ${steps}`} yMax={50} drawn={drawn} run={run} legend
      yTicks={[[0, '0%'], [25, '25%'], [50, '50%']]} title="Amount, as a share of the starting dose" series={series}
      describe="Three versions of the same route. The planned steps form a smooth falling curve. Measured liquid follows it closely. Tablet pieces stay flat for several steps at a time, then fall by a whole piece, ending with a drop from an eighth of the starting dose to zero." />}
  </DrawnFigure>;
}

// Ashton's estimate as a multiple of VA/DoD's, one hairline row per medicine
// on a log scale from half to double.
function SpreadChart({ rows, drawn, run }) {
  const [ref, width] = useWidth();
  const id = useId().replace(/:/g, '');
  const rowH = 30;
  const nameW = width < 420 ? 118 : 150;
  const left = nameW + 12;
  const right = 16;
  const top = 8;
  const height = top + rows.length * rowH + 30;
  const plotW = width - left - right;
  const x = ratio => left + (plotW * (Math.log2(ratio) + 1)) / 2;
  return <div className="taper-chart" ref={ref}>
    <svg className={`taper-chart__plot${drawn ? ' is-drawn' : ''}`} key={run} width={width} height={height}
      viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={`${id}-d`}>
      <desc id={`${id}-d`}>{`For ${rows.filter(row => row.low === 1 && row.high === 1).length} of ${rows.length} medicines the two references agree. The rest differ by up to a factor of two in either direction.`}</desc>
      <defs><clipPath id={`${id}-clip`}>
        <rect className="taper-chart__reveal" x={left - 8} y="0" width={plotW + 16} height={height} />
      </clipPath></defs>
      {[[0.5, 'half'], [1, 'the same'], [2, 'double']].map(([ratio, label]) => <g key={ratio} className="taper-chart__grid">
        <line x1={x(ratio)} x2={x(ratio)} y1={top} y2={top + rows.length * rowH} strokeDasharray={ratio === 1 ? undefined : '2 3'} />
        <text x={x(ratio)} y={height - 8} textAnchor="middle">{label}</text>
      </g>)}
      {rows.map((row, i) => {
        const cy = top + i * rowH + rowH / 2;
        return <g key={row.id} className="taper-spread__row">
          <line className="taper-spread__rule" x1="0" x2={width} y1={top + (i + 1) * rowH} y2={top + (i + 1) * rowH} />
          <text className="taper-spread__name" x="0" y={cy + 4}>{row.name}</text>
          <g clipPath={`url(#${id}-clip)`} className="taper-chart__series--spread">
            {row.low !== row.high && <line className="taper-chart__line" x1={x(row.low)} x2={x(row.high)} y1={cy} y2={cy} />}
            <circle className="taper-spread__dot" cx={x(row.low)} cy={cy} r="4.5" />
            {row.low !== row.high && <circle className="taper-spread__dot" cx={x(row.high)} cy={cy} r="4.5" />}
          </g>
        </g>;
      })}
    </svg>
  </div>;
}

const times = ratio => `${Math.round(ratio * 100) / 100}×`;

export function EquivalenceSpreadFigure() {
  const rows = equivalenceSpread(ASAM_EQUIVALENTS);
  return <DrawnFigure id="equivalence-spread" title="How far apart the two references are"
    caption={<>Each row places Ashton’s estimate beside the VA/DoD one for the same medicine. A dot on the
      center line means they agree. A dot at half or double means one reference suggests twice as much as
      the other, and a line means Ashton gives a range. The gap is one reason equivalents are a starting
      point for a conversation with your prescriber, never a conversion to use on your own.</>}
    after={<NumbersTable caption="Ashton’s estimate as a multiple of VA/DoD’s"
      head={['Medicine', 'VA/DoD (mg)', 'Ashton (mg)', 'Ashton ÷ VA/DoD']}
      rows={ASAM_EQUIVALENTS.map((entry, i) => [entry.name, String(entry.vaDodMg),
        entry.ashtonMinMg === entry.ashtonMaxMg ? String(entry.ashtonMinMg) : `${entry.ashtonMinMg}–${entry.ashtonMaxMg}`,
        rows[i].low === rows[i].high ? times(rows[i].low) : `${times(rows[i].low)}–${times(rows[i].high)}`])} />}>
    {({ drawn, run }) => <>
      <p className="taper-chart__title">Ashton’s estimate as a multiple of VA/DoD’s, medicine by medicine</p>
      <SpreadChart rows={rows} drawn={drawn} run={run} />
    </>}
  </DrawnFigure>;
}

export const LIBRARY_FIGURES = {
  'crossover-levels': CrossoverLevelsFigure,
  'crossover-switch': CrossoverSwitchFigure,
  waves: WavesFigure,
  projection: CompassProjectionFigure,
  measuring: MeasuringStepsFigure,
  'equivalence-spread': EquivalenceSpreadFigure,
};

export function LibraryFigures({ names = [] }) {
  return names.map(name => {
    const Figure = LIBRARY_FIGURES[name];
    return Figure ? <Figure key={name} /> : null;
  });
}
