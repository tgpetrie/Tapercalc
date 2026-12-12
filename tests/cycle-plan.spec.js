import { expect, test } from '@playwright/test';

test('the calculator plans cycles of cuts and holds toward a low goal', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-04T12:00:00'));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#calculator');
  await page.getByRole('spinbutton', { name: 'Starting daily dose' }).fill('10');
  await page.getByRole('button', { name: 'Lower goal', exact: true }).click();
  await page.getByRole('spinbutton', { name: 'Lower daily dose (mg)' }).fill('0.5');

  const rhythm = page.getByRole('group', { name: 'Rhythm' });
  await rhythm.getByRole('slider', { name: 'Each cut' }).fill('2');
  await rhythm.getByRole('slider', { name: 'Time between cuts' }).fill('1');
  await expect(rhythm.getByRole('slider', { name: 'Hold length' })).toHaveCount(0);
  await expect(rhythm).toContainText('No planned holds');
  await rhythm.getByRole('slider', { name: 'Cuts before a hold' }).fill('3');
  await expect(rhythm.getByRole('slider', { name: 'Hold length' })).toHaveValue('4');
  await expect(rhythm).toContainText('Take 2% of the current dose off every week. After 3 cuts, hold for 4 weeks, then start the next cycle.');

  const plan = page.getByRole('region', { name: 'Where this rhythm leads' });
  await expect(plan).toContainText(/About \d+ years?( \d+ months?)? to 0\.5 mg: \d+ cuts in \d+ cycles\./);
  const first = plan.getByRole('listitem').first();
  await expect(first).toContainText('Cycle 1');
  await expect(first).toContainText('10 mg → 9.412 mg');
  await expect(first).toContainText('3 cuts, Jan 11 to Jan 25, 2027 · then hold until Feb 22, 2027');
  await expect(plan.getByRole('listitem')).toHaveCount(4);

  // Mock edits: no saved draft yet, so nothing to compare against.
  await expect(plan).not.toContainText('than your saved draft');
  await expect(page.locator('.calculator input[type="date"]')).toHaveCount(0);
});

test('Path lets you try other numbers without changing the route', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Look around with a sample route' }).click();
  const before = await page.locator('.path__now').textContent();
  const upcoming = await page.locator('.upcoming-step').first().textContent();

  await page.getByText('Try other numbers', { exact: true }).click();
  const compare = page.locator('.what-if__compare');
  await expect(compare).toContainText('Your route from today');
  await expect(compare).toContainText('Move a slider to compare.');
  await page.locator('.what-if').getByRole('slider', { name: 'Cuts before a hold' }).fill('2');
  await expect(compare).toContainText(/That is .+ later\./);
  await page.getByRole('button', { name: 'Back to my numbers' }).click();
  await expect(compare).toContainText('Move a slider to compare.');

  await expect(page.locator('.path__now')).toHaveText(before);
  await expect(page.locator('.upcoming-step').first()).toHaveText(upcoming);
});
