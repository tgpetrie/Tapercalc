import { expect, test } from '@playwright/test';
import { checkContrast } from './contrast-helper.js';

const title = 'Myth Buster: Common Beliefs & What Evidence Says';
const cardTitle = /^Vaccination While Tapering or Taking Psychiatric Medications/;
const back = page => page.getByRole('button', { name: '← Back to Library' });

async function openLibrary(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Field Guide & Library/ }).click();
}

async function openMythBuster(page) {
  await page.getByRole('region', { name: 'Quick Doors' }).getByRole('button', { name: /^Myth Buster/ }).click();
  await expect(page.getByRole('heading', { name: title })).toBeFocused();
}

test('verdict pills filter cards and the vaccine evidence drawer is keyboard accessible', async ({ page }) => {
  await openLibrary(page);
  await openMythBuster(page);
  const filters = page.getByRole('group', { name: 'Filter by verdict' });
  const cards = page.locator('.myth-card');
  for (const [name, count] of [['All', 8], ['Myth', 6], ['Partly True', 1], ['Actually True', 1], ['All', 8]]) {
    const pill = filters.getByRole('button', { name, exact: true });
    await pill.click();
    await expect(pill).toHaveAttribute('aria-pressed', 'true');
    await expect(filters.getByRole('button', { pressed: true })).toHaveCount(1);
    await expect(cards).toHaveCount(count);
    if (name !== 'All') await expect(cards.locator('.myth-verdict').filter({ hasText: name })).toHaveCount(count);
  }

  const featured = cards.first();
  await expect(featured.getByRole('heading', { name: cardTitle })).toBeVisible();
  const drawer = featured.locator('details');
  const toggle = drawer.locator('summary');
  const guidance = drawer.getByRole('heading', { name: 'What clinical guidance says' });
  await expect(guidance).toBeHidden();
  await toggle.focus();
  await toggle.press('Enter');
  await expect(guidance).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Questions for your prescriber' })).toBeVisible();
  const source = drawer.getByRole('link', { name: 'CDC COVID-19 vaccine screening' });
  await expect(source).toHaveAttribute('href', /^https:\/\/www\.cdc\.gov\//);
  await source.scrollIntoViewIfNeeded();
  await expect(back(page)).toBeInViewport();
  await toggle.press('Enter');
  await expect(guidance).toBeHidden();
});

test('all requested searches surface the native guide first and Back restores the results', async ({ page }) => {
  await openLibrary(page);
  const search = page.getByRole('searchbox', { name: 'Search the Library' });
  for (const keyword of ['myth', 'urban legend', 'vaccine', 'covid', 'flu', 'diazepam', 'cipro',
    'fluoroquinolone', 'every other day', 'addiction', 'clozapine']) {
    await search.fill(keyword);
    await expect(page.getByRole('region', { name: 'Search results' }).getByRole('button').first()).toHaveText(/Myth Buster/);
  }
  await page.getByRole('button', { name: /^Myth Buster/ }).click();
  await expect(page.getByRole('heading', { name: title })).toBeFocused();
  await back(page).click();
  await expect(search).toHaveValue('clozapine');
});

test('the vaccination, interaction, and psychedelics guides link back to Myth Buster', async ({ page }) => {
  await openLibrary(page);
  await openMythBuster(page);
  for (const name of ['Vaccination While Taking Benzodiazepines', 'Other Medicines, Alcohol & Interactions', /^Psychedelics,/]) {
    await page.getByRole('button', { name, exact: true }).first().click();
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await page.getByRole('button', { name: /^Myth Buster/ }).click();
    await expect(page.getByRole('heading', { name: title })).toBeFocused();
  }
});

test('verdict pills, badges, and expanded evidence meet contrast in all three themes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLibrary(page);
  await openMythBuster(page);
  await page.locator('.myth-card summary').first().click();
  for (const [theme, next] of [['dark', 'nightstand'], ['nightstand', 'light'], ['light', 'dark']]) {
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await checkContrast(page, `Myth Buster in ${theme}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    await page.getByRole('banner').getByRole('button', { name: `Switch to ${next} mode` }).click();
  }
});
