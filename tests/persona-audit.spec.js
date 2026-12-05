import { readFile, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { checkContrast as strictContrast } from './contrast-helper.js';
import { addDays, commitStrategy, freshState, todayISO } from '../src/compass/model.js';

/**
 * Persona usability audit. Each persona walks the built app with real
 * clicks from a realistic starting point. The audit records every tap,
 * every field typed, every tap that needed a scroll first, and every tap
 * target smaller than 44 x 44 px, then fails only on hard problems:
 * page-level horizontal scroll, WCAG AA contrast, or a missing outcome.
 * Each persona saves its action log and screenshots as test artifacts.
 */

const audits = new WeakMap();

function auditor(page, persona) {
  const log = { persona, taps: 0, selections: 0, fields: 0, scrolledTaps: 0, scrolledFields: 0, smallTargets: [], steps: [], milestones: {} };
  audits.set(page, log);
  async function measure(locator) {
    await locator.waitFor({ state: 'visible' });
    return locator.evaluate(element => {
      const target = element.labels?.[0] || element.closest('button, summary, a') || element;
      const box = target.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, width: box.width, height: box.height, viewport: innerHeight };
    });
  }
  return {
    log,
    async tap(locator, why) {
      const box = await measure(locator);
      const scrolled = box.top < 0 || box.bottom > box.viewport;
      if (scrolled) log.scrolledTaps++;
      if (box.width < 44 || box.height < 44) log.smallTargets.push(`${why} (${Math.round(box.width)}×${Math.round(box.height)})`);
      await locator.click();
      log.taps++;
      log.steps.push(`${log.taps}. ${why}${scrolled ? ' [scroll first]' : ''}`);
    },
    async fill(locator, value, why) {
      const box = await measure(locator);
      if (box.top < 0 || box.bottom > box.viewport) log.scrolledFields++;
      await locator.fill(value);
      log.fields++;
      log.steps.push(`   typed "${value}" into ${why}`);
    },
    async select(locator, value, why) {
      const box = await measure(locator);
      await locator.selectOption(value);
      log.selections++;
      log.steps.push(`   selected ${why}${box.top < 0 || box.bottom > box.viewport ? ' [scroll first]' : ''}`);
    },
    async mark(name) {
      const order = Object.keys(log.milestones).length + 1;
      const file = `${order}-${name.replaceAll(' ', '-')}.png`;
      await page.screenshot({ path: test.info().outputPath(file), animations: 'disabled' });
      log.milestones[name] = { clicks: log.taps, screenshot: file };
    },
    note(text) {
      log.steps.push(`   note: ${text}`);
    },
  };
}

async function noHorizontalScroll(page, context) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth,
  }));
  expect(scroll, `${context}: page scrolls sideways`).toBeLessThanOrEqual(client);
}

// Theme changes and page entries fade; jump every finite animation to its end before measuring.
async function checkContrast(page, context) {
  await page.evaluate(() => document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).forEach(animation => animation.finish()));
  await strictContrast(page, context);
}

const nav = (page, name) => page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name, exact: true });
const header = (page, name) => page.getByRole('banner').getByRole('button', { name });

test.afterEach(async ({ page }, testInfo) => {
  const log = audits.get(page);
  if (!log) return;
  const path = testInfo.outputPath('persona-audit.json');
  await writeFile(path, JSON.stringify(log, null, 2));
  await testInfo.attach('persona audit', { path, contentType: 'application/json' });
});

