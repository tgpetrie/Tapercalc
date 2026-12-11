import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';

test('Look around lands on Path with a mid-taper sample, a one-line switcher and a way to map your own', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Look around with a sample route' }).click();

  const bar = page.getByRole('complementary', { name: 'Sample route' });
  await expect(bar).toContainText('Nothing here is saved.');
  await expect(page.getByRole('heading', { name: 'Path', level: 1 })).toBeVisible();
  await expect(page.locator('.path__now')).toContainText('4.28 mg today · down from 20 mg · step 15 of 30');
  const steps = page.getByRole('region', { name: 'Upcoming steps' });
  await expect(steps.locator('.upcoming-step').first()).toContainText('one and a half 2 mg tablets + 0.85 mL liquid');

  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Today', exact: true }).click();
  const dose = page.getByRole('region', { name: 'Today’s dose' });
  await expect(dose).toContainText('4.28 mg today');
  await expect(dose).toContainText('Two 2 mg tablets + 0.28 mL liquid');
  await expect(dose).toContainText('Down from 20 mg · Step 15 of 30');
  await expect(dose.getByRole('button', { name: 'See full route on Path →' })).toBeVisible();
  await expect(page.locator('.today-page input[type="date"]')).toHaveCount(0);

  const switcher = bar.getByRole('group', { name: 'Try another sample' });
  await switcher.getByRole('button', { name: 'SSRI tablet + liquid' }).click();
  await expect(dose).toContainText('One 5 mg tablet + 2 mL liquid');
  await switcher.getByRole('button', { name: 'Rough-week hold' }).click();
  await expect(dose).toContainText('Resting here until');

  // Logging an earlier day uses words and quiet steps, never a browser date picker.
  await page.getByRole('button', { name: 'Log an earlier day' }).click();
  await page.getByRole('button', { name: 'One day earlier' }).click();
  await expect(page.getByRole('group', { name: 'Logging for' })).toContainText('Yesterday');

  await bar.getByRole('button', { name: 'Map your own taper →' }).click();
  await expect(page.getByRole('dialog', { name: 'Start a taper' })).toBeVisible();
});

test('the dock never covers the last row of a long page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Look around with a sample route' }).click();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Today', exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const dock = await page.getByRole('navigation', { name: 'Compass' }).boundingBox();
  const last = await page.locator('.today-calendar').boundingBox();
  expect(last.y + last.height).toBeLessThanOrEqual(dock.y);
});
