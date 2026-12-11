import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';
import { addDays, freshState, todayISO } from '../src/compass/model.js';
import { openLibraryCard } from './library-helpers.js';

async function seed(page, { medication, dose, percent, formulation, targetDose = 0 }) {
  const today = todayISO();
  const state = freshState({ medication, dose, startDate: addDays(today, -10), routePlanned: true,
    strategy: { percent, intervalDays: 14, targetDose, minStepFloor: 0.1, formulation } });
  state.theme = 'light';
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
    localStorage.setItem('compass.theme.v1', 'light');
  }, state);
  await page.goto('/');
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Path', exact: true }).click();
}

const HYBRID = { type: 'hybrid', strength: 5, scoring: 0.5, release: 'immediate', concentration: 1, syringeSize: 5, graduation: 0.1, verified: true };

test('Path rows break each step into tablet pieces and liquid, with notes in an inline disclosure', async ({ page }) => {
  await seed(page, { medication: 'Diazepam', dose: 10, percent: 10, formulation: HYBRID });
  const steps = page.locator('.upcoming-step');
  await expect(steps.first().locator('.upcoming-step__measure')).toHaveText('one and a half 5 mg tablets + 1.5 mL liquid');
  // Whole tablet plus liquid only: no split, so the trigger is the shorter label.
  await expect(steps.nth(2).locator('.upcoming-step__measure')).toHaveText('one 5 mg tablet + 2.3 mL liquid');
  await expect(steps.first().locator('summary')).toHaveText('Pill & liquid notes');
  await expect(steps.nth(2).locator('summary')).toHaveText('How to measure');

  const disclosure = steps.first().locator('details.measure-notes');
  await expect(disclosure).not.toHaveAttribute('open', '');
  await steps.first().locator('summary').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The syringe is drawn to the row's volume and the tablet schematic shows the score line.
  await expect(disclosure.getByRole('img', { name: /Liquid portion plunger at 1.5 mL on a 5 mL oral syringe with 0.1 mL graduations/ })).toBeVisible();
  await expect(disclosure.getByRole('img', { name: /5 mg tablet with a score line/ })).toBeVisible();
  await expect(disclosure).toContainText('never a kitchen spoon');
  await expect(disclosure).toContainText('The label should read 1 mg/mL');
  await expect(disclosure).toContainText('Ask your prescriber or pharmacist before splitting any tablet');
  await expect(disclosure).toContainText('don’t cut a large batch ahead');
});

test('measurement cues never animate or transition', async ({ page }) => {
  await seed(page, { medication: 'Diazepam', dose: 10, percent: 10, formulation: HYBRID });
  await page.locator('.upcoming-step summary').first().click();
  const moving = await page.locator('.measure-notes, .measure-notes *, .pieces, .pieces *').evaluateAll(elements =>
    elements.filter(element => {
      const style = getComputedStyle(element);
      return style.animationName !== 'none' || style.transitionDuration.split(',').some(duration => parseFloat(duration) > 0);
    }).length);
  expect(moving).toBe(0);
});

test('extended-release tablets are never shown as a split', async ({ page }) => {
  await seed(page, { medication: 'Venlafaxine XR', dose: 150, percent: 25,
    formulation: { type: 'tablet', strength: 75, scoring: 0.5, release: 'modified' } });
  const text = await page.locator('.upcoming-step__measure').allInnerTexts();
  expect(text.join('\n')).not.toMatch(/½|half/);
  const flagged = page.locator('.upcoming-step').filter({ hasText: 'needs a split · ask first' }).first();
  await flagged.locator('summary').click();
  await expect(flagged).toContainText('should not be split or opened unless your prescriber or pharmacist says so');
});

test('Plan measures the first step in pieces and never splits an extended-release tablet', async ({ page }) => {
  await seed(page, { medication: 'Venlafaxine XR', dose: 150, percent: 25,
    formulation: { type: 'tablet', strength: 75, scoring: 0.5, release: 'modified' }, targetDose: 75 });
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Plan', exact: true }).click();
  await page.getByRole('button', { name: 'My route' }).click();
  const first = page.locator('.draft-first-step');
  await expect(first.locator('.pieces__line')).toContainText('1 × 75 mg');
  await expect(first.locator('.pieces__line')).toContainText('Needs a split · ask first');
  await expect(first.locator('.pieces__line')).not.toContainText('½');
});

test('the clinician printout never calls an extended-release tablet splittable', async ({ page }) => {
  await seed(page, { medication: 'Venlafaxine XR', dose: 150, percent: 25,
    formulation: { type: 'tablet', strength: 75, scoring: 0.5, release: 'modified' }, targetDose: 75 });
  await page.getByRole('button', { name: 'Clinician Printout', exact: true }).click();
  const printout = page.locator('.summary');
  await expect(printout).toContainText('75 mg tablets · do not split unless the prescriber or pharmacist approves');
  await expect(printout).not.toContainText('scored halves');
  await printout.getByRole('checkbox', { name: 'Include dose schedule' }).check();
  await expect(printout).toContainText('Needs a split · ask first');
});

test('small liquid volumes ask for a syringe-line check', async ({ page }) => {
  await seed(page, { medication: 'Escitalopram', dose: 1, percent: 25,
    formulation: { type: 'liquid', concentration: 1, syringeSize: 1, graduation: 0.01, verified: true } });
  const small = page.locator('.upcoming-step').filter({ hasText: /0\.[0-4]\d* mL liquid/ }).first();
  await small.locator('summary').click();
  await expect(small).toContainText('is a small volume. Ask your pharmacist to show you the exact line on your syringe');
});

test('the Library keeps the full measuring and splitting guide', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
  await page.getByRole('spinbutton').first().fill('10');
  await page.getByRole('button', { name: 'Continue to my record' }).click();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Library', exact: true }).click();
  await page.getByRole('searchbox').fill('split tablet');
  await openLibraryCard(page, 'Measuring Liquids & Splitting Tablets').catch(async () => {
    await page.getByRole('button', { name: 'Open tool' }).click();
  });
  const guide = page.locator('.measuring-guide');
  await expect(guide.getByRole('heading', { name: 'Measuring Liquids & Splitting Tablets' })).toBeVisible();
  await expect(guide.getByRole('img')).toHaveCount(3);
  await expect(guide).toContainText('extended-release or modified-release tablets');
  await expect(guide).toContainText('Confirm the concentration');
});
