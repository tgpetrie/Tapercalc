import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildElevation, ELEVATION_HEIGHT, ELEVATION_WIDTH, settledRestDays } from './elevationGeometry.js';

const startDate = '2026-11-20';
const origin = { kind: 'start', date: startDate, dose: 10 };

function coordinates(path) {
  assert.ok(path);
  const commands = path.match(/[MHV][^MHV]+/g);
  assert.equal(commands.join(''), path);
  let point = [0, 0];
  return commands.map(command => {
    const values = command.slice(1).trim().split(/\s+/).map(Number);
    assert.ok(values.every(Number.isFinite));
    if (command.startsWith('M')) point = values;
    else if (command.startsWith('H')) point = [values[0], point[1]];
    else point = [point[0], values[0]];
    assert.ok(point[0] >= 0 && point[0] <= ELEVATION_WIDTH);
    assert.ok(point[1] >= 0 && point[1] <= ELEVATION_HEIGHT);
    return point;
  });
}

test('elevation starts with a level horizon for an empty record, a single day and an unrecorded baseline', () => {
  for (const options of [
    { events: [] },
    { events: [origin] },
    { events: [origin, { date: startDate, kind: 'cut', dose: 8 }] },
    { events: [origin], baselineRecorded: false },
  ]) {
    const terrain = buildElevation({ startDate, today: startDate, ...options });
    assert.equal(terrain.future, '');
    assert.ok(coordinates(terrain.past).every(([, y]) => y === terrain.todayY));
  }
});

test('recorded cuts lower the elevation proportionally and the draft connects at today', () => {
  const today = '2026-12-03';
  const events = [origin, { date: '2026-11-24', kind: 'cut', dose: 8 }, { date: today, kind: 'cut', dose: 7 }];
  const terrain = buildElevation({ startDate, today, events, steps: [{ date: '2026-12-07', dose: 6 }] });
  const past = coordinates(terrain.past);
  const drops = past.slice(1).map(([, y], index) => y - past[index][1]).filter(Boolean);
  assert.equal(drops.length, 2);
  assert.ok(drops.every(drop => drop > 0));
  assert.ok(Math.abs(drops[0] - drops[1] * 2) < 1e-9);
  assert.deepEqual(past.at(-1), [terrain.todayX, terrain.todayY]);
  assert.deepEqual(coordinates(terrain.future)[0], past.at(-1));
});

test('Rest Points shade the held terrain and an open Rest Point replaces draft steps with a level fade', () => {
  const today = '2026-12-03';
  const hold = { date: '2026-11-29', kind: 'hold', dose: 10 };
  const steps = [{ date: '2026-12-08', dose: 8 }];
  const scheduled = buildElevation({ startDate, today, events: [origin, { ...hold, lengthDays: 7 }], steps });
  const open = buildElevation({ startDate, today, events: [origin, { ...hold, isOpenEnded: true }], steps, openEnded: true });
  assert.ok(scheduled.rests[0].x + scheduled.rests[0].width > scheduled.todayX);
  assert.equal(open.rests[0].x + open.rests[0].width, open.todayX);
  assert.equal(open.rests[0].y, open.todayY);
  assert.ok(coordinates(open.future).every(([, y]) => y === open.todayY));
  assert.ok(coordinates(scheduled.future).some(([, y]) => y > scheduled.todayY));
});

test('elevation scrubbing maps recorded and draft dates onto the terrain', () => {
  const today = '2026-12-03';
  const cut = { date: '2026-11-24', kind: 'cut', dose: 8 };
  const events = [origin, cut];
  const steps = [{ date: '2026-12-07', dose: 6 }];
  const terrain = buildElevation({ startDate, today, events, steps });
  const recorded = terrain.pointAtOffset(4);
  const draft = terrain.pointAtOffset(terrain.lastOffset);
  assert.equal(terrain.referenceDose, origin.dose);
  assert.equal(recorded.date, cut.date);
  assert.equal(recorded.dose, 8);
  assert.equal(recorded.projected, false);
  assert.equal(terrain.offsetAtX(recorded.x), 4);
  assert.equal(draft.date, steps[0].date);
  assert.equal(draft.dose, 6);
  assert.equal(draft.projected, true);
  assert.equal(terrain.offsetAtX(draft.x), terrain.lastOffset);
  const open = buildElevation({ startDate, today, events, steps, openEnded: true });
  assert.equal(open.offsetAtX(ELEVATION_WIDTH), open.todayOffset);
});

test('a settled Rest Point marks one full day at the held dose', () => {
  const hold = { date: '2026-12-02', kind: 'hold', dose: 10, isOpenEnded: true };
  assert.deepEqual([...settledRestDays([origin, hold], '2026-12-02')], []);
  assert.deepEqual([...settledRestDays([origin, hold], '2026-12-03')], ['2026-12-03']);
  assert.deepEqual([...settledRestDays([origin, hold, { date: '2026-12-03', kind: 'cut', dose: 8 }], '2026-12-03')], []);
});
