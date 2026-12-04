import { expect, test } from '@playwright/test';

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
