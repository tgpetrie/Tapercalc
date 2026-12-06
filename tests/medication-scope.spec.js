import { expect, test } from '@playwright/test';
import { openLibraryCard, libraryCard } from './library-helpers.js';
import { freshState } from '../src/compass/model.js';

test('setup offers four taper classes and blocks excluded medications entered by hand', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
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
  await page.getByRole('button', { name: '← Back to Library' }).click();
  await page.getByRole('button', { name: 'Foundations', exact: true }).click();
  for (const [title, source, host] of [
    ['Vitamins & Supplements While Taking Benzodiazepines', 'NCCIH on kava', 'nccih.nih.gov'],
    ['Vaccination While Taking Benzodiazepines', 'CDC adult vaccine contraindications and precautions', 'cdc.gov'],
    ['Addiction vs. Physical Dependence', 'ASAM patient guide', 'asam.org'],
  ]) {
    await openLibraryCard(page, new RegExp(title.replace('.', '\\.')));
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: source, exact: true })).toHaveAttribute('href', new RegExp(host));
    await page.getByRole('button', { name: '← Back to Library' }).click();
  }
});

test('the psychedelics guide opens from its shelf and matches the requested Library search terms', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#calculator');
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Library' }).click();
  const guideName = "Psychedelics, 'How to Change Your Mind' & Tapering";
  const guideCard = libraryCard(page, new RegExp(guideName));
  await page.getByRole('button', { name: 'Foundations', exact: true }).click();
  await expect(guideCard).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await openLibraryCard(page, new RegExp(guideName));
  await expect(page.getByRole('heading', { name: guideName, exact: true })).toBeVisible();
  const boundary = page.getByRole('complementary', { name: 'Research & Educational Context — Not a Taper Treatment' });
  await expect(boundary).toHaveCSS('border-left-color', 'rgb(201, 162, 91)');
  await expect(boundary).toContainText('withdrawal seizures');
  await expect(page.getByRole('link', { name: 'FDA guidance on psychedelic clinical trials' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Concurrent medications matter' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);

  await page.getByRole('button', { name: '← Back to Library' }).click();
  const search = page.getByRole('searchbox', { name: 'Search the Library' });
  await search.fill('no-match-for-this-guide');
  await expect(guideCard).toHaveCount(0);
  for (const term of ['psychedelics', 'psilocybin', 'mdma', 'ketamine', 'how to change your mind', 'pollan']) {
    await search.fill(term);
    await expect(guideCard).toBeVisible();
  }
  await openLibraryCard(page, new RegExp(guideName));
  await expect(page.getByRole('heading', { name: guideName, exact: true })).toBeVisible();
});
