import { expect } from '@playwright/test';

// On phones the pages sit behind one dot (DESIGN_SYSTEM.md §4.5). Open it first
// when it is closed; on wider screens the bar is always open and this does nothing.
export async function openDock(page) {
  const nav = page.getByRole('navigation', { name: 'Compass' });
  await nav.first().waitFor();
  // Public pages (Calculator, Library without an account) have header links, not the dock.
  if ((page.viewportSize()?.width ?? 1280) > 640 || !(await page.locator('nav.dock').count())) return;
  const dot = nav.locator('.dock__dot');
  // The dot steps aside while a field has focus (a phone keyboard is likely open).
  await page.evaluate(() => document.activeElement?.blur?.());
  await expect(dot).toBeVisible();
  if (await dot.getAttribute('aria-expanded') === 'false') await dot.click();
  await expect(dot).toHaveAttribute('aria-expanded', 'true');
}

// Choosing a page from the dot zooms the next screen in; wait for it to settle before measuring.
export async function settled(page) {
  await page.waitForFunction(() => !('navZoom' in document.documentElement.dataset));
}
