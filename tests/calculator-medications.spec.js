import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';
import { addDays, freshState, todayISO } from '../src/compass/model.js';

test('the medication picker follows the selected class and updates the pace and reference', async ({ page }) => {
  await page.goto('/#calculator');
  const picker = page.getByRole('combobox', { name: 'Medication', exact: true });
  await expect(picker).toHaveValue('');
  await picker.selectOption({ label: 'Lorazepam (Ativan)' });
  await expect(picker).toHaveValue('lorazepam');
  await expect(page.getByRole('status').filter({ hasText: /5% of the current dose every 4 weeks for Lorazepam/ })).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Starting daily dose' }).fill('2');
  const strip = page.getByRole('region', { name: 'Lorazepam reference' });
  await expect(strip).toContainText('≈ 10–20 mg');
  await expect(strip).toContainText('10–20 h');

  await picker.selectOption({ label: 'Diazepam (Valium)' });
  await expect(page.getByRole('status').filter({ hasText: /10% of the current dose every 4 weeks for Diazepam/ })).toBeVisible();

  await page.getByRole('combobox', { name: 'Medication class' }).selectOption('antidepressant');
  await expect(picker).toHaveValue('');
  await expect(picker.locator('option', { hasText: 'Lorazepam (Ativan)' })).toHaveCount(0);
  await picker.selectOption({ label: 'Paroxetine (Paxil)' });
  await expect(page.getByRole('region', { name: 'Paroxetine reference' })).not.toContainText('Diazepam equivalent');
});

test('medication fields and full-width pace sliders stack in order on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/#calculator');
  const fields = [
    page.getByRole('combobox', { name: 'Medication class' }),
    page.getByRole('combobox', { name: 'Medication', exact: true }),
    page.getByRole('spinbutton', { name: 'Starting daily dose' }),
    page.getByRole('slider', { name: 'Percent reduction' }),
    page.getByRole('slider', { name: 'Step length' }),
  ];
  for (const field of fields) await expect(field).toBeVisible();
  // The dose field's unit sits beside the number on one hairline, so measure the whole field.
  const boxes = fields.map(field => field.locator('xpath=ancestor-or-self::*[contains(@class, "calculator-input")][1] | self::select | self::input[@type="range"]').last());
  const bounds = await Promise.all(boxes.map(box => box.boundingBox()));
  for (let i = 1; i < bounds.length; i++) {
    expect(bounds[i].y).toBeGreaterThanOrEqual(bounds[i - 1].y + bounds[i - 1].height);
    expect(bounds[i].width).toBeCloseTo(bounds[0].width, 0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('what-if pills explain exactly what changed', async ({ page }) => {
  await page.goto('/#calculator');
  await page.getByRole('spinbutton', { name: 'Starting daily dose' }).fill('10');
  await page.getByRole('button', { name: 'Steady' }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Steady: 10% of the current dose every 2 weeks, changed from 5% every 4 weeks\. The first step is now 10\.00 → 9\.00 mg\./ })).toBeVisible();
  await page.getByRole('button', { name: 'Gentler' }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Gentler: 5% .* changed from 10% every 2 weeks/ })).toBeVisible();
  await page.getByRole('button', { name: 'Preview Rest Point' }).click();
  await expect(page.getByRole('status').filter({ hasText: /every later step shifts two weeks/ })).toBeVisible();
});

test('the live hybrid draft draws the tablet portion and graduated liquid remainder', async ({ page }) => {
  await page.goto('/#calculator');
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('clonazepam');
  await page.getByRole('spinbutton', { name: 'Starting daily dose' }).fill('0.5');
  await page.locator('.calculator-advanced > summary').click();
  await page.getByText('Formulation and dose slots', { exact: true }).click();
  await page.getByRole('radio', { name: 'Tablet + oral liquid' }).check();
  await page.getByRole('button', { name: '0.5 mg', exact: true }).click();
  await page.getByRole('radio', { name: 'Scored halves (0.5)' }).check();
  await page.getByRole('button', { name: '0.1 mg/mL', exact: true }).click();
  const sandbox = page.getByRole('region', { name: 'Live sandbox' });
  await expect(sandbox.getByText('½ × 0.5 mg + 2 mL liquid')).toBeVisible();
  await expect(sandbox.locator('.tablet-portions__icons')).toBeVisible();
  await expect(sandbox.getByRole('img', { name: /^Liquid portion plunger at 2 mL / })).toBeVisible();
  await page.getByRole('button', { name: 'See projection' }).click();
  await expect(page.getByRole('table', { name: 'Projected daily doses by date' }).getByText(/½ × 0.5 mg \+ 2 mL liquid/)).toBeVisible();
});

test('review lists missing endpoint and formulation inputs before submission', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(todayISO(), -10) }));
  await page.goto('/');
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Plan', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Starting daily dose' })).toHaveValue('10');
  const endpoint = page.getByRole('group', { name: 'Where should this draft end?' });
  const floor = page.getByRole('spinbutton', { name: 'Smallest dose change you can measure' });
  await expect(floor).toBeVisible();
  await expect(floor).toHaveValue('');
  const placement = await page.evaluate(() => {
    const group = document.querySelector('.draft-endpoint');
    const field = document.getElementById('projection-measurement-floor');
    const options = document.querySelector('.calculator-advanced');
    return {
      afterEndpoint: Boolean(group.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING),
      beforeDraftOptions: Boolean(field.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING),
      insideCollapsedSection: Boolean(field.closest('details')),
    };
  });
  expect(placement).toEqual({ afterEndpoint: true, beforeDraftOptions: true, insideCollapsedSection: false });
  await expect(page.getByRole('button', { name: /^Use .* mg$/ })).toHaveCount(0);

  const review = page.getByRole('button', { name: 'Review for tracking' });
  await expect(review).toBeDisabled();
  await expect(review).toHaveAccessibleDescription(/For a draft to 0 mg, enter the smallest dose change you can measure/);
  await page.getByRole('button', { name: 'Go to smallest dose change ↑' }).click();
  await expect(floor).toBeFocused();
  await expect(floor).toBeInViewport();
  await expect(floor).toHaveAttribute('aria-describedby', /projection-measurement-floor-hint/);

  await endpoint.getByRole('button', { name: 'Lower goal' }).click();
  await expect(floor).toHaveCount(0);
  await expect(review).toHaveAccessibleDescription(/Enter a target below the starting daily dose/);
  await page.getByRole('spinbutton', { name: 'Lower daily dose (mg)' }).fill('8');
  await page.locator('.calculator-advanced > summary').click();
  await page.getByText('Formulation and dose slots', { exact: true }).click();
  await page.getByRole('radio', { name: 'Oral liquid', exact: true }).check();
  await expect(review).toHaveAccessibleDescription(/Complete the formulation measurements/);
  await page.getByRole('button', { name: 'Go to formulation and dose slots ↓' }).click();
  await expect(page.getByText('Formulation and dose slots', { exact: true })).toBeFocused();
  await page.getByRole('button', { name: '1 mg/mL', exact: true }).click();
  await expect(review).toBeEnabled();
  await endpoint.getByRole('button', { name: 'To 0 mg' }).click();
  await expect(floor).toHaveValue('');
});
