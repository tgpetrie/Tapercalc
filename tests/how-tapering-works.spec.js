import { expect, test } from '@playwright/test';

async function openHowTaperingWorks(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /guides →/ }).click();
  await page.getByRole('button', { name: /How Tapering Works/ }).first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'How Tapering Works' })).toBeVisible();
}

test('How Tapering Works compares linear, proportional and hyperbolic routes', async ({ page }) => {
  await openHowTaperingWorks(page);
  for (const name of ['Linear: the same amount each time', 'Proportional: a share of the latest dose', 'Hyperbolic: even changes in effect'])
    await expect(page.getByRole('heading', { name })).toBeVisible();
  const figure = page.getByRole('figure', { name: 'Two routes to zero, ten steps each' });
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator('svg.is-drawn')).toHaveCount(2);
  await expect(figure.getByText('Step 7 of 10')).toBeVisible();
  await figure.getByRole('button', { name: 'step →' }).click();
  await expect(figure.getByText('Step 8 of 10')).toBeVisible();
  await expect(figure.getByText('20% of the starting dose · effect 44.4%')).toBeVisible();
  await figure.getByText('See the numbers').click();
  await expect(figure.getByRole('table')).toBeVisible();
});

test('How Tapering Works charts are complete at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHowTaperingWorks(page);
  const label = page.getByRole("figure", { name: "How much of the current dose each step takes" }).locator('.taper-chart__label').first();
  await expect(label).toHaveCSS('opacity', '1');
  await expect(page.getByRole('button', { name: 'Draw again' }).first()).toBeHidden();
});

test('Related reading is grouped into published guidance and the Library', async ({ page }) => {
  await openHowTaperingWorks(page);
  const related = page.getByRole('region', { name: 'Related reading' });
  await expect(related.getByText('Published guidance')).toBeVisible();
  await expect(related.getByText('More in the Library')).toBeVisible();
  await expect(related.getByRole('list', { name: 'Published guidance' }).getByRole('listitem')).toHaveCount(4);
  await related.getByRole('button', { name: /The Maudsley Deprescribing Guidelines/ }).click();
  await expect(page.getByRole('heading', { level: 2 })).toContainText(/Maudsley|Smaller Steps/);
});

for (const [page_, figures] of [
  [/Crossing Over, Stepping Back/, ['Why a longer-acting medicine can smooth the day', 'A gradual crossover, a quarter at a time']],
  [/Windows, Waves & Typical/, ['One made-up stretch of waves and windows']],
  [/How Compass calculates/, ['How a route is drawn']],
]) {
  test(`${page_.source.replace(/\\/g, '')} draws its figures with a table`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /guides →/ }).click();
    await page.getByRole('button', { name: page_ }).first().click();
    for (const name of figures) {
      const figure = page.getByRole('figure', { name });
      await figure.scrollIntoViewIfNeeded();
      await expect(figure.locator('svg.is-drawn').first()).toBeVisible();
      await figure.getByText('See the numbers').click();
      await expect(figure.getByRole('table')).toBeVisible();
    }
  });
}

test('Liquid and Equivalents pages draw their figures', async ({ page }) => {
  for (const [name, figure] of [[/Liquid & Micro-Tapering/, 'Why small steps can need a liquid'],
    [/ASAM Dose-Equivalents Explorer/, 'How far apart the two references are']]) {
    await page.goto('/');
    await page.getByRole('button', { name: /guides →/ }).click();
    await page.getByRole('button', { name }).first().click();
    const el = page.getByRole('figure', { name: figure });
    await el.scrollIntoViewIfNeeded();
    await expect(el.locator('svg.is-drawn')).toBeVisible();
  }
});

test('step links announce the new values', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /guides →/ }).click();
  await page.getByRole('button', { name: /How Tapering Works/ }).first().click();
  await expect(page.locator('.taper-readout[aria-live="polite"]')).toHaveCount(2);
});

test('the caregivers page shows a wave from the outside and ways to help', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /guides →/ }).click();
  await page.getByRole('button', { name: /For Families, Friends & Caregivers/ }).first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'For Families, Friends & Caregivers' })).toBeVisible();
  const figure = page.getByRole('figure', { name: 'A wave, seen from the outside' });
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator('svg.is-drawn')).toHaveCount(1);
  await expect(figure.getByText('Week 9 of 16')).toBeVisible();
  await expect(figure.locator('.taper-readout')).toContainText('A harder stretch');
  await figure.getByRole('button', { name: 'week →' }).click();
  await figure.getByRole('button', { name: 'week →' }).click();
  await expect(figure.locator('.taper-readout')).toContainText('Settling after a wave');
  for (const name of ['What you might notice', 'Ways to help', 'What can add pressure', 'Looking after yourself too'])
    await expect(page.getByRole('heading', { level: 3, name })).toBeVisible();
  await page.getByRole('button', { name: 'Find people who understand' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Find Care' })).toBeVisible();
});
