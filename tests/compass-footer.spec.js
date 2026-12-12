import { devices, expect, test } from '@playwright/test';
import { checkContrast } from './contrast-helper.js';
import { openDock } from './dock-helpers.js';
import { openLibraryCard } from './library-helpers.js';

const copyright = "☆ © 2026 Tom's Tech ☆";
const footer = page => page.locator('footer.compass-footer');
const back = page => page.getByRole('button', { name: '← Back to Library' });
const nav = (page, name) => page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name, exact: true });

async function checkFooter(page, container = footer(page)) {
  const notice = container.locator('.copyright-notice');
  await expect(notice).toBeVisible();
  await expect(notice).toHaveText(copyright);
  const stars = notice.locator('span[aria-hidden="true"]');
  await expect(stars).toHaveText(['☆', '☆']);
  const distinct = await stars.first().evaluate(star =>
    matchMedia('print').matches || getComputedStyle(star).color !== getComputedStyle(star.parentElement).color);
  expect(distinct).toBe(true);
  const viewport = await page.evaluate(() => document.documentElement.clientWidth);
  expect(viewport).toBe(page.viewportSize().width);
  const { x, width } = await notice.boundingBox();
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(viewport);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport);
}

for (const [theme, width] of [['dark', 393], ['nightstand', 320], ['light', 320]]) {
  test.describe(`${theme} at ${width}px`, () => {
    const { userAgent, deviceScaleFactor, isMobile, hasTouch } = devices[width === 393 ? 'iPhone 15' : 'iPhone SE'];
    test.use({ userAgent, deviceScaleFactor, isMobile, hasTouch,
      viewport: { width, height: width === 393 ? 852 : 568 }, reducedMotion: 'reduce' });

    test('copyright fits the main public views and meets theme contrast', async ({ page }) => {
      await page.addInitScript(value => localStorage.setItem('compass.theme.v1', value), theme);
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Plan and track your taper.' })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await checkFooter(page);
      await page.getByRole('button', { name: /guides →/ }).click();
      await expect(page.getByRole('searchbox', { name: 'Search the Library' })).toBeVisible();
      await checkFooter(page);
      await page.getByRole('region', { name: 'Psychedelics & combinations' }).getByRole('button', { name: /^Myth Buster/ }).click();
      await page.locator('.myth-card summary').first().click();
      await expect(page.getByRole('heading', { name: 'What clinical guidance says' })).toBeVisible();
      await checkFooter(page);
      await checkContrast(page, `Myth Buster and its copyright at ${width}px in ${theme}`);
      await page.getByRole('button', { name: /^Psilocybin & Antidepressants/ }).click();
      await expect(page.getByRole('heading', { name: /^Psilocybin & Antidepressants/ })).toBeVisible();
      await checkFooter(page);

      await openDock(page);
      await nav(page, 'Calculator').click();
      await expect(page.getByRole('heading', { name: 'Taper calculator' })).toBeVisible();
      await checkFooter(page);
      await page.getByRole('banner').getByRole('button', { name: 'Sign in', exact: true }).click();
      const signIn = page.getByRole('dialog', { name: 'Welcome back' });
      await checkFooter(page, signIn.locator('footer'));
      await signIn.getByRole('button', { name: 'Continue as guest' }).click();
      await expect(page.getByRole('heading', { name: 'Set up your taper' })).toBeVisible();
      await checkFooter(page);
    });
  });
}

test('the shared shell covers recorded views, clinical guides and the print layout', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Look around with a sample route' }).click();
  for (const view of ['Today', 'Path', 'Plan', 'Profile', 'Settings', 'Library']) {
    if (view !== 'Profile') await openDock(page);
    await (view === 'Profile' ? page.getByRole('banner').getByRole('button', { name: view, exact: true }) : nav(page, view)).click();
    await checkFooter(page);
  }

  const foundations = page.getByRole('region', { name: 'The science' });
  for (const name of [/^NICE NG215/, /^ASAM Benzodiazepine Tapering Guideline/, /^The Maudsley/, /^The Ashton Manual/]) {
    await foundations.getByRole('button', { name }).click();
    await expect(back(page)).toBeVisible();
    await checkFooter(page);
    await back(page).click();
  }

  await openLibraryCard(page, /^Print Studio/);
  await page.getByRole('button', { name: 'Preview & Customize Prescriber Worksheet' }).click();
  await expect(page.getByRole('heading', { name: 'Prescriber Discussion & Taper Plan Worksheet' })).toBeVisible();
  await checkFooter(page);
  await page.emulateMedia({ media: 'print' });
  await checkFooter(page);
  await expect(nav(page, 'Library')).toBeHidden();
});

test('the standalone share link and its printable summary include the copyright', async ({ page }) => {
  test.skip(!process.env.COMPASS_TEST_CLOUD, 'Requires a cloud-configured test build');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route('**/rest/v1/rpc/get_compass_shared_summary', route => route.fulfill({
    json: { medication: 'Diazepam', startDate: '2026-10-26', events: [], journal: {} },
  }));
  await page.goto('/?share=test');
  await expect(page.getByText('Read-only snapshot shared with you')).toBeVisible();
  await checkFooter(page);
  await page.emulateMedia({ media: 'print' });
  await checkFooter(page);
});

test('the copyright clears the floating design review controls at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?design');
  const notice = footer(page).locator('.copyright-notice');
  await expect(notice).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(notice).toBeInViewport({ ratio: 1 });
  const noticeBounds = await notice.boundingBox();
  const switcherBounds = await page.getByRole('group', { name: 'Visual variation' }).boundingBox();
  expect(noticeBounds.y + noticeBounds.height).toBeLessThanOrEqual(switcherBounds.y);
});
