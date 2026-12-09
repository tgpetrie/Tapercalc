import { expect, test } from '@playwright/test';
import { openLibraryCard } from './library-helpers.js';
import { CORE_SYMPTOMS, SENSORY_STARTERS } from '../src/compass/dailyCheckIn.js';
import { freshState } from '../src/compass/model.js';

test('the mobile landing prioritizes local entry and the Library offers direct access to the curated videos', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Start a taper' })).toHaveClass(/door--primary/);
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  const entry = page.getByRole('dialog', { name: 'Start a taper' });
  await expect(entry.getByText(/Guest records stay in this browser/)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /guides →/ }).click();

  for (const title of ['Right now', 'Understand what’s happening', 'Pace it with your prescriber',
    'Check before you combine', 'People who can help']) {
    await expect(page.getByRole('region', { name: title, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('region', { name: 'Check before you combine' }).getByRole('button', { name: /^Myth Buster/ })).toBeVisible();
  // The wave triage lives on the Waves page now, never behind tabs on the index.
  await expect(page.getByRole('tab')).toHaveCount(0);
  await page.getByRole('button', { name: 'Understand what’s happening', exact: true }).click();
  await openLibraryCard(page, /Vision, Agoraphobia & Surprising Sensory Symptoms/);
  await expect(page.getByRole('heading', { name: 'When vision changes are urgent' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'National Eye Institute on retinal detachment' })).toBeVisible();
  await page.getByRole('button', { name: '← Back to Library' }).click();
  await page.getByRole('button', { name: 'People who can help', exact: true }).click();
  await page.getByRole('button', { name: /^Video Library Clinical talks/ }).click();
  const videos = page.getByRole('link', { name: /Open on YouTube/ });
  await expect(videos).toHaveCount(19);
  for (const link of await videos.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
  await expect(page.locator('iframe')).toHaveCount(0);
  for (const [topic, count] of [
    ['Tapering Guidelines', 1], ['Post-Taper & Waves', 4], ['Symptoms & Nervous System', 3],
    ['Family & Relationships', 1], ['Tapering Fundamentals', 3], ['All', 19],
  ]) {
    await page.getByRole('button', { name: topic, exact: true }).click();
    await expect(videos).toHaveCount(count);
  }
  await expect(page.locator('.video-card__duration')).toHaveCount(18);
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ body: '' }));
  const questionVideo = page.locator('.video-card').filter({ hasText: 'Common Patient Questions About Benzodiazepine Tapering' });
  await expect(questionVideo.locator('.video-card__duration')).toHaveText('10:30');
  await questionVideo.getByText('Jump to a chapter').click();
  await questionVideo.getByRole('button', { name: /What happens during a taper/ }).click();
  await expect(questionVideo.locator('iframe')).toHaveAttribute('src', /neGNt1vMWB8.*start=208/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('coping exercises and persistent symptoms are in separate Library categories', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /guides →/ }).click();
  await page.getByRole('button', { name: 'Right now', exact: true }).click();
  await openLibraryCard(page, /Evidence-Backed Support & Therapies/);
  // The hard-morning practice lives with the exercises now, with all three starts on the page.
  await expect(page.getByRole('region', { name: 'Choose a first step' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Try one small start' }).click();
  const starts = page.getByRole('region', { name: 'Choose a first step' });
  await expect(starts.getByRole('heading', { name: 'Start in bed' })).toBeVisible();
  await expect(starts.getByRole('heading', { name: 'Move to a seat' })).toBeVisible();
  await expect(starts.getByRole('heading', { name: 'Freshen up' })).toBeVisible();
  await expect(starts).toContainText('washcloth at the bedside');
  await page.getByRole('button', { name: '← Back to Library' }).click();
  // Back keeps the filter that was chosen; Clear filters returns to everything.
  await expect(page.getByRole('button', { name: 'Right now', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-entry="behavioral-tools"]')).toBeFocused();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Understand what’s happening', exact: true }).click();
  await openLibraryCard(page, /Longer Recovery Windows/);
  await expect(page.getByRole('heading', { name: 'Longer Recovery Windows' })).toBeVisible();
  await expect(page.getByText(/only a subset of people/)).toBeVisible();
  await page.getByRole('button', { name: '← Back to Library' }).click();
  await openLibraryCard(page, /Windows, Waves & Typical Symptoms/);
  await expect(page.getByRole('heading', { name: 'Windows, Waves & Typical Symptoms' })).toBeVisible();
  await expect(page.locator('.reading')).not.toContainText(/protracted/i);
  await expect(page.getByRole('region', { name: 'Choose a first step' })).toHaveCount(0);
});

test('liquid reference is reachable from the calculator and filters labeled concentrations', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#calculator');
  await page.getByRole('button', { name: 'Liquid formulations & oral syringes' }).click();
  await expect(page.getByRole('heading', { name: 'Liquid & Micro-Tapering Formulations' })).toBeVisible();
  await page.getByRole('button', { name: 'Antidepressants', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Find a medication' }).fill('sertraline');
  const row = page.getByRole('row').filter({ hasText: 'Sertraline' });
  await expect(row).toContainText('20 mg/mL');
  await expect(row).toContainText('Dilute each dose');
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Watch oral-syringe measurement' }).click();
  await expect(page.getByRole('button', { name: 'Liquid & Syringe Measurement' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Video Library', exact: true })).toBeVisible();
});

test('the public calculator and Library hide diazepam-equivalence prompts for each non-benzo class', async ({ page }) => {
  await page.goto('/#calculator');
  const classPicker = page.getByRole('combobox', { name: 'Medication class', exact: true });
  const explorer = page.getByRole('button', { name: /ASAM Dose-Equivalents/i });
  await expect(explorer).toBeVisible();
  for (const classId of ['antidepressant', 'zDrug', 'gabapentinoid']) {
    await classPicker.selectOption(classId);
    await expect(explorer).toHaveCount(0);
    await page.getByRole('button', { name: 'Find care' }).click();
    await page.getByRole('button', { name: '← Back to Library' }).click();
    await expect(explorer).toHaveCount(0);
    await page.getByRole('button', { name: /^ASAM Benzodiazepine Tapering Guideline/ }).click();
    await expect(page.getByRole('link', { name: 'Read official source ↗' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open ASAM Dose-Equivalents Explorer' })).toHaveCount(0);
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

test('public Home lists four Library picks and keeps Print Studio in the Library', async ({ page }) => {
  page.setDefaultTimeout(8000);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const explore = page.getByRole('region', { name: 'From the library' });
  const rows = explore.locator('.landing__reading-rows');
  await expect(rows.getByRole('button')).toHaveCount(4);
  await expect(explore.getByRole('button', { name: /printables|print studio/i })).toHaveCount(0);
  await expect(explore.getByRole('button', { name: 'All 33 guides →' })).toBeVisible();
  const titles = await rows.locator('.landing__reading-title').allTextContents();
  expect(titles).toEqual(['How Tapering Works', 'Windows, Waves & Typical Symptoms', 'Working With Your Prescriber', 'How Compass calculates']);
  for (const title of titles.slice(0, 2)) {
    await rows.getByRole('button', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Compass home' }).click();
  }

  await explore.getByRole('button', { name: /guides →/ }).click();
  await openLibraryCard(page, /^Windows, Waves & Typical Symptoms/);
  const triage = page.getByRole('region', { name: 'Wave or something else?' });
  for (const block of ['Delayed Wave (Days 3–10)', 'Nervous System Overload', 'When to Call a Doctor']) {
    await expect(triage.getByRole('region', { name: block })).toBeVisible();
  }
  await expect(triage.getByRole('region', { name: 'When to Call a Doctor' })).toContainText('emergency care');
  await page.getByRole('button', { name: '← Back to Library' }).click();
  const search = page.getByRole('searchbox', { name: 'Search the Library' });
  await search.fill('kava');
  await expect(page.getByRole('button', { name: /Vitamins & Supplements While Taking Benzodiazepines/ })).toBeVisible();
  await search.fill('windows and waves');
  const video = page.getByRole('button', { name: /Panel discussion/ });
  await expect(video).toBeVisible();
  await video.click();
  await expect(page.getByRole('link', { name: /Open on YouTube/ }).first()).toHaveAttribute('href', /youtube\.com/);
  await page.getByRole('button', { name: '← Back to Library' }).click();
  await expect(search).toHaveValue('windows and waves');
  await search.fill('pocket');
  await expect(page.getByRole('button', { name: /Print Studio/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
