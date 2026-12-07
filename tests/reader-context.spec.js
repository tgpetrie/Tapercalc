import { expect, test } from '@playwright/test';

test('Viewing for opens inline, reorders a few rows, keeps every group, and is remembered', async ({ page }) => {
  page.setDefaultTimeout(8000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /guides →/ }).click();
  const line = page.locator('.reader-context__line');
  await expect(line).toContainText('Viewing for: Myself · Just planning');
  const forYou = page.getByRole('region', { name: 'For where you are' });
  await expect(forYou.getByRole('listitem')).toHaveCount(3);
  await expect(forYou.locator('.library-row__title').first()).toHaveText('How Tapering Works');

  const change = page.getByRole('button', { name: 'Change', exact: true });
  await expect(change).toHaveAttribute('aria-expanded', 'false');
  await change.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('group', { name: 'Who is reading' }).getByRole('button', { name: 'Supporting someone' }).click();
  await page.getByRole('group', { name: 'Where you are' }).getByRole('button', { name: 'Rough patch / holding' }).click();
  await expect(line).toContainText('Someone I support · Rough patch / holding');
  await expect(forYou.locator('.library-row__title').first()).toHaveText('For Families, Friends & Caregivers');
  for (const group of ['Right now', 'Understand what’s happening', 'Pace it with your prescriber', 'Check before you combine', 'People who can help']) {
    await expect(page.getByRole('region', { name: group, exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: /guides →/ }).click();
  await expect(page.locator('.reader-context__line')).toContainText('Someone I support · Rough patch / holding');

  // Back from a curated row lands on that same row, not its twin in the groups below.
  await forYou.getByRole('button', { name: /^For Families, Friends & Caregivers/ }).click();
  await page.getByRole('button', { name: '← Back to Library' }).click();
  await expect(forYou.getByRole('button', { name: /^For Families, Friends & Caregivers/ })).toBeFocused();
});
