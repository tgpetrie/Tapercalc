import { expect, test } from '@playwright/test';
import { openDock, settled } from './dock-helpers.js';
import { freshState } from '../src/compass/model.js';

test('the Today dial and Path scrubber fit phone, tablet, and desktop widths', async ({ page }) => {
  const state = freshState({ medication: 'Diazepam', dose: 4, startDate: '2026-11-20' });
  state.events.push({ kind: 'cut', dose: 3.5, date: '2026-12-02' });
  await page.clock.setFixedTime(new Date('2026-12-04T22:35:00Z'));
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, state);
  await page.goto('/');

  const nav = page.getByRole('navigation', { name: 'Compass' });
  const dial = page.locator('.today-dose__value');
  const journal = page.locator('.today-journal');
  const coordinate = page.locator('.today-coordinate');
  await expect(dial).toHaveText('3.5 mg today');
  await page.getByRole('button', { name: 'Steady', exact: true }).click();
  await expect(coordinate).toContainText('Steady');
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await openDock(page);
    await nav.getByRole('button', { name: 'Today', exact: true }).click();
    await settled(page);
    const dialBounds = await dial.boundingBox();
    const journalBounds = await journal.boundingBox();
    // One 560px column at every width (design-system/DESIGN_SYSTEM.md): the note sits below the dose.
    expect(journalBounds.y).toBeGreaterThan(dialBounds.y + dialBounds.height);
    expect(journalBounds.width).toBeLessThanOrEqual(561);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    await openDock(page);
    await nav.getByRole('button', { name: 'Path', exact: true }).click();
    await settled(page);
    const band = page.locator('.path-horizon');
    const bounds = await band.boundingBox();
    const choice = await page.getByRole('group', { name: 'Path view' }).boundingBox();
    expect(bounds.x).toBeCloseTo(0);
    expect(bounds.width).toBeCloseTo(width);
    expect(bounds.y + bounds.height).toBeLessThan(choice.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }

  const scrubber = page.getByRole('slider', { name: 'Explore dose by date' });
  const readout = page.locator('.elevation__readout');
  await expect(readout).toContainText('3.5 mg');
  await expect(readout).toContainText('-12.5% from start');
  await scrubber.press('Home');
  await expect(scrubber).toHaveAttribute('aria-valuetext', 'Nov 20, 2026, 4 mg, 0% from start');
  await scrubber.press('ArrowRight');
  await expect(readout).toContainText('Nov 21, 2026');

  const plot = await scrubber.boundingBox();
  const y = plot.y + plot.height / 2;
  await page.mouse.move(plot.x + 2, y);
  await page.mouse.down();
  await page.mouse.move(plot.x + plot.width - 2, y, { steps: 5 });
  await page.mouse.up();
  await expect(readout).toContainText('Dec 4, 2026');
});
