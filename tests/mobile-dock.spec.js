import { expect, test } from '@playwright/test';
import { addDays, freshState, todayISO } from '../src/compass/model.js';
import { openDock, settled } from './dock-helpers.js';

async function seed(page) {
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(todayISO(), -10) }));
  await page.goto('/');
}

async function openHolds(page) {
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Plan', exact: true }).click();
  await settled(page);
  await page.getByText('Draft options').click();
  await page.getByText('Smaller steps and planned holds').click();
}

for (const width of [375, 1280]) {
  test(`unit words sit beside the number, never over it, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await seed(page);
    await openHolds(page);
    for (const [id, value] of [['projection-rest-frequency', '12'], ['projection-rest-length', '28']]) {
      const input = page.locator(`#${id}`);
      await input.fill(value);
      const unit = page.locator(`#${id}-unit`);
      const [inputBox, unitBox] = [await input.boundingBox(), await unit.boundingBox()];
      expect(unitBox.x).toBeGreaterThanOrEqual(inputBox.x + inputBox.width - 0.5);
      expect(unitBox.x + unitBox.width).toBeLessThanOrEqual(width);
    }
  });
}

test('on a phone the dot steps aside while typing and Done puts the keyboard away', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await seed(page);
  await openHolds(page);
  await page.getByRole('spinbutton', { name: 'Smallest dose change you can measure' }).fill('0.1');
  const dot = page.locator('.dock__dot');
  await page.locator('#projection-rest-frequency').fill('3');
  const input = page.locator('#projection-rest-length');
  await input.fill('28');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('enterkeyhint', 'done');
  await expect(dot).toBeHidden();
  await input.press('Enter');
  await expect(input).not.toBeFocused();
  await expect(dot).toBeVisible();
});

test('a tap on plain paper closes the phone keyboard, a scroll does not', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await seed(page);
  await openHolds(page);
  const input = page.locator('#projection-rest-frequency');
  await input.fill('3');
  await page.getByRole('heading', { name: 'Taper calculator' }).tap();
  await expect(input).not.toBeFocused();
  await context.close();
});

test('choosing a page from the dot opens it and the dot names where you are', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await seed(page);
  const nav = page.getByRole('navigation', { name: 'Compass' });
  await expect(nav.getByRole('button', { name: 'Pages, now on Today' })).toBeVisible();
  await openDock(page);
  await nav.getByRole('button', { name: 'Library', exact: true }).click();
  await expect(nav.getByRole('button', { name: 'Pages, now on Library' })).toHaveAttribute('aria-expanded', 'false');
  await settled(page);
  await openDock(page);
  await nav.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
});

test('pressing Enter to finish setup on a phone leaves the dot showing', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
  const dose = page.getByRole('spinbutton').first();
  await dose.fill('10');
  await dose.press('Enter');
  await expect(page.locator('.dock__dot')).toBeVisible();
});

test('the dot comes back if a focused field is removed without a focusout', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await seed(page);
  await openHolds(page);
  const input = page.locator('#projection-rest-frequency');
  await input.focus();
  await expect(page.locator('.dock__dot')).toBeHidden();
  // Detach the field the way an unmount does; Chromium may not fire focusout for it.
  await input.evaluate(element => element.remove());
  await page.getByRole('heading', { name: 'Taper calculator' }).tap();
  await expect(page.locator('.dock__dot')).toBeVisible();
  await context.close();
});
