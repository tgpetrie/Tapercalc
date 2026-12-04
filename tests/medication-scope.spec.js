import { expect, test } from '@playwright/test';
import { freshState } from '../src/compass/model.js';

test('setup offers four taper classes and blocks excluded medications entered by hand', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue as a guest' }).click();
  const picker = page.getByRole('combobox', { name: 'Medication', exact: true });
  await expect(picker).toBeVisible();
  expect(await picker.locator('optgroup').evaluateAll(groups => groups.map(group => group.label)))
    .toEqual(['Benzodiazepine', 'Antidepressant', 'Z-drug', 'Gabapentinoid']);
  await picker.selectOption('custom');
  const name = page.getByRole('textbox', { name: 'Medication name', exact: true });
  for (const medicine of ['Oxycodone', 'Vyvanse', 'Alcohol']) {
    await name.fill(medicine);
    await expect(page.getByRole('status').filter({ hasText: 'four supported classes' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue to my record' })).toHaveCount(0);
  }
  await picker.selectOption('Zolpidem');
  await page.getByRole('spinbutton', { name: 'Total daily dose, in mg' }).fill('10');
  await page.getByRole('button', { name: 'Continue to my record' }).click();
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Calculator', exact: true }).click();
  await expect(page.getByText('Explore a hypothetical taper for', { exact: false })).toContainText('Zolpidem');
  await expect(page.getByRole('button', { name: 'ASAM Dose-Equivalents Reference & Explorer' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Use sample numbers' }).click();
  await page.getByRole('button', { name: 'See projection' }).click();
  await expect(page.getByRole('heading', { name: 'Hypothetical projection' })).toBeVisible();
});

test('an older opioid profile keeps its record without opening a taper projection', async ({ page }) => {
  await page.addInitScript(state => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(state));
  }, freshState({ medication: 'Oxycodone', dose: 10, drugClass: 'opioid', routePlanned: true,
    strategy: { shape: 'linear', amount: 1, targetDose: 5, intervalDays: 7 } }));
  await page.goto('/');
  await expect(page.getByText('10 mg recorded baseline.')).toBeVisible();
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Calculator', exact: true }).click();
  await expect(page.getByText(/This medication profile is available as a record/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'See projection' })).toHaveCount(0);
  await page.getByRole('button', { name: 'My route' }).click();
  await expect(page.getByRole('heading', { name: 'Oxycodone record' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'track this route' })).toHaveCount(0);
});

test('the public Library provides three evidence-linked benzodiazepine guides', async ({ page }) => {
  await page.goto('/#calculator');
  const classes = page.getByRole('combobox', { name: 'Medication class', exact: true });
  await expect(classes.locator('option')).toHaveCount(4);
  await page.getByRole('button', { name: 'Taper support' }).click();
  await page.getByRole('button', { name: '← the shelf' }).click();
  await page.getByRole('button', { name: 'Medication & safety', exact: true }).click();
  for (const [title, source, host] of [
    ['Vitamins & Supplements While Taking Benzodiazepines', 'NCCIH on kava', 'nccih.nih.gov'],
    ['Vaccination While Taking Benzodiazepines', 'CDC adult vaccine contraindications and precautions', 'cdc.gov'],
    ['Addiction vs. Physical Dependence', 'ASAM patient guide', 'asam.org'],
  ]) {
    await page.getByRole('button', { name: new RegExp(title.replace('.', '\\.')) }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: source, exact: true })).toHaveAttribute('href', new RegExp(host));
    await page.getByRole('button', { name: '← the shelf' }).click();
  }
});
