import { expect, test } from '@playwright/test';
import { addDays, commitStrategy, freshState, todayISO } from '../src/compass/model.js';

async function seedGuest(page, state) {
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, state);
  await page.goto('/');
}

function trackedRoute(doseSchedule = ['morning']) {
  const today = todayISO();
  const start = addDays(today, -20);
  const record = freshState({ medication: 'Clonazepam', dose: 1, startDate: start, doseSchedule });
  return commitStrategy(record, { shape: 'percent', percent: 10, intervalDays: 14, distribution: 'step', targetDose: 0.5,
    anchor: { date: today, dose: 1 } }, today);
}

test('Today logs context triggers and checks off split doses with a between-dose rise', async ({ page }) => {
  await seedGuest(page, trackedRoute(['morning', 'midday', 'bedtime']));
  const doses = page.getByRole('region', { name: 'Today’s doses' });
  await expect(doses.getByRole('button', { name: /Morning/ })).toHaveAttribute('aria-pressed', 'false');
  await doses.getByRole('button', { name: /Morning/ }).click();
  await expect(doses.getByRole('button', { name: /Morning/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(doses.getByRole('button', { name: /Morning/ })).toContainText('Taken');
  await doses.getByRole('button', { name: /Symptoms rising between doses/ }).click();
  await expect(doses).toContainText(/Between-dose rise at .* after Morning dose/);

  const checkIn = page.locator('details.daily-check-in');
  await checkIn.locator('summary').first().click();
  const context = checkIn.getByRole('group', { name: 'Context (optional)' });
  await context.getByRole('button', { name: 'Poor Sleep' }).click();
  await context.getByRole('button', { name: 'Caffeine' }).click();
  await expect(context.getByRole('button', { name: 'Poor Sleep' })).toHaveAttribute('aria-pressed', 'true');
  await expect(context.getByRole('button', { name: 'Caffeine' })).toHaveAttribute('aria-pressed', 'true');
  await expect(checkIn.getByLabel('2 logged items')).toBeVisible();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Today’s doses' }).getByRole('button', { name: /Morning/ })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('details.daily-check-in summary').first().click();
  await expect(page.getByRole('group', { name: 'Context (optional)' }).getByRole('button', { name: 'Caffeine' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Path', exact: true }).click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await page.locator('.calendar-cell[aria-current="date"]').click();
  const day = page.locator('.calendar-day-card');
  await expect(day).toContainText('Poor Sleep · Caffeine');
  await expect(day).toContainText('Doses checked off');
});

test('Path edits one step inline, keeps later doses, and can undo it', async ({ page }) => {
  await seedGuest(page, trackedRoute());
  await page.getByRole('button', { name: 'Path', exact: true }).click();
  const steps = page.getByRole('region', { name: 'Upcoming steps' });
  const rows = steps.locator('.upcoming-step');
  const before = await rows.locator('strong').allTextContents();
  await steps.getByRole('button', { name: /^Edit step 3 / }).click();
  await steps.getByRole('spinbutton', { name: 'Hold at this dose (days)' }).fill('28');
  await steps.getByRole('button', { name: 'Save step' }).click();
  await expect(steps.getByRole('status')).toHaveText('Step 3 saved. The rest of the route kept its doses.');
  await expect(rows.nth(2)).toContainText('holds 28 days');
  await expect(rows.nth(2)).toContainText('Edited');
  const doses = async () => (await rows.locator('strong').allTextContents());
  expect(await doses()).toEqual(before);
  await page.reload();
  await page.getByRole('button', { name: 'Path', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Upcoming steps' }).locator('.upcoming-step').nth(2)).toContainText('holds 28 days');

  await page.getByRole('button', { name: /^Edit step 2 / }).click();
  await page.getByRole('spinbutton', { name: 'Dose at this step (mg)' }).fill('0.5');
  await page.getByRole('button', { name: 'Save step' }).click();
  await expect(page.getByRole('alert')).toContainText('Enter a dose between');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Undo edits to step 3' }).click();
  await expect(page.getByRole('region', { name: 'Upcoming steps' }).locator('.upcoming-step').nth(2)).toContainText('holds 14 days');
});
