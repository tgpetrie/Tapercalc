import { expect, test } from '@playwright/test';
import { openLibraryCard } from './library-helpers.js';
import { CORE_SYMPTOMS, SENSORY_STARTERS } from '../src/compass/dailyCheckIn.js';
import { freshState } from '../src/compass/model.js';

test('the mobile landing prioritizes local entry and the Library offers a compact topic index and all seven video links', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Start a taper record' })).toHaveClass(/door--primary/);
  await expect(page.getByText(/stored privately on this device/)).toBeVisible();
  await page.getByRole('button', { name: 'Open taper calculator' }).click();
  await page.getByRole('button', { name: 'Taper support' }).click();
  await page.getByRole('button', { name: '← the shelf' }).click();

  await expect(page.getByRole('region', { name: 'Quick Doors' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Wave or Something Else?' })).toBeVisible();
  await page.getByRole('button', { name: 'Body & Nervous System', exact: true }).click();
  const doctorTab = page.getByRole('tab', { name: 'When to Call a Doctor' });
  await expect(doctorTab).toHaveCount(0);
  await openLibraryCard(page, /Vision, Agoraphobia & Surprising Sensory Symptoms/);
  await expect(page.getByRole('heading', { name: 'When vision changes are urgent' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'National Eye Institute on retinal detachment' })).toBeVisible();
  await page.getByRole('button', { name: '← the shelf' }).click();
  await page.getByRole('button', { name: 'Videos & Support', exact: true }).click();
  await openLibraryCard(page, /^Video Library /);
  const videos = page.getByRole('link', { name: /Open on YouTube/ });
  await expect(videos).toHaveCount(7);
  for (const link of await videos.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  await expect(page.locator('iframe')).toHaveCount(0);
  for (const [topic, count] of [
    ['Tapering Guidelines', 1], ['Post-Taper & Waves', 4], ['Symptoms & Nervous System', 3],
    ['Family & Relationships', 1], ['All', 7],
  ]) {
    await page.getByRole('button', { name: topic, exact: true }).click();
    await expect(videos).toHaveCount(count);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('the public calculator and Library hide diazepam-equivalence prompts for each non-benzo class', async ({ page }) => {
  await page.goto('/#calculator');
  const classPicker = page.getByRole('combobox', { name: 'Medication class', exact: true });
  const explorer = page.getByRole('button', { name: /ASAM dose-equivalents reference/i });
  await expect(explorer).toBeVisible();
  for (const classId of ['antidepressant', 'zDrug', 'gabapentinoid']) {
    await classPicker.selectOption(classId);
    await expect(explorer).toHaveCount(0);
    await page.getByRole('button', { name: 'Taper support' }).click();
    await page.getByRole('button', { name: '← the shelf' }).click();
    await expect(explorer).toHaveCount(0);
    await page.getByRole('button', { name: 'Calculator', exact: true }).click();
  }
  await classPicker.selectOption('benzodiazepine');
  await expect(explorer).toBeVisible();
});

test('a saved profile shows both sensory starter tags in Today', async ({ page }) => {
  const record = { ...freshState({ medication: 'Diazepam', dose: 10 }),
    symptomCatalog: CORE_SYMPTOMS.filter(tag => !SENSORY_STARTERS.includes(tag)) };
  await page.addInitScript(saved => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(saved));
  }, record);
  await page.goto('/');
  await page.getByText('Daily Check-In (Optional)', { exact: true }).click();
  for (const tag of SENSORY_STARTERS) {
    const button = page.getByRole('button', { name: tag.label, exact: true });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }
});

test('public Home opens all four exploration doors without setting up a record', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const explore = page.getByRole('region', { name: 'Explore Without Starting a Plan' });
  await expect(explore.getByRole('button')).toHaveCount(4);
  for (const [door, title] of [
    ['Field Guide & Library', 'Library'],
    ['Dose Equivalents Explorer', 'ASAM dose-equivalents reference'],
    ['Doctor Visit & Printables', 'Printable tools'],
    ['Curated Videos & Support', 'Video Library'],
  ]) {
    await explore.getByRole('button', { name: new RegExp(door) }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    if (door === 'Doctor Visit & Printables') {
      await expect(page.getByRole('button', { name: 'Questions to Ask Your Prescriber or Pharmacist' })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Compass home' }).click();
  }

  await explore.getByRole('button', { name: /Field Guide & Library/ }).click();
  const delayed = page.getByRole('tab', { name: /Delayed Wave/ });
  await delayed.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Nervous System Overload' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'When to Call a Doctor' }).click();
  await expect(page.getByRole('tabpanel', { name: 'When to Call a Doctor' })).toContainText('emergency care');
  const search = page.getByRole('searchbox', { name: 'Search the Library' });
  await search.fill('kava');
  await expect(page.getByRole('button', { name: /Vitamins & Supplements While Taking Benzodiazepines/ })).toBeVisible();
  await search.fill('windows and waves');
  const video = page.locator('.library-entry').filter({ hasText: 'Panel discussion' });
  await expect(video).toBeVisible();
  await video.getByRole('button', { name: /What Are/ }).click();
  await expect(video.getByRole('link', { name: /Open on YouTube/ })).toHaveAttribute('href', /youtube\.com/);
  await search.fill('pocket');
  await expect(page.getByRole('button', { name: /Pocket Card/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
