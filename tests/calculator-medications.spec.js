import { expect, test } from '@playwright/test';
import { addDays, freshState, todayISO } from '../src/compass/model.js';

test('specific medication chips set a gentle starting example and show equivalence and half-life', async ({ page }) => {
  await page.goto('/#calculator');
  const lorazepam = page.getByRole('button', { name: 'Lorazepam (Ativan)' });
  await lorazepam.click();
  await expect(lorazepam).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status').filter({ hasText: /5% of the current dose every 4 weeks for Lorazepam/ })).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Starting daily dose' }).fill('2');
  const strip = page.getByRole('region', { name: 'Lorazepam reference' });
  await expect(strip).toContainText('≈ 10–20 mg');
  await expect(strip).toContainText('10–20 h');

  await page.getByRole('button', { name: 'Diazepam (Valium)' }).click();
  await expect(page.getByRole('status').filter({ hasText: /10% of the current dose every 4 weeks for Diazepam/ })).toBeVisible();

  await page.getByRole('combobox', { name: 'Medication class' }).selectOption('antidepressant');
  await expect(page.getByRole('button', { name: 'Paroxetine (Paxil)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lorazepam (Ativan)' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Paroxetine (Paxil)' }).click();
  await expect(page.getByRole('region', { name: 'Paroxetine reference' })).not.toContainText('Diazepam equivalent');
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

test('the minimum measurable step sits beside "To 0 mg", starts blank, and the review error focuses it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, freshState({ medication: 'Diazepam', dose: 10, startDate: addDays(todayISO(), -10) }));
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Calculator', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Starting daily dose' })).toHaveValue('10');
  const endpoint = page.getByRole('group', { name: 'Where should this draft end?' });
  const floor = page.getByRole('spinbutton', { name: 'Minimum measurable step' });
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

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Review for tracking' }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a lower nonzero target or a pharmacist-verified minimum measurable step.');
  await expect(floor).toBeFocused();
  await expect(floor).toBeInViewport();
  await expect(floor).toHaveAttribute('aria-invalid', 'true');
  await expect(floor).toHaveAttribute('aria-describedby', /projection-measurement-floor-hint/);

  await endpoint.getByRole('button', { name: 'Lower goal' }).click();
  await expect(floor).toHaveCount(0);
  await endpoint.getByRole('button', { name: 'To 0 mg' }).click();
  await expect(floor).toHaveValue('');
});
