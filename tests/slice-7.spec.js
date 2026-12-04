import { expect, test } from '@playwright/test';
import { freshState, addDays, todayISO } from '../src/compass/model.js';

test('the public calculator links directly to both ASAM comparison models and the support directory', async ({ page }) => {
  await page.goto('/#calculator');
  await expect(page.getByText('Compass supports taper planning for benzodiazepines, antidepressants, Z-drugs, and gabapentinoids.')).toBeVisible();
  await page.getByRole('button', { name: 'ASAM Dose-Equivalents Reference & Explorer' }).click();
  await page.getByRole('spinbutton', { name: 'Source daily dose (mg)' }).fill('1');
  const result = page.locator('.equivalence-comparison');
  await expect(result).toContainText('VA/DoD 202110 mg');
  await expect(result).toContainText('Ashton 200220 mg');
  await page.getByRole('button', { name: '← the shelf' }).click();
  await page.getByRole('button', { name: 'Support & videos', exact: true }).click();
  await page.getByRole('button', { name: 'People & Support Groups', exact: true }).click();
  await expect(page.getByRole('link', { name: /Inner Compass Initiative/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /therapy provider|CBT-I provider by telemedicine/ })).toBeVisible();
  await expect(page.getByRole('link', { name: '9-8-8 Suicide Crisis Helpline' })).toBeVisible();
});

test('medicines and saved questions reach the clinician header and all three sheets print', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue as a guest' }).click();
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
  await page.getByRole('button', { name: 'Tools & references', exact: true }).click();
  await page.getByRole('button', { name: 'Questions to Ask Your Prescriber or Pharmacist' }).click();
  const questions = page.locator('.question-list button');
  await expect(questions).toHaveCount(6);
  for (const question of await questions.all()) await question.click();
  await expect(questions.first()).toBeDisabled();
  await page.getByRole('button', { name: 'Open Clinic Review Notes' }).click();
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(6);
  await page.getByRole('button', { name: 'Close notes' }).click();
  await page.getByRole('button', { name: '← the shelf' }).click();
  await page.getByRole('button', { name: 'Your records', exact: true }).click();
  await page.getByRole('button', { name: /Clinician Printout/ }).click();
  await expect(page.getByRole('region', { name: 'Concurrent Medications' })).toContainText('Example medicine');
  await expect(page.locator('.clinic-questions-print li')).toHaveCount(6);
  await page.pdf({ path: testInfo.outputPath('slice-7-clinician.pdf'), format: 'Letter' });

  await page.getByRole('button', { name: '← the shelf' }).click();
  await page.getByRole('button', { name: 'Tools & references', exact: true }).click();
  await page.getByRole('button', { name: 'Printable tools', exact: true }).click();
  for (const [label, requiredText, filename] of [
    ['Pocket Card', 'Example medicine', 'pocket.pdf'],
    ['Journal Sheet', 'Date & Days Since Last Cut', 'journal.pdf'],
    ['Guide Sheet', 'VA National Center for PTSD · CBT-i Coach', 'cbt.pdf'],
  ]) {
    await page.getByRole('button', { name: new RegExp(label) }).click();
    await expect(page.getByText(requiredText, { exact: false })).toBeVisible();
    await page.evaluate(() => { window.print = () => document.body.setAttribute('data-print-requested', 'yes'); });
    await page.getByRole('button', { name: 'Print This Sheet' }).click();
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
  await page.getByRole('button', { name: 'Log a Rest Point', exact: true }).click();
  await page.getByRole('button', { name: 'Log Rest Point', exact: true }).click();
  const reassurance = page.getByRole('status').filter({ hasText: 'Symptoms can take up to a week' });
  await expect(reassurance.locator('time')).toHaveAttribute('datetime', today);
  await page.getByRole('button', { name: 'Having a hard day?' }).click();
  await expect(reassurance).toBeVisible();
  await page.getByRole('button', { name: 'Log a Rest Point', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Rest Point', exact: true })).toBeVisible();
});
