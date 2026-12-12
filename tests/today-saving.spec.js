import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';
import { openLibraryCard } from './library-helpers.js';

test.use({ timezoneId: 'America/Los_Angeles' });

async function startToday(page) {
  await page.clock.setFixedTime(new Date('2026-12-04T22:35:00.000Z'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
  await page.getByRole('spinbutton', { name: 'Total daily dose, in mg' }).fill('4');
  await page.getByRole('button', { name: 'Continue to my record' }).click();
}

test('saving a dose confirms the time, supports editing, and applies the clock setting across views', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await startToday(page);
  const doseLog = page.getByRole('region', { name: 'Dose log' });
  await doseLog.getByRole('button', { name: 'Different amount or time' }).click();
  const time = doseLog.getByLabel('Dose time');
  await expect(time).toHaveAttribute('type', 'time');
  await expect(time).toHaveValue('14:35');
  // The check-off starts from today's dose; clearing it asks for an amount.
  await expect(doseLog.getByRole('spinbutton', { name: 'Actual dose (mg)' })).toHaveValue('4');
  await doseLog.getByRole('spinbutton', { name: 'Actual dose (mg)' }).fill('');
  await doseLog.getByRole('button', { name: 'Save dose entry' }).click();
  await expect(doseLog.getByRole('alert')).toHaveText('Enter the dose taken or a planned dose.');
  await time.fill('14:30');
  await doseLog.getByRole('spinbutton', { name: 'Actual dose (mg)' }).fill('1.25');
  await doseLog.getByRole('button', { name: 'Save dose entry' }).click();
  await expect(doseLog.getByRole('status')).toHaveText('Dose logged at 2:30 PM');
  await expect(doseLog.getByRole('button', { name: /Edit dose entry for Diazepam/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Today is logged.' })).toContainText('Dose taken');
  await page.reload();
  await expect(doseLog.getByText('Dose logged at 2:30 PM')).toBeVisible();

  const nav = page.getByRole('navigation', { name: 'Compass' });
  await openDock(page);
  await nav.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: '24-hour (14:30)' }).click();
  await expect(page.getByRole('button', { name: '24-hour (14:30)' })).toHaveAttribute('aria-pressed', 'true');
  await openDock(page);
  await nav.getByRole('button', { name: 'Today' }).click();
  await expect(doseLog.getByText('Dose logged at 14:30')).toBeVisible();
  await doseLog.getByRole('button', { name: /Edit dose entry for Diazepam/ }).click();
  await expect(doseLog.getByLabel('Dose time')).toHaveValue('14:30');
  await doseLog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'View on Path →' }).click();
  await expect(page.getByRole('status', { name: 'Path day record' })).toContainText('Taken 1.25 mg · 14:30');
  await page.getByRole('button', { name: 'Clinician Printout', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Include dose schedule', exact: true }).check();
  await expect(page.getByRole('cell', { name: 'Diazepam · 14:30', exact: true })).toBeVisible();
  await page.reload();
  await expect(doseLog.getByText('Dose logged at 14:30')).toBeVisible();
});

test('feeling and note controls confirm saved changes and keep canceled edits out of the record', async ({ page }) => {
  await startToday(page);
  const feelings = page.getByRole('region', { name: 'How are you feeling today?' });
  const steady = feelings.getByRole('button', { name: 'Steady' });
  await steady.click();
  await expect(steady).toHaveAttribute('aria-pressed', 'true');
  await expect(feelings.getByRole('status')).toHaveText('Saved');

  const note = page.getByRole('region', { name: 'Today’s note' });
  await note.getByRole('button', { name: 'Add a note' }).click();
  await expect(note.getByRole('button', { name: 'Save note' })).toBeDisabled();
  await note.getByRole('textbox').fill('A quieter afternoon.');
  await note.getByRole('button', { name: 'Save note' }).click();
  await expect(note.getByRole('status')).toHaveText('Note saved ✓');
  await expect(note.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Today is logged.' })).toContainText('How you felt: Steady · Note');
  await note.getByRole('button', { name: 'Edit note' }).click();
  await note.getByRole('textbox').fill('Discard this edit');
  await note.getByRole('button', { name: 'Cancel' }).click();
  await page.reload();
  await expect(note.getByText('A quieter afternoon.')).toBeVisible();
  await expect(steady).toHaveAttribute('aria-pressed', 'true');

  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Path', exact: true }).click();
  await page.getByRole('main').getByRole('button', { name: 'Journal', exact: true }).click();
  await expect(page.getByText('A quieter afternoon.')).toBeVisible();
});

test('one tap logs today’s dose, shows it landed, and can be undone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await startToday(page);
  const doseLog = page.getByRole('region', { name: 'Dose log' });
  await doseLog.getByRole('button', { name: 'I took 4 mg' }).click();
  await expect(doseLog.getByRole('status')).toHaveText('Dose logged at 2:35 PM');
  await expect(doseLog.locator('.took-dose--done')).toContainText('Taken today · 4 mg');
  await expect(doseLog.getByRole('button', { name: 'I took 4 mg' })).toHaveCount(0);
  await doseLog.getByRole('button', { name: 'Undo' }).click();
  await expect(doseLog.getByRole('button', { name: 'I took 4 mg' })).toBeVisible();
  await expect(doseLog.locator('.took-dose--done')).toHaveCount(0);
});
