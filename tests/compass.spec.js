import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';
import { openLibraryCard } from './library-helpers.js';

async function newGuest(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
  await page.getByRole('spinbutton').first().fill('10');
  await page.getByRole('button', { name: 'Continue to my record' }).click();
  await expect(page.getByRole('navigation', { name: 'Compass' })).toBeVisible();
}

test('urgent symptom guidance appears before saving, and an open Rest Point hides projected dates', async ({ page }, testInfo) => {
  await newGuest(page);
  const safetyLink = page.getByRole('contentinfo').getByRole('link', { name: 'Urgent warning signs & 988', exact: true });
  await safetyLink.click();
  const safetyDialog = page.getByRole('dialog', { name: 'Urgent Warning Signs' });
  await expect(safetyDialog).toContainText('Trouble breathing');
  await expect(safetyDialog.getByRole('link', { name: 'call 988', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Plan', exact: true }).click();
  await page.getByRole('button', { name: 'Use sample numbers' }).click();
  await page.getByRole('button', { name: 'Review for tracking' }).click();
  await page.getByRole('button', { name: 'track this route', exact: true }).click();
  await expect(page.getByText('Earliest Projected Horizon', { exact: false }).first()).toBeVisible();

  await page.getByRole('button', { name: 'add a rest point from today' }).click();
  await page.getByRole('combobox', { name: 'Rest Point', exact: true }).selectOption('open');
  await page.getByRole('checkbox', { name: 'Suicidal thoughts / chemical SI' }).check();
  const restAlert = page.getByRole('alert');
  await expect(restAlert).toContainText('Contact a healthcare professional or crisis service immediately');
  await expect(restAlert.getByRole('link', { name: 'call 988', exact: true })).toBeVisible();
  await expect(page.getByText('Open-Ended Rest Point at', { exact: false })).toHaveCount(0);
  await page.getByRole('button', { name: 'Log Rest Point' }).click();
  await expect(page.getByText('Open-Ended Rest Point at', { exact: false })).toHaveCount(1);
  await expect(page.getByText('Earliest Projected Horizon', { exact: false })).toHaveCount(0);
  await page.getByText('Steps after stabilization', { exact: true }).click();
  await expect(page.getByText('Step +1 after stabilization', { exact: false })).toBeVisible();

  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Library', exact: true }).click();
  await openLibraryCard(page, /Urgent Warning Signs & Crisis Support/);
  const library = page.getByRole('main');
  await expect(library.getByRole('heading', { name: 'Urgent Warning Signs', exact: true })).toBeVisible();
  await expect(library.getByRole('link', { name: 'text 988', exact: true })).toBeVisible();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Path', exact: true }).click();
  await page.getByRole('main').getByRole('button', { name: 'Clinician Printout', exact: true }).click();
  await expect(page.getByText('PATIENT/CAREGIVER DISCUSSION DRAFT', { exact: false })).toBeVisible();
  await expect(page.getByText('Logged urgent symptom triggers')).toBeVisible();
  await page.getByLabel('Include dose schedule', { exact: true }).check();
  await expect(page.getByRole('cell', { name: 'Step +1 after stabilization' })).toBeVisible();
  await page.pdf({ path: testInfo.outputPath('clinician-draft.pdf'), format: 'Letter' });
});

test('daily liquid measurements show volume and syringe stops for both recorded slots at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await newGuest(page);
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Plan', exact: true }).click();
  await page.getByRole('button', { name: 'Use sample numbers' }).click();
  await page.getByText('Draft options', { exact: true }).click();
  await page.getByText('Formulation and dose slots', { exact: true }).click();
  await page.getByRole('radio', { name: 'Oral liquid', exact: true }).check();
  await page.getByRole('spinbutton', { name: 'Concentration (mg/mL)', exact: true }).fill('10');
  await page.getByRole('checkbox', { name: 'Measurements verified with my pharmacist or prescriber' }).check();
  await page.getByRole('checkbox', { name: 'Target reductions to one dose slot' }).check();
  await page.getByRole('spinbutton', { name: 'Morning (mg)', exact: true }).fill('5');
  await page.getByRole('spinbutton', { name: 'Bedtime (mg)', exact: true }).fill('5');
  await page.getByRole('button', { name: 'Review for tracking' }).click();
  await page.getByRole('button', { name: 'track this route', exact: true }).click();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.getByText('10 mg measurable · 10 mg nominal')).toBeVisible();
  await expect(page.getByRole('img', { name: /Morning plunger at 0.5 mL/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /Bedtime plunger at 0.5 mL/ })).toBeVisible();
  for (const syringe of await page.locator('.syringe:visible').all()) {
    const bounds = await syringe.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(16);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(359);
    await expect(syringe.locator('..').locator('.syringe__scale')).toContainText('1 mL syringe · 0.01 mL graduations');
    const ticks = await syringe.locator('.syringe__major, .syringe__minor').count();
    expect(ticks).toBeGreaterThan(2);
    expect(ticks).toBeLessThan(101);
  }
});

test('explorer switches tiers and saves a clinic note that survives offline reload', async ({ page, context }) => {
  await newGuest(page);
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Library', exact: true }).click();
  await openLibraryCard(page, /ASAM Dose-Equivalents Explorer/);
  await expect(page.getByRole('row')).toHaveCount(6);
  await page.getByRole('button', { name: 'Show all 12 medications' }).click();
  await expect(page.getByRole('row')).toHaveCount(13);
  await expect(page.getByRole('row').filter({ hasText: 'Estazolam' })).toContainText('1–2 mg');
  await expect(page.getByRole('row').filter({ hasText: 'Flurazepam' })).toContainText('15–30 mg');
  await page.getByLabel('Source daily dose (mg)', { exact: true }).fill('0.5');
  await expect(page.getByText('The estimates span different ASAM dose tiers.')).toHaveCount(0);
  await page.getByLabel('Source daily dose (mg)', { exact: true }).fill('0.75');
  await expect(page.getByText('The estimates span different ASAM dose tiers.')).toBeVisible();
  await page.getByRole('button', { name: '+ Add to Clinic Notes', exact: true }).first().click();
  await expect(page.getByRole('status')).toContainText('Added to Clinic Review Notes.');

  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Settings', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export Local Backup (.json)', exact: true }).click();
  const backup = await downloaded;
  const file = await backup.path();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Current profile', exact: true }).locator('option')).toHaveCount(2);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Path', exact: true }).click();
  await page.getByRole('main').getByRole('button', { name: 'Clinic Review Notes', exact: true }).click();
  await expect(page.getByText('Discuss the approximate equivalence', { exact: false })).toBeVisible();
});
