import { expect, test } from '@playwright/test';
import { checkContrast } from './contrast-helper.js';
import { openLibraryCard } from './library-helpers.js';

const THEMES = ['dark', 'light', 'nightstand'];

async function openLibrary(page, theme) {
  await page.addInitScript(value => localStorage.setItem('compass.theme.v1', value), theme);
  await page.goto('/');
  await page.getByRole('button', { name: /Field Guide & Library/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeVisible();
}

// Visible elements inside the Library that draw a left border without a full box.
function leftAccents(page) {
  return page.evaluate(() => [...document.querySelectorAll('main.library *')].filter(element => {
    const style = getComputedStyle(element);
    return element.checkVisibility() && parseFloat(style.borderLeftWidth) > 0 && style.borderLeftStyle !== 'none' &&
      parseFloat(style.borderTopWidth) === 0;
  }).map(element => `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`));
}

for (const theme of THEMES) {
  test(`no Library page uses a left accent border in ${theme}`, async ({ page }) => {
    await openLibrary(page, theme);
    expect(await leftAccents(page), 'index').toEqual([]);
    const titles = [...new Set(await page.locator('.library-entry__title').allInnerTexts())];
    for (const title of titles) {
      await page.goto('/');
      await page.getByRole('button', { name: /Field Guide & Library/ }).click();
      await openLibraryCard(page, new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
      expect(await leftAccents(page), title).toEqual([]);
    }
  });

  test(`urgent tiers are labelled in words and meet contrast in ${theme}`, async ({ page }) => {
    await openLibrary(page, theme);
    await openLibraryCard(page, /^Urgent Warning Signs & Crisis Support/);
    const escalation = page.getByRole('region', { name: 'Urgent Warning Signs' });
    const tiers = escalation.getByRole('listitem');
    await expect(tiers).toHaveCount(3);
    await expect(tiers.nth(0)).toContainText('Emergency care now');
    await expect(tiers.nth(0)).toContainText('Call 911');
    await expect(tiers.nth(1)).toContainText('Get help right away');
    await expect(tiers.nth(2)).toContainText('Get checked promptly');
    await expect(escalation.getByRole('link', { name: 'call 988' })).toBeVisible();
    await checkContrast(page, `urgent tiers in ${theme}`);
  });
}

test('supplements read as reference rows with evidence in words and their own sources', async ({ page }) => {
  await openLibrary(page, 'dark');
  await openLibraryCard(page, /^Vitamins & Supplements While Taking Benzodiazepines/);
  const row = page.getByRole('region', { name: 'St. John’s wort and alprazolam' });
  await expect(row).toContainText('Small study');
  await expect(row.getByRole('link', { name: 'Alprazolam interaction study' })).toHaveAttribute('href', /pubmed/);
  await expect(page.getByRole('heading', { name: 'Related reading' })).toBeVisible();
  await checkContrast(page, 'supplements in dark');
});

test('dependence terms are a definition list and related reading opens in Compass', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openLibrary(page, 'light');
  await openLibraryCard(page, /^Addiction vs\. Physical Dependence/);
  await expect(page.locator('dl dt')).toHaveText(['Physical dependence', 'Tolerance', 'Addiction and benzodiazepine use disorder']);
  await expect(page.getByText('Withdrawal alone does not establish that someone has a use disorder.')).toBeVisible();
  await page.getByRole('region', { name: 'Related reading' }).getByRole('button', { name: 'ASAM Benzodiazepine Tapering Guideline' }).click();
  await expect(page.getByRole('heading', { name: 'A Benzodiazepine Taper That Fits the Person' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
