import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';

test('the calculator starts at zero and updates the dose, syringe, and curve while exploring', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00'));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#calculator');
  const zero = page.getByRole('button', { name: 'To 0 mg', exact: true });
  const lower = page.getByRole('button', { name: 'Lower goal', exact: true });
  const target = page.getByRole('spinbutton', { name: 'Lower daily dose (mg)' });
  await expect(zero).toHaveAttribute('aria-pressed', 'true');
  await expect(target).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'What-if examples' })).toHaveCount(0);
  await page.getByRole('spinbutton', { name: 'Starting daily dose' }).fill('4');
  await page.getByText('Draft options', { exact: true }).click();
  await expect(page.getByRole('group', { name: 'Start date' })).toContainText('Today, December 3');
  const sandbox = page.getByRole('region', { name: 'Live sandbox' });
  await expect(sandbox).toContainText('4.00 mg → 3.80 mg (−0.20 mg)');
  await expect(sandbox).toContainText('Dec 31, 2026');
  const curve = sandbox.locator('.draft-curve__line');
  await expect(curve).toHaveCSS('transition-duration', '0s');
  const initialCurve = await curve.getAttribute('d');

  await page.getByText('Formulation and dose slots', { exact: true }).click();
  await page.getByRole('radio', { name: 'Oral liquid', exact: true }).check();
  await page.getByRole('spinbutton', { name: 'Concentration (mg/mL)' }).fill('4');
  await expect(sandbox.getByRole('img', { name: /plunger at 0.95 mL/ })).toBeVisible();

  await sandbox.getByRole('button', { name: 'Steady', exact: true }).click();
  await expect(sandbox).toContainText('4.00 mg → 3.60 mg (−0.40 mg)');
  await expect(sandbox.getByRole('status')).toContainText('10% of the current dose every 2 weeks');
  await expect(sandbox.getByRole('img', { name: /plunger at 0.9 mL/ })).toBeVisible();
  await expect(curve).not.toHaveAttribute('d', initialCurve);
  await page.getByRole('slider', { name: 'Step length' }).press('ArrowRight');
  await expect(sandbox).toContainText('Dec 24, 2026');

  const rest = sandbox.getByRole('button', { name: 'Preview Rest Point', exact: true });
  await rest.click();
  await expect(rest).toHaveAttribute('aria-pressed', 'true');
  await expect(sandbox.locator('.draft-curve__rest')).toHaveCSS('opacity', '1');
  await expect(sandbox).toContainText('Jan 7, 2027');

  await lower.click();
  await expect(target).toBeVisible();
  await target.fill('0.5');
  await expect(lower).toHaveAttribute('aria-pressed', 'true');
  await zero.click();
  await expect(target).toHaveCount(0);
  await page.getByRole('button', { name: 'See projection' }).click();
  const table = page.getByRole('table', { name: 'Projected daily doses by date' });
  await expect(table.getByRole('row').nth(2)).toContainText('Dec 24, 2026');
  const calendar = page.getByRole('region', { name: 'Projected chart and calendar' });
  await expect(calendar).toContainText('Full projection');
  await calendar.getByRole('button', { name: 'Zoom in' }).click();
  await expect(calendar).toContainText('364 days');
  await calendar.getByRole('button', { name: /Dec 24, 2026.*dose change/ }).click();
  await expect(calendar.getByRole('status')).toContainText('3.6 mg nominal');
  await calendar.getByRole('button', { name: 'Zoom out' }).click();
  await expect(calendar).toContainText('Full projection');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('setup drafts start at zero and can be sealed without tracking a what-if Rest Point', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
  await page.getByRole('spinbutton').first().fill('4');
  await page.getByRole('radio', { name: /Build my own draft/ }).check();
  await page.getByRole('button', { name: 'Continue to calculator', exact: true }).click();
  const zero = page.getByRole('button', { name: 'To 0 mg', exact: true });
  await expect(zero).toHaveAttribute('aria-pressed', 'true');
  const sandbox = page.getByRole('region', { name: 'Live sandbox' });
  await sandbox.getByRole('button', { name: 'Preview Rest Point', exact: true }).click();
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  const sealed = page.getByRole('button', { name: 'Draft sealed', exact: true });
  await expect(sealed.locator('.ink-mark path')).toHaveCSS('animation-name', 'path-draw');

  const review = page.getByRole('button', { name: 'Review for tracking' });
  await expect(review).toBeDisabled();
  await expect(review).toHaveAccessibleDescription(/smallest dose change you can measure/);
  await page.reload();
  await openDock(page);
  await page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name: 'Plan' }).click();
  await expect(zero).toHaveAttribute('aria-pressed', 'true');
  await expect(sandbox.getByRole('button', { name: 'Preview Rest Point', exact: true })).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('button', { name: 'My route', exact: true }).click();
  await expect(page.getByRole('button', { name: 'All the way to 0 mg' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Stop at a lower dose' }).click();
  await page.getByRole('spinbutton', { name: 'Lower daily dose (mg)' }).fill('2');
  await expect(sandbox.getByRole('heading', { name: 'Your First Step' })).toBeVisible();
});
