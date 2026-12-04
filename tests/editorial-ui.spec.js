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
  await expect(safetyLink).toHaveCSS('color', 'rgb(110, 102, 92)');
  const homeBox = await header.getByRole('button', { name: 'Compass home' }).boundingBox();
  const navBox = await nav.boundingBox();
  expect(Math.abs(homeBox.y - navBox.y)).toBeLessThan(5);
  expect(navBox.height).toBeLessThanOrEqual(44);
  for (const button of await nav.getByRole('button').all()) {
    await fit(button);
    const insideNav = await button.evaluate(element => {
      const bounds = element.getBoundingClientRect();
      const navBounds = element.closest('nav').getBoundingClientRect();
      return bounds.left >= navBounds.left - 1 && bounds.right <= navBounds.right + 1;
    });
    expect(insideNav).toBe(true);
    await expect(button).toHaveCSS('white-space', 'nowrap');
  }
  await fit(page.locator('.tablet-portions__icons'));
  await expect(page.getByText('1.5 tablets')).toBeVisible();
  const needle = page.locator('.compass-mark__needle');
  await expect(page.getByRole('button', { name: 'Compass home' })).toHaveAccessibleDescription('Resting steadily');
  await expect(needle).toHaveCSS('--needle-angle', '90deg');
  await expect(needle).toHaveCSS('transition-duration', '0s');

  await page.getByRole('button', { name: 'or mark today with one tap' }).click();
  await expect(page.locator('.daymark .ink-mark--new path')).toHaveCSS('animation-name', 'none');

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
  await expect(needle).toHaveCSS('--needle-angle', '24deg');
  await fit(page.locator('.path__svg'));
  await expect(page.locator('.path__window')).toHaveCount(1);
  await expect(page.locator('.path__settled')).toHaveCount(1);
  await expect(page.locator('.path__future')).toHaveCount(1);
  await expect(page.locator('.path__future-node')).toHaveCount(0);
  await expect(page.locator('.path__today-ring')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Check-in calendar' }).click();
  await fit(page.locator('.calendar-empty svg'));
  await nav.getByRole('button', { name: 'Calculator' }).click();
  await fit(page.getByRole('heading', { name: 'Taper calculator' }));
  await expect(needle).toHaveCSS('--needle-angle', '-24deg');
  await nav.getByRole('button', { name: 'Library' }).click();
  await expect(needle).toHaveCSS('--needle-angle', '42deg');
  await page.getByRole('button', { name: 'Medication & safety' }).click();
  await expect(page.locator('.editorial-disclosure[data-open=true]')).toHaveCSS('transition-duration', '0s');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