test('Elena · 375px · Nightstand · rough night, Rest Point, symptom exercise', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const today = todayISO();
  const record = commitStrategy(
    freshState({ medication: 'Alprazolam', dose: 1, startDate: addDays(today, -40), doseSchedule: ['morning', 'bedtime'] }),
    { shape: 'percent', percent: 10, intervalDays: 14, distribution: 'step', targetDose: 0, anchor: { date: addDays(today, -40), dose: 1 } },
    addDays(today, -40));
  await page.addInitScript(state => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(state));
  }, record);
  await page.goto('/');
  const elena = auditor(page, 'Elena');
  const root = page.locator('html');

  // She opens the app at 3 AM. The header toggle goes Dark → Nightstand without passing through Light.
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await elena.tap(header(page, 'Switch to nightstand mode'), 'Header theme toggle (Dark → Nightstand)');
  await expect(root).toHaveAttribute('data-theme', 'nightstand');
  await expect(page.getByRole('group', { name: 'Visual variation' })).toHaveCount(0);
  await elena.mark('nightstand');
  await noHorizontalScroll(page, 'Elena Today');
  await checkContrast(page, 'Elena Today in Nightstand');

  await elena.tap(page.getByRole('group', { name: 'How are you feeling today?' }).getByRole('button', { name: 'Rough' }), 'Feeling: Rough');
  await expect(page.getByRole('group', { name: 'How are you feeling today?' }).getByRole('button', { name: 'Rough' }))
    .toHaveAttribute('aria-pressed', 'true');
  const checkIn = page.locator('details.daily-check-in');
  await elena.tap(checkIn.locator('summary').first(), 'Open the collapsed daily check-in');
  await elena.tap(checkIn.getByRole('group', { name: 'Context (optional)' }).getByRole('button', { name: 'Poor Sleep' }), 'Context: Poor Sleep');
  await expect(checkIn.getByRole('group', { name: 'Context (optional)' }).getByRole('button', { name: 'Poor Sleep' }))
    .toHaveAttribute('aria-pressed', 'true');
  await checkContrast(page, 'Elena expanded daily check-in in Nightstand');
  await elena.mark('rough and poor sleep logged');

  await elena.tap(page.getByRole('button', { name: 'Having a hard day?' }), 'Having a hard day?');
  await expect(page.getByRole('heading', { name: 'A hard day.' })).toBeVisible();
  await noHorizontalScroll(page, 'Elena Hard Day');
  await checkContrast(page, 'Elena Hard Day in Nightstand');
  const restSection = page.getByRole('region', { name: 'Rest Point' });
  const openForm = restSection.getByRole('button', { name: /Rest Point/i }).first();
  await elena.tap(openForm, 'Open the Rest Point form');
  await elena.tap(page.getByRole('button', { name: 'Log Rest Point' }), 'Log Rest Point (14-day default)');
  await expect(restSection.getByRole('status')).toHaveText('Rest Point logged.');
  await elena.mark('rest point logged');

  await elena.tap(nav(page, 'Library'), 'Library tab');
  await noHorizontalScroll(page, 'Elena Library');
  await checkContrast(page, 'Elena Library in Nightstand');
  await elena.tap(page.getByRole('button', { name: /02 Body & Symptoms/ }), 'Filter: 02 Body & Symptoms');
  const card = page.locator('.library-entry').filter({ has: page.getByRole('button', { name: /The Dysregulated Nervous System/ }) });
  await elena.tap(card.getByRole('button', { name: /The Dysregulated Nervous System/ }), 'Expand "The Dysregulated Nervous System"');
  await elena.tap(card.getByRole('button', { name: /^Open / }), 'Open guide');
  const panic = page.getByRole('region', { name: 'Panic & air hunger' });
  await elena.tap(panic.getByRole('button', { name: 'Exercise →' }), 'Panic & air hunger: Exercise →');
  const dialog = page.getByRole('dialog', { name: 'Panic & air hunger' });
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(375);
  await checkContrast(page, 'Elena exercise dialog in Nightstand');
  await elena.mark('exercise open');
});

