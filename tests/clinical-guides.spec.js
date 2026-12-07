import { expect, test } from '@playwright/test';
import { openLibraryCard } from './library-helpers.js';

async function openLibrary(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Field Guide & Library/ }).click();
}

test('clinical guide actions open the worksheet and equivalence explorer inside COMPASS', async ({ page }) => {
  await openLibrary(page);
  const section = page.getByRole('region', { name: 'Tapering Foundations & Clinical Guidelines' });
  await section.getByRole('button', { name: /^NICE NG215/ }).click();
  await page.getByRole('button', { name: 'Open Prescriber Worksheet' }).click();
  await expect(page.getByRole('heading', { name: 'Prescriber Discussion & Taper Plan Worksheet' })).toBeVisible();
  await page.getByRole('button', { name: '← Back to Library' }).first().click();
  await section.getByRole('button', { name: /^ASAM Benzodiazepine Tapering Guideline/ }).click();
  await page.getByRole('button', { name: 'Open ASAM Dose-Equivalents Explorer' }).click();
  await expect(page.getByRole('heading', { name: 'ASAM Dose-Equivalents Explorer' })).toBeVisible();
});

test('the resource index routes clinical searches through native guides before opening publications', async ({ page }) => {
  await openLibrary(page);
  await openLibraryCard(page, /^All resources/);
  await page.getByRole('combobox', { name: 'Filter by category' }).selectOption('Medication / Taper Education');
  await expect(page.locator('.page.library a[href^="http"]')).toHaveCount(0);
  const search = page.getByRole('searchbox', { name: 'Search resources' });
  await search.fill('BIND');
  await page.getByRole('button', { name: 'Persistent symptoms and the proposed term BIND' }).click();
  await expect(page.getByRole('heading', { name: 'What the BIND survey can tell us' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Sources and further reading' }).getByRole('link', { name: 'Persistent symptoms and the proposed term BIND' })).toHaveAttribute('href', /journals\.plos\.org/);

  await page.getByRole('button', { name: '← Back to Library' }).click();
  await openLibraryCard(page, /^All resources/);
  await search.fill('NICE NG215 (PDF)');
  await page.getByRole('button', { name: 'NICE NG215 (PDF)' }).click();
  await expect(page.getByRole('heading', { name: 'What NICE NG215 Actually Says About Safe Tapering' })).toBeVisible();
  await expect(page.locator('.clinical-sources').getByRole('link', { name: 'NICE NG215 (PDF)' })).toHaveAttribute('href', /nice\.org\.uk/);
});
