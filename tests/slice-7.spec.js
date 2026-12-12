import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';
import { openLibraryCard } from './library-helpers.js';
import { freshState, addDays, todayISO } from '../src/compass/model.js';

test('the public calculator links directly to both ASAM comparison models and the support directory', async ({ page }) => {
  await page.goto('/#calculator');
  await expect(page.getByText('Compass supports taper planning for benzodiazepines, antidepressants, Z-drugs, and gabapentinoids.')).toBeVisible();
  await page.getByRole('button', { name: 'ASAM Dose-Equivalents Reference & Explorer' }).click();
  await page.getByRole('spinbutton', { name: 'Source daily dose (mg)' }).fill('1');
  const result = page.locator('.equivalence-comparison');
  await expect(result).toContainText('VA/DoD 202110 mg');
  await expect(result).toContainText('Ashton 200220 mg');
  await page.getByRole('button', { name: '← Back to Library' }).click();
  await openLibraryCard(page, /Find Care/);
  await expect(page.getByRole('link', { name: /Inner Compass Initiative/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /therapy provider|CBT-I provider by telemedicine/ })).toBeVisible();
  await expect(page.getByRole('link', { name: '9-8-8 Suicide Crisis Helpline' })).toBeVisible();
});

test('the prescriber worksheet includes dated primary-medication logs in the selected print range', async ({ page }) => {
  const today = todayISO();
  const previous = addDays(today, -40);
  const record = freshState({ medication: 'Diazepam', dose: 2, startDate: addDays(today, -50) });
  record.doseLog = [
    { id: 'older', medication: 'Diazepam', date: previous, time: '08:00', actual: 2 },
    { id: 'recent', medication: 'Diazepam', date: today, time: '08:00', actual: 1.5 },
    { id: 'other', medication: 'Example medicine', date: today, time: '12:00', actual: 300 },
  ];
  await page.addInitScript(state => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(state));
  }, record);
  await page.goto('/');
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await openLibraryCard(page, /Print Studio/);
  await page.getByRole('button', { name: 'Preview & Customize Prescriber Worksheet' }).click();
  const table = page.getByRole('table', { name: 'Recorded daily doses' });
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await expect(table.getByText('1.5 mg', { exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Dated dose history on this sheet' }).selectOption('90');
  await page.emulateMedia({ media: 'print' });
  await expect(table.locator('tbody tr')).toHaveCount(2);
  await expect(table.locator(`time[datetime="${previous}"]`)).toBeVisible();
  await expect(table).not.toContainText('300 mg');
  await page.emulateMedia({ media: 'screen' });
  const history = page.getByRole('combobox', { name: 'Dated dose history on this sheet' });
  await history.selectOption('omit');
  await page.getByLabel('Appointment date', { exact: true }).fill('2026-12-18');
  await page.getByLabel('What I want to discuss', { exact: true }).fill('Bring my questions about the next visit.');
  await page.emulateMedia({ media: 'print' });
  await expect(table).toHaveCount(0);
  await expect(page.locator('.print-visit-agenda')).toContainText('Bring my questions about the next visit.');
  await expect(page.getByText(/Appointment date.*Dec.*18/)).toBeVisible();
});

test('medicines and saved questions reach the clinician header and all three sheets print', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
  await page.getByRole('spinbutton', { name: 'Total daily dose, in mg' }).fill('10');
  await page.getByRole('button', { name: 'Add concurrent medication' }).click();
  await page.getByRole('textbox', { name: 'Medication name' }).fill('Example medicine');
  await page.getByRole('textbox', { name: 'Purpose or notes' }).fill('Evening dose');
  await page.getByRole('checkbox', { name: 'Also a dependence-forming medicine?' }).check();
  await expect(page.getByText(/NICE NG215 advises deciding which to reduce first/)).toBeVisible();
  await page.getByRole('button', { name: 'Continue to my record' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Medication name' })).toHaveValue('Example medicine');
  await page.getByRole('button', { name: '← back' }).click();

  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await openLibraryCard(page, /Print Studio/);
  await page.getByRole('button', { name: 'Preview & Customize Prescriber Worksheet' }).click();
  await page.getByRole('button', { name: 'Questions to Ask Your Prescriber or Pharmacist' }).click();
  const questions = page.locator('.question-list button');
  await expect(questions).toHaveCount(6);
  for (const question of await questions.all()) await question.click();
  await expect(questions.first()).toBeDisabled();
  await page.getByRole('button', { name: 'Open Clinic Review Notes' }).click();
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(6);
  await page.getByRole('button', { name: 'Close notes' }).click();
  await page.getByRole('button', { name: '← Back to Library' }).click();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Path', exact: true }).click();
  await page.getByRole('main').getByRole('button', { name: 'Clinician Printout', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Concurrent Medications' })).toContainText('Example medicine');
  await expect(page.locator('.clinic-questions-print li')).toHaveCount(6);
  await page.pdf({ path: testInfo.outputPath('slice-7-clinician.pdf'), format: 'Letter' });

  await page.getByRole('button', { name: '← Back to Path' }).click();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Library', exact: true }).click();
  await openLibraryCard(page, /Print Studio/);
  for (const [label, requiredText, filename] of [
    ['Doctor Visit Pocket Card', 'Example medicine', 'pocket.pdf'],
    ['30-Day Journal Sheet', 'Actual dose (mg or mL)', 'journal.pdf'],
    ['Micro-Taper Log', 'Drawn volume (mL)', 'micro-taper.pdf'],
    ['Prescriber Worksheet', 'Questions for the visit', 'appointment.pdf'],
  ]) {
    await page.getByRole('button', { name: `Preview & Customize ${label}`, exact: true }).click();
    await expect(page.getByText(requiredText, { exact: false })).toBeVisible();
    if (label === '30-Day Journal Sheet' || label === 'Micro-Taper Log') {
      await page.getByLabel('First log date').fill('2026-12-01');
      const dates = page.locator('.pattern-sheet tbody time');
      await expect(dates.first()).toHaveAttribute('datetime', '2026-12-01');
      await expect(dates.last()).toHaveAttribute('datetime', label === '30-Day Journal Sheet' ? '2026-12-30' : '2026-12-07');
    }
    if (label === 'Prescriber Worksheet') {
      await page.getByRole('checkbox', { name: 'Include my saved questions' }).check();
      await expect(page.getByRole('heading', { name: 'My saved questions' })).toBeVisible();
    }
    await page.evaluate(() => { window.print = () => document.body.setAttribute('data-print-requested', 'yes'); });
    await page.getByRole('button', { name: 'Print / Save PDF', exact: true }).click();
    await expect(page.locator('body')).toHaveAttribute('data-print-requested', 'yes');
    await page.evaluate(() => document.body.removeAttribute('data-print-requested'));
    await page.pdf({ path: testInfo.outputPath(filename), format: 'Letter' });
    await page.getByRole('button', { name: '← printable tools' }).click();
  }
});

test('Today and Hard Day show the delayed-wave note under the logged Rest Point date', async ({ page }) => {
  const today = todayISO();
  const start = addDays(today, -12);
  const record = freshState({ medication: 'Diazepam', dose: 10, startDate: start });
  record.events.push({ kind: 'step', date: addDays(today, -7), dose: 9, day: 6 });
  await page.addInitScript(state => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(state));
  }, record);
  await page.goto('/');
  await page.getByRole('button', { name: 'Hold this dose longer', exact: true }).click();
  await page.getByRole('button', { name: 'Log Rest Point', exact: true }).click();
  const reassurance = page.getByRole('status').filter({ hasText: 'Symptoms can take up to a week' });
  await expect(reassurance.locator('time')).toHaveAttribute('datetime', today);
  await page.getByRole('button', { name: 'Having a hard day?' }).click();
  await expect(reassurance).toBeVisible();
  await page.getByRole('button', { name: 'Log a Rest Point', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Rest Point', exact: true })).toBeVisible();
});
