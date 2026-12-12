import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';
import { addDays, addRestPoint, freshState, todayISO } from '../src/compass/model.js';

async function seedGuest(page, state) {
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, state);
  await page.goto('/');
}

const dateLabel = date => new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(`${date}T12:00:00`));

test('Today checks the dose slots of a tracked route and timestamps a between-dose symptom', async ({ page }) => {
  const today = todayISO();
  await seedGuest(page, freshState({ medication: 'Diazepam', dose: 3, startDate: today, routePlanned: true,
    strategy: { shape: 'linear', amount: 0.25, intervalDays: 14, targetDose: 2, slots: { Morning: 1, Bedtime: 2 }, targetSlot: 'Morning' } }));
  const doses = page.getByRole('region', { name: 'Today’s doses' });
  const morning = doses.getByRole('button', { name: /^Morning · 1 mg/ });
  await expect(doses.getByRole('button', { name: /^Bedtime · 2 mg/ })).toBeVisible();
  await morning.click();
  await expect(morning).toHaveAttribute('aria-pressed', 'true');
  await doses.getByRole('button', { name: /Symptoms rising between doses/ }).click();
  await expect(doses.getByText(/Between-dose rise at .*after Morning dose/)).toBeVisible();
});

test('Today starts collapsed, escalates an urgent tag immediately, and exports the saved check-in', async ({ page }, testInfo) => {
  const today = todayISO();
  await seedGuest(page, freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(today, -10) }));
  const checkIn = page.locator('details.daily-check-in');
  await expect(checkIn).not.toHaveAttribute('open', '');
  await expect(checkIn.getByRole('button', { name: 'Suicidal thoughts (SI)' })).toBeHidden();
  await checkIn.locator('summary').first().click();
  const urgent = checkIn.getByRole('button', { name: 'Suicidal thoughts (SI)', exact: true });
  await urgent.click();
  const alert = checkIn.getByRole('alert');
  await expect(alert).toContainText('Contact your prescriber or a crisis service immediately.');
  await expect(alert.getByRole('link', { name: 'call 988' })).toBeVisible();
  await urgent.click();
  await expect(alert).toHaveCount(0);
  await urgent.click();
  await checkIn.getByRole('button', { name: 'Add custom symptom' }).click();
  await checkIn.getByRole('textbox', { name: 'Symptom name' }).fill('Ear pressure');
  await checkIn.getByRole('radio', { name: 'Sage' }).check();
  await checkIn.getByRole('button', { name: 'Add & log' }).click();
  await checkIn.getByRole('button', { name: 'Add med', exact: true }).click();
  await checkIn.getByRole('textbox', { name: 'Medication name' }).fill('Migraine medication');
  await checkIn.getByRole('button', { name: 'Add & log' }).click();
  const doseNote = checkIn.getByRole('textbox', { name: 'Dose or note for Migraine medication (optional)' });
  await doseNote.fill('One logged dose');
  await doseNote.press('Tab');
  await checkIn.getByRole('button', { name: 'Short walk', exact: true }).click();
  await checkIn.locator('summary').first().click();
  await expect(checkIn.getByLabel('4 logged items')).toBeVisible();
  await page.reload();
  await expect(page.locator('details.daily-check-in').getByLabel('4 logged items')).toBeVisible();

  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Path', exact: true }).click();
  await page.getByRole('button', { name: 'Clinician Printout', exact: true }).click();
  const patterns = page.getByRole('region', { name: 'Recent Symptom & Support Patterns' });
  await expect(patterns).toContainText(`${today} (Suicidal thoughts (SI))`);
  await expect(patterns).toContainText('Migraine medication');
  await page.pdf({ path: testInfo.outputPath('slice-8-clinician.pdf'), format: 'Letter' });
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download schedule CSV' }).click();
  const csv = await readFile(await (await downloading).path(), 'utf8');
  expect(csv).toContain('"logged_symptoms","prn_medications","daily_activities"');
  expect(csv).toContain('"Suicidal thoughts (SI) · Ear pressure","Migraine medication (One logged dose)","Short walk"');
});

test('Path calendar shows recorded cuts and Rest Points and supports retroactive entries and filters', async ({ page }) => {
  const today = todayISO();
  const first = `${today.slice(0, 7)}-01`;
  const prior = addDays(first, -1);
  let state = freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(prior, -4) });
  state.events.push({ kind: 'step', date: prior, dose: 9 });
  state = addRestPoint(state, { lengthDays: 2 }, first);
  await seedGuest(page, state);
  await page.setViewportSize({ width: 390, height: 844 });
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Path', exact: true }).click();
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await expect(page.getByRole('button', { name: `${dateLabel(first)}, Rest Point`, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous month' }).click();
  await page.getByRole('button', { name: `${dateLabel(prior)}, recorded reduction`, exact: true }).click();
  await page.getByRole('button', { name: 'Edit day check-in' }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer).toContainText('Recorded daily dose · 9 mg');
  await drawer.locator('details.daily-check-in > summary').click();
  await drawer.getByRole('button', { name: 'Insomnia / poor sleep', exact: true }).click();
  await drawer.getByRole('button', { name: 'Add custom activity', exact: true }).click();
  await drawer.getByRole('textbox', { name: 'Activity name' }).fill('Quiet reading');
  await drawer.getByRole('button', { name: 'Add & log' }).click();
  await expect(drawer.getByRole('button', { name: 'Quiet reading', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await drawer.getByRole('button', { name: 'Close day' }).click();
  await page.getByRole('button', { name: 'Insomnia / poor sleep', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Show activity days' }).check();
  const marked = page.getByRole('button', { name: `${dateLabel(prior)}, recorded reduction, Insomnia / poor sleep, activities`, exact: true });
  await expect(marked).not.toHaveClass(/calendar-cell--dim/);
  await expect(page.locator('.calendar-cell--dim').first()).toBeVisible();
  await page.getByRole('combobox', { name: 'Window' }).selectOption('0');
  await expect(page.getByText('1 checked-in day in this window.')).toBeVisible();
  await expect(page.getByText(/Most logged window · 0–2 days after a recorded cut/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