test('Arthur · 1280px · Light · guest calculator, Lorazepam, NICE, prescriber worksheet', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const arthur = auditor(page, 'Arthur');
  const root = page.locator('html');

  await arthur.tap(header(page, 'Switch to nightstand mode'), 'Header theme toggle (Dark → Nightstand)');
  await arthur.tap(header(page, 'Switch to light mode'), 'Header theme toggle (Nightstand → Light)');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await checkContrast(page, 'Arthur Home in Light');
  await arthur.tap(header(page, 'Sign in'), 'Sign in');
  await arthur.tap(page.getByRole('dialog').getByRole('button', { name: 'Continue as guest' }), 'Continue as guest');
  await arthur.mark('guest');
  // Guest entry lands on record setup, which offers a way to try numbers first.
  await arthur.tap(page.getByRole('button', { name: 'Explore the calculator without a record →' }), 'Explore the calculator without a record');
  const medicationPicker = page.getByRole('combobox', { name: 'Medication', exact: true });
  await expect(medicationPicker).toBeVisible();
  await noHorizontalScroll(page, 'Arthur Calculator');
  await checkContrast(page, 'Arthur Calculator in Light');
  await arthur.select(medicationPicker, 'lorazepam', 'Medication dropdown: Lorazepam (Ativan)');
  await arthur.fill(page.getByRole('spinbutton', { name: 'Starting daily dose' }), '2', 'Starting daily dose');
  await expect(page.getByRole('region', { name: 'Lorazepam reference' })).toContainText('≈ 10–20 mg');
  await arthur.tap(page.getByRole('button', { name: 'Gentler' }), 'What-if: Gentler');
  await expect(page.getByRole('status').filter({ hasText: /^Gentler: 5%/ })).toContainText('is already selected.');
  await arthur.mark('gentler explained');

  await arthur.tap(nav(page, 'Library'), 'Library tab');
  await checkContrast(page, 'Arthur Library in Light');
  const foundations = page.getByRole('region', { name: 'Tapering Foundations & Clinical Guidelines', exact: true });
  await arthur.tap(foundations.getByRole('button', { name: /NICE NG215/ }), 'NICE NG215 guide door');
  await expect(page.getByRole('heading', { name: 'What NICE NG215 Actually Says About Safe Tapering' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Source & Attribution' })).toBeVisible();
  await checkContrast(page, 'Arthur NICE guide in Light');
  await arthur.mark('NICE NG215');

  await arthur.tap(page.getByRole('button', { name: 'Open Prescriber Worksheet' }), 'Open Prescriber Worksheet (from the NICE guide)');
  const preview = page.getByRole('button', { name: /Preview & Customize Prescriber Worksheet/ });
  if (await preview.isVisible().catch(() => false)) await arthur.tap(preview, 'Preview & Customize Prescriber Worksheet');
  await expect(page.getByRole('heading', { name: 'Prescriber Discussion & Taper Plan Worksheet' })).toBeVisible();
  const sheet = page.locator('.printable-tool');
  await expect(sheet).toContainText('Plan lines come from your calculator draft');
  await expect(sheet.getByText(/^Medication Lorazepam \(Ativan\)/)).toBeVisible();
  await expect(sheet.getByRole('textbox', { name: 'Current daily dose' })).toHaveValue('2 mg');
  await expect(sheet.getByRole('textbox', { name: 'Taper pace' })).toHaveValue('5% of the current dose every 4 weeks (calculator draft)');
  await expect(sheet.getByText(/^Current taper pace 5% of the current dose every 4 weeks \(calculator draft\)/)).toBeVisible();
  await expect(sheet.locator('p').filter({ hasText: /^Logged doses, last 30 days/ })).toHaveText(/^Logged doses, last 30 days _+$/);
  await noHorizontalScroll(page, 'Arthur worksheet');
  await checkContrast(page, 'Arthur worksheet preview in Light');
  await arthur.mark('worksheet preview');
});

test('Marcus · 1280px · Dark · Clonazepam liquid, inline hold edit, calendar, backup', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const marcus = auditor(page, 'Marcus');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await marcus.tap(page.getByRole('button', { name: 'Start a taper record' }), 'Start a taper record');
  await marcus.select(page.getByRole('combobox', { name: 'Medication', exact: true }), 'Clonazepam', 'Medication dropdown: Clonazepam');
  await marcus.fill(page.getByRole('spinbutton').first(), '0.5', 'Current daily dose');
  await marcus.tap(page.getByRole('button', { name: 'Continue to my record' }), 'Continue to my record');
  await marcus.tap(nav(page, 'Calculator'), 'Calculator tab');
  await noHorizontalScroll(page, 'Marcus Calculator');
  await checkContrast(page, 'Marcus Calculator in Dark');
  await expect(page.getByRole('spinbutton', { name: 'Starting daily dose' })).toHaveValue('0.5');
  await expect(page.getByRole('slider', { name: 'Percent reduction' })).toHaveValue('10');
  const draftOptions = page.getByText('Draft options', { exact: true });
  if (await draftOptions.isVisible().catch(() => false)) await marcus.tap(draftOptions, 'Open Draft options');
  await marcus.tap(page.getByText('Formulation and dose slots', { exact: true }), 'Open Formulation and dose slots');
  await marcus.tap(page.getByRole('radio', { name: 'Oral liquid', exact: true }), 'Formulation: Oral liquid');
  await marcus.tap(page.getByRole('button', { name: '0.1 mg/mL' }), 'Concentration preset: 0.1 mg/mL');
  await expect(page.getByRole('radio', { name: '5 mL', exact: true })).toBeChecked();
  await marcus.tap(page.getByRole('checkbox', { name: 'Measurements verified with my pharmacist or prescriber' }), 'Confirm pharmacist-verified measurement');
  // Percent steps never reach 0 mg alone. The calculator asks for a minimum measurable step before tracking.
  await marcus.tap(page.getByRole('button', { name: 'Review for tracking' }), 'Review for tracking (blocked: needs a minimum measurable step)');
  await expect(page.getByRole('alert')).toContainText('minimum measurable step');
  const floor = page.getByRole('spinbutton', { name: 'Minimum measurable step' });
  await expect(floor).toBeFocused();
  await expect(floor).toBeInViewport();
  await expect(floor).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Use 0.001 mg' })).toBeVisible();
  marcus.note('Blocked once by design: the error focuses the blank minimum-measurable-step field beside "To 0 mg". His verified liquid offers "Use 0.001 mg" with a confirm-with-your-pharmacist note; he types his own value instead.');
  await marcus.fill(floor, '0.01', 'Minimum measurable step');
  const syringe = page.getByRole('img', { name: 'Daily total plunger at 4.5 mL on a 5 mL oral syringe with 0.01 mL graduations' });
  await expect(syringe).toBeVisible();
  await expect(syringe.locator('.syringe__major, .syringe__minor')).toHaveCount(501);
  await expect(syringe.locator('.syringe__label')).toHaveText('4.5 mL');
  expect(await syringe.locator('.syringe__plunger').first().evaluate(element =>
    parseFloat(element.style.getPropertyValue('--plunger-travel')))).toBeCloseTo(138.6);
  await syringe.scrollIntoViewIfNeeded();
  await marcus.mark('liquid set');
  await marcus.tap(page.getByRole('button', { name: 'Review for tracking' }), 'Review for tracking');
  await marcus.tap(page.getByRole('button', { name: 'track this route', exact: true }), 'track this route');
  await marcus.tap(nav(page, 'Today'), 'Today tab (to see the syringe)');
  const plunger = page.getByRole('img', { name: /plunger at [\d.]+ mL/ }).first();
  await expect(plunger).toHaveAttribute('aria-label', 'Daily total plunger at 5 mL on a 5 mL oral syringe with 0.01 mL graduations');
  await expect(plunger.locator('.syringe__major, .syringe__minor')).toHaveCount(501);
  marcus.note(`Today readout: ${await plunger.getAttribute('aria-label')}`);
  await marcus.mark('syringe readout');

  await marcus.tap(nav(page, 'Path'), 'Path tab');
  await checkContrast(page, 'Marcus Path in Dark');
  const steps = page.getByRole('region', { name: 'Upcoming steps' });
  await marcus.tap(steps.getByRole('button', { name: /^Edit step 3 / }), 'Edit step 3');
  const hold = steps.getByRole('spinbutton', { name: 'Hold at this dose (days)' });
  await expect(hold).toHaveValue('28');
  await marcus.fill(hold, '35', 'Hold at this dose (days)');
  await marcus.tap(steps.getByRole('button', { name: 'Save step' }), 'Save step');
  await expect(steps.getByRole('status')).toHaveText('Step 3 saved. The rest of the route kept its doses.');
  await expect(steps.locator('.upcoming-step').nth(2)).toContainText('holds 35 days');
  await marcus.mark('step 3 hold edited');

  await marcus.tap(page.getByRole('button', { name: 'Calendar', exact: true }), 'Timeline | Calendar: Calendar');
  await expect(page.locator('.calendar-cell').first()).toBeVisible();
  await checkContrast(page, 'Marcus Calendar in Dark');
  await noHorizontalScroll(page, 'Marcus Calendar');
  await marcus.mark('calendar');

  await marcus.tap(page.getByRole('banner').getByRole('button', { name: /Settings/ }), 'Settings');
  const exporting = page.waitForEvent('download');
  await marcus.tap(page.getByRole('button', { name: 'Export Local Backup (.json)' }), 'Export Local Backup (.json)');
  const download = await exporting;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  const record = backup.plans.find(plan => plan.drugName === 'Clonazepam');
  expect(Object.values(record.snapshot.stepEdits)).toEqual([expect.objectContaining({ holdShift: 7 })]);
  await expect(page.getByText('Your logs stay on this device—export a backup anytime')).toBeVisible();
  await checkContrast(page, 'Marcus Settings in Dark');
  await marcus.mark('backup exported');
});
