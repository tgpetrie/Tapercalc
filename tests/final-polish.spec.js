import { expect, test } from '@playwright/test';
import { CORE_SYMPTOMS, SENSORY_STARTERS } from '../src/compass/dailyCheckIn.js';
import { freshState } from '../src/compass/model.js';

test('the mobile landing prioritizes local entry and the Library offers a compact topic index and all seven video links', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Continue as a guest' })).toHaveClass(/door--primary/);
  await expect(page.getByText(/stored privately on this device/)).toBeVisible();
  await page.getByRole('button', { name: 'Open taper calculator' }).click();
  await page.getByRole('button', { name: 'Taper support' }).click();
  await page.getByRole('button', { name: '← the shelf' }).click();

  const symptoms = page.getByRole('button', { name: 'Symptoms & recovery', exact: true });
  const support = page.getByRole('button', { name: 'Support & videos', exact: true });
  await expect(symptoms).toHaveAttribute('aria-expanded', 'false');
  await symptoms.click();
  await page.getByRole('button', { name: /Vision, Agoraphobia & Surprising Sensory Symptoms/ }).click();
  await expect(page.getByRole('heading', { name: 'When vision changes are urgent' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'National Eye Institute on retinal detachment' })).toBeVisible();
  await page.getByRole('button', { name: '← the shelf' }).click();
  await support.click();
  await expect(symptoms).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: /Video Library/ }).click();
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
    await page.getByRole('button', { name: 'Tools & references', exact: true }).click();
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
