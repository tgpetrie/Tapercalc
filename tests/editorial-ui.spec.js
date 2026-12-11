import { expect, test } from '@playwright/test';
import { addDays, freshState, todayISO } from '../src/compass/model.js';

test('mobile editorial artwork and navigation fit and reduced motion is instant', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const today = todayISO();
  const state = freshState({ medication: 'Diazepam', dose: 1.5, startDate: addDays(today, -20),
    strategy: { formulation: { type: 'tablet', strength: 1, scoring: 0.5 } } });
  state.events.push({ date: addDays(today, -1), kind: 'hold', dose: 1.5, isOpenEnded: true });
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, state);
  await page.goto('/');

  const nav = page.getByRole('navigation', { name: 'Compass' });
  const header = page.getByRole('banner');
  const safetyLink = page.getByRole('contentinfo').getByRole('link', { name: 'Urgent warning signs & 988', exact: true });
  const fit = async locator => {
    await expect(locator).toBeVisible();
    const { x, width } = await locator.boundingBox();
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(375);
  };
  await expect(header.getByText(/urgent warning signs/i)).toHaveCount(0);
  await fit(safetyLink);
  await expect(safetyLink).toHaveCSS('color', 'rgb(90, 83, 73)');
  // The pages live in a floating pill dock at the bottom; the header carries only the mark, wordmark and text links.
  await expect(header.getByRole('button', { name: 'Compass home' })).toHaveText('Compass');
  await expect(header.locator('svg')).toHaveCount(1);
  const navBox = await nav.boundingBox();
  expect(navBox.y + navBox.height).toBeLessThanOrEqual(812);
  expect(navBox.y).toBeGreaterThan(700);
  await expect(nav).toHaveCSS('position', 'fixed');
  for (const button of await nav.getByRole('button').all()) {
    await fit(button);
    const bounds = await button.boundingBox();
    expect(bounds.width).toBeGreaterThanOrEqual(44);
    expect(bounds.height).toBeGreaterThanOrEqual(44);
    const insideNav = await button.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const navBounds = element.closest('nav').getBoundingClientRect();
      return bounds.left >= navBounds.left - 1 && bounds.right <= navBounds.right + 1;
    });
    expect(insideNav).toBe(true);
    await expect(button).toHaveCSS('white-space', 'nowrap');
  }
  await fit(page.locator('.tablet-portions__icons'));
  await expect(page.getByText('1 × 1 mg + ½ × 1 mg')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Compass home' })).toHaveAccessibleDescription('Resting steadily');

  await page.getByRole('button', { name: /^(Different amount or time|Log a dose for today)$/ }).click();
  await page.getByRole('spinbutton', { name: 'Actual dose (mg)' }).fill('1.5');
  await page.getByRole('button', { name: 'Save dose entry' }).click();
  await expect(page.locator('.dose-log .ink-mark--new path')).toHaveCSS('animation-name', 'none');

  const checkIn = page.locator('.daily-check-in');
  await checkIn.locator('summary').first().click();
  await expect(checkIn.getByRole('heading', { name: 'Noticeable Symptoms' })).toBeVisible();
  expect(await checkIn.evaluate(element => getComputedStyle(element, '::details-content').transitionDuration)).toBe('0s');
  const window = checkIn.getByRole('button', { name: 'Window (steadier day)' });
  await window.click();
  await expect(window).toHaveAttribute('aria-pressed', 'true');
  await expect(checkIn.locator('.ink-mark--new path')).toHaveCSS('animation-name', 'none');

  await nav.getByRole('button', { name: 'Path' }).click();
  await fit(page.locator('.elevation svg'));
  await expect(page.locator('.elevation__ink')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.elevation__future')).toHaveAttribute('style', /url/);
  await fit(page.locator('.path__svg'));
  await expect(page.locator('.path__window')).toHaveCount(1);
  await expect(page.locator('.path__settled')).toHaveCount(1);
  await expect(page.locator('.path__future')).toHaveCount(1);
  await expect(page.locator('.path__future-node')).toHaveCount(0);
  await expect(page.locator('.path__today-ring')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await fit(page.locator('.calendar-empty svg'));
  await nav.getByRole('button', { name: 'Plan' }).click();
  await fit(page.getByRole('heading', { name: 'Taper calculator' }));
  await nav.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await page.getByRole('button', { name: 'Check before you combine', exact: true }).click();
  await page.getByRole('button', { name: /^Vaccination While Taking Benzodiazepines/ }).click();
  await expect(page.getByRole('heading', { name: 'Vaccination While Taking Benzodiazepines', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '← Back to Library' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.setViewportSize({ width: 1280, height: 900 });
  const buttons = nav.getByRole('button');
  await expect(buttons).toHaveText(['Today', 'Path', 'Plan', 'Library', '◦']);
  const dock = await nav.boundingBox();
  expect(Math.abs(dock.x + dock.width / 2 - 640)).toBeLessThan(2);
  for (const button of await buttons.all()) {
    const box = await button.boundingBox();
    expect(Math.abs(box.y + box.height / 2 - (dock.y + dock.height / 2))).toBeLessThan(2);
  }
  await expect(header.getByRole('button', { name: 'Profile', exact: true })).toBeVisible();
  await nav.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
});
