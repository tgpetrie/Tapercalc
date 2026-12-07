// Captures the Library's rendered text and screenshots so a refactor can be
// compared with the build before it. Run against `npm run preview`:
//   node scripts/library-snapshot.mjs <out-dir> [base-url]
// Writes <out-dir>/text/<entry>.txt for every Library entry and
// <out-dir>/shots/<theme>-<width>-<page>.png for a representative set.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const [out = 'library-snapshot', base = 'http://127.0.0.1:4173/'] = process.argv.slice(2);
const THEMES = ['dark', 'light', 'nightstand'];
const WIDTHS = [375, 1280];
const SHOT_PAGES = [
  'The Dysregulated Nervous System', 'Windows, Waves & Typical Symptoms', 'Evidence-Backed Support & Therapies',
  'Vitamins & Supplements While Taking Benzodiazepines', 'NICE NG215', 'Find Care',
  'For Families, Friends & Caregivers', 'Urgent Warning Signs & Crisis Support',
];
const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

async function openIndex(page) {
  await page.goto(base);
  await page.getByRole('button', { name: /Field Guide & Library/ }).click();
  await page.getByRole('heading', { level: 1, name: 'Library' }).waitFor();
}

// Opens an index entry by its title, whether rows open in one tap or expand first.
async function openEntry(page, title) {
  const toggle = page.locator('.library-entry__toggle, [data-library-entry]')
    .filter({ hasText: title }).first();
  const controls = await toggle.getAttribute('aria-controls');
  await toggle.click();
  if (controls) await page.locator(`[id="${controls}"]`).getByRole('button').first().click();
  await page.waitForTimeout(150);
}

async function titles(page) {
  return page.locator('.library-entry__title, [data-library-entry-title]').allInnerTexts();
}

const browser = await chromium.launch({ executablePath: process.env.COMPASS_BROWSER_EXECUTABLE || undefined });
// Start clean so a removed entry can't leave an old file behind in the diff.
await rm(`${out}/text`, { recursive: true, force: true });
await rm(`${out}/shots`, { recursive: true, force: true });
await mkdir(`${out}/text`, { recursive: true });
await mkdir(`${out}/shots`, { recursive: true });

const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await openIndex(page);
await writeFile(`${out}/text/_index.txt`, await page.locator('main.library').innerText());
const all = [...new Set(await titles(page))];
for (const title of all) {
  await openIndex(page);
  await openEntry(page, title);
  if (await page.getByRole('heading', { level: 1, name: 'Library' }).isVisible()) continue; // external link
  await writeFile(`${out}/text/${slug(title)}.txt`, await page.locator('main.library').innerText());
}
await page.close();

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    await context.addInitScript(value => localStorage.setItem('compass.theme.v1', value), theme);
    const shot = await context.newPage();
    await openIndex(shot);
    await shot.screenshot({ path: `${out}/shots/${theme}-${width}-index.png`, fullPage: true });
    for (const title of SHOT_PAGES) {
      await openIndex(shot);
      await openEntry(shot, title);
      await shot.screenshot({ path: `${out}/shots/${theme}-${width}-${slug(title)}.png`, fullPage: true });
    }
    await context.close();
  }
}
await browser.close();
console.log(`${all.length} entries captured in ${out}`);
