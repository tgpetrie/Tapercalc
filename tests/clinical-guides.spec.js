import { expect, test } from '@playwright/test';

const preference = (page, name) => page.getByRole('banner').getByRole('button', { name });
const guides = [
  ['NICE NG215', 'Medicines, dependence & withdrawal', 'https://www.nice.org.uk/guidance/ng215'],
  ['ASAM benzodiazepine guideline', 'A safer conversation about benzodiazepine tapering', 'https://www.asam.org/quality-care/clinical-guidelines/benzodiazepine-tapering'],
  ['Maudsley hyperbolic tapering', 'Why smaller steps can matter more near the end', 'https://www.wiley.com/'],
  ['The Ashton Manual', 'Gradual withdrawal & non-linear recovery', 'https://www.benzoinfo.com/ashtonmanual/'],
];

async function openLibrary(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Field Guide & Library/ }).click();
}

test('four clinical references are native guides with internal navigation and attributed sources', async ({ page }) => {
  await openLibrary(page);
  const process = page.getByRole('region', { name: 'Tapering Foundations & Clinical Guidelines', exact: true });
  for (const [door, title, source] of guides) {
    await process.getByRole('button', { name: new RegExp(door) }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByRole('button', { name: '← Back to Library' })).toBeVisible();
    await expect(page.locator('.clinical-guide svg')).toHaveCount(door === 'NICE NG215' ? 2 : 1);
    await expect(page.getByText('SOURCE & ATTRIBUTION', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Read official source ↗' })).toHaveAttribute('href', new RegExp(source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await expect(page.getByRole('button', { name: 'Open Prescriber Worksheet' })).toBeVisible();
    if (door.startsWith('ASAM')) await expect(page.getByRole('button', { name: 'Open ASAM Dose-Equivalents Explorer' })).toBeVisible();
    await page.getByRole('button', { name: '← Back to Library' }).click();
  }
});

test('clinical guides fit 375px and 1280px in Dark, Light, and Nightstand modes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openLibrary(page);
  const process = page.getByRole('region', { name: 'Tapering Foundations & Clinical Guidelines', exact: true });
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await process.getByRole('button', { name: /NICE NG215/ }).click();
    for (const [theme, next] of [['dark', 'nightstand'], ['nightstand', 'light'], ['light', 'dark']]) {
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.locator('.clinical-guide')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const contrast = await page.locator('.clinical-guide svg').first().evaluate(svg => {
        const figure = getComputedStyle(svg.closest('figure'));
        const stroke = getComputedStyle(svg.querySelector('path')).stroke;
        return { foreground: stroke, background: figure.backgroundColor };
      });
      expect(contrast.foreground).not.toBe(contrast.background);
      await expect(page.locator('.clinical-guide *').first()).toHaveCSS('animation-name', 'none');
      await preference(page, `Switch to ${next} mode`).click();
    }
    await page.getByRole('button', { name: '← Back to Library' }).click();
  }
});

test('clinical guide actions stay inside COMPASS before any official-source exit', async ({ page }) => {
  await openLibrary(page);
  await page.getByRole('region', { name: 'Tapering Foundations & Clinical Guidelines', exact: true })
    .getByRole('button', { name: /ASAM benzodiazepine guideline/ }).click();
  await page.getByRole('button', { name: 'Open Prescriber Worksheet' }).click();
  await expect(page.getByRole('heading', { name: 'Prescriber Discussion & Taper Plan Worksheet' })).toBeVisible();
  await page.getByRole('button', { name: '← Back to Library' }).first().click();
  await page.getByRole('region', { name: 'Tapering Foundations & Clinical Guidelines', exact: true })
    .getByRole('button', { name: /ASAM benzodiazepine guideline/ }).click();
  await page.getByRole('button', { name: 'Open ASAM Dose-Equivalents Explorer' }).click();
  await expect(page.getByRole('heading', { name: /Dose-Equivalents/ })).toBeVisible();
});
