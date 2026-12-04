import { expect, test } from '@playwright/test';
import { addDays, freshState, todayISO } from '../src/compass/model.js';

test('mobile editorial artwork and navigation fit and reduced motion is instant', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const today = todayISO();
  const state = freshState({ medication: 'Diazepam', dose: 1.5, startDate: addDays(today, -20),
    strategy: { formulation: { type: 'tablet', strength: 1, scoring: 0.5 } } });
  state.events.push({ date: today, kind: 'hold', dose: 1.5, isOpenEnded: true });
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, state);
  await page.goto('/');

  const nav = page.getByRole('navigation', { name: 'Compass' });
  const urgent = page.getByRole('button', { name: 'Urgent Warning Signs' });
  const fit = async locator => {
    await expect(locator).toBeVisible();
    const { x, width } = await locator.boundingBox();
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(375);
  };
  await fit(urgent);
  const navBox = await nav.boundingBox();
  expect(Math.abs(navBox.y - (await urgent.boundingBox()).y)).toBeLessThan(5);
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

  const checkIn = page.locator('.daily-check-in');
  await checkIn.locator('summary').first().click();
  await expect(checkIn.getByRole('heading', { name: 'Noticeable Symptoms' })).toBeVisible();
  expect(await checkIn.evaluate(element => getComputedStyle(element, '::details-content').transitionDuration)).toBe('0s');

  await nav.getByRole('button', { name: 'Path' }).click();
  await fit(page.locator('.path__svg'));
  await expect(page.locator('.path__future')).toHaveCount(1);
  await expect(page.locator('.path__future-node')).toHaveCount(0);
  await expect(page.locator('.path__today-ring')).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Check-in calendar' }).click();
  await fit(page.locator('.calendar-empty svg'));
  await nav.getByRole('button', { name: 'Calculator' }).click();
  await fit(page.getByRole('heading', { name: 'Taper calculator' }));
  await nav.getByRole('button', { name: 'Library' }).click();
  await page.getByRole('button', { name: 'Medication & safety' }).click();
  await expect(page.locator('.editorial-disclosure[data-open=true]')).toHaveCSS('transition-duration', '0s');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
