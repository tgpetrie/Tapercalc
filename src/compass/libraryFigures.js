/**
 * Illustrative numbers for the charts on Crossing Over, Windows & Waves and
 * How Compass calculates. Like taperShapes.js they describe shapes only:
 * amounts are a percent of a starting dose and none of it models a
 * particular medicine or person.
 */

const HOURS_PER_POINT = 0.5;

/**
 * Level in the blood over the last `windowHours` of a long run of regular
 * doses, with first-order absorption and elimination. Scaled so the average
 * level is 50 (on a 0–100 chart), which makes two medicines comparable.
 */
export function steadyLevels({ halfLifeHours, everyHours, windowHours = 72, absorbPerHour = 1.2, days = 30 }) {
  const k = Math.LN2 / halfLifeHours;
  const dt = 0.05;
  const total = days * 24;
  let gut = 0;
  let body = 0;
  const samples = [];
  const doseTimes = new Set(Array.from({ length: Math.floor(total / everyHours) + 1 }, (_, i) => Math.round((i * everyHours) / dt)));
  for (let tick = 0; tick * dt <= total; tick += 1) {
    if (doseTimes.has(tick)) gut += 1;
    const absorbed = gut * absorbPerHour * dt;
    gut -= absorbed;
    body += absorbed - body * k * dt;
    const hour = tick * dt;
    const since = hour - (total - windowHours);
    if (since >= -1e-9 && Math.abs(since / HOURS_PER_POINT - Math.round(since / HOURS_PER_POINT)) < 1e-6) {
      samples.push([Math.round(since * 10) / 10, body]);
    }
  }
  const mean = samples.reduce((sum, [, level]) => sum + level, 0) / samples.length;
  return samples.map(([hour, level]) => [hour, (50 * level) / mean]);
}

export function swing(points) {
  const levels = points.map(([, level]) => level);
  return { low: Math.min(...levels), high: Math.max(...levels) };
}

// A short-acting medicine taken three times a day, and a long-acting one taken
// once a day, at the same average level.
export const SHORT_ACTING = steadyLevels({ halfLifeHours: 5, everyHours: 8, absorbPerHour: 2 });
export const LONG_ACTING = steadyLevels({ halfLifeHours: 72, everyHours: 24 });

/**
 * A gradual switch over two weeks: the first medicine is replaced a quarter at
 * a time by an equivalent amount of the second. Points are [day, percent].
 */
export const CROSSOVER_DAYS = [0, 3, 6, 9, 12];
export function crossoverSwitch(endDay = 15) {
  const quarters = CROSSOVER_DAYS.map((day, i) => [day, 100 - 25 * i]);
  const original = [...quarters];
  const incoming = quarters.map(([day, left]) => [day, 100 - left]);
  original.push([endDay, 0]);
  incoming.push([endDay, 100]);
  const together = original.map(([day, left], i) => [day, left + incoming[i][1]]);
  return { original, incoming, together };
}

/**
 * One made-up stretch of sixteen weeks: three 10% cuts, then a hold. Symptom
 * intensity rises some days after each cut (a wave), settles, and eases
 * further during the hold (a window). Points are [day, value].
 */
export const WAVE_CUT_DAYS = [7, 28, 49];
export function wavePattern(days = 112) {
  const dose = [[0, 100]];
  WAVE_CUT_DAYS.forEach((day, i) => dose.push([day, 100 * 0.9 ** (i + 1)]));
  dose.push([days, 100 * 0.9 ** WAVE_CUT_DAYS.length]);
  const bump = (t, delay, width, height) => (t <= delay ? 0 : height * ((t - delay) / width) * Math.exp(1 - (t - delay) / width));
  const symptoms = [];
  for (let day = 0; day <= days; day += 1) {
    const baseline = day < 60 ? 24 : 24 - 12 * Math.min(1, (day - 60) / 36);
    const waves = bump(day, WAVE_CUT_DAYS[0] + 2, 5, 22) + bump(day, WAVE_CUT_DAYS[1] + 3, 6, 34) + bump(day, WAVE_CUT_DAYS[2] + 4, 8, 40);
    symptoms.push([day, Math.min(96, baseline + waves)]);
  }
  return { dose, symptoms };
}

/**
 * A projected route as Compass draws it: 10% of the latest dose every two
 * weeks, rounded to a measurable amount, with a four-week rest point after
 * every four cuts. Points are [week, percent] and split at today.
 */
export function compassProjection({ weeks = 40, everyWeeks = 2, share = 10, restEvery = 4, restWeeks = 4, measure = 0.5, todayWeek = 14 } = {}) {
  const points = [[0, 100]];
  let dose = 100;
  let week = 0;
  let cuts = 0;
  while (week + everyWeeks <= weeks) {
    week += everyWeeks;
    dose = Math.round((dose * (1 - share / 100)) / measure) * measure;
    points.push([week, dose]);
    cuts += 1;
    if (cuts % restEvery === 0) week += restWeeks;
  }
  if (points.at(-1)[0] < weeks) points.push([weeks, dose]);
  const atToday = points.filter(([w]) => w <= todayWeek).at(-1)[1];
  const walked = [...points.filter(([w]) => w < todayWeek), [todayWeek, atToday]];
  const ahead = [[todayWeek, atToday], ...points.filter(([w]) => w > todayWeek)];
  const rests = [];
  for (let i = 1; i < points.length; i += 1) {
    if (points[i][0] - points[i - 1][0] > everyWeeks) rests.push([points[i - 1][0], points[i][0]]);
  }
  return { points, walked, ahead, rests, todayWeek };
}

/**
 * The end of a 10% proportional route, from half the starting dose, when each
 * amount has to be made from tablet pieces (an eighth of the starting dose
 * here) or can be measured from a liquid (to 1% of the starting dose).
 * Points are [step, percent].
 */
export function measuringSteps({ from = 50, share = 10, steps = 20, piece = 12.5, liquid = 1 } = {}) {
  const exact = Array.from({ length: steps + 1 }, (_, i) => from * (1 - share / 100) ** i);
  const roundTo = unit => value => Math.round(value / unit) * unit;
  return {
    exact,
    tablet: exact.map(roundTo(piece)),
    liquid: exact.map(roundTo(liquid)),
    piece,
    liquidUnit: liquid,
  };
}

/** Ashton's estimate as a multiple of the VA/DoD one, for each medicine. */
export function equivalenceSpread(entries) {
  return entries.map(entry => ({
    id: entry.id,
    name: entry.name,
    low: entry.ashtonMinMg / entry.vaDodMg,
    high: entry.ashtonMaxMg / entry.vaDodMg,
  }));
}

/**
 * The waves illustration seen week by week from the outside, for the
 * caregivers page. Each week is a harder stretch (the line is high), a
 * settling one (coming down from a wave) or a steadier one.
 */
export const HARDER_FROM = 45;
export const STEADIER_BELOW = 30;

export function supportWeeks(weeks = 16) {
  const { symptoms } = wavePattern(weeks * 7);
  return Array.from({ length: weeks + 1 }, (_, week) => {
    const level = symptoms[week * 7][1];
    const stretch = level >= HARDER_FROM ? 'harder' : level < STEADIER_BELOW ? 'steadier' : 'settling';
    return { week, day: week * 7, level, stretch };
  });
}
