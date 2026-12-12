import { expect, test } from '@playwright/test';
import { openDock } from './dock-helpers.js';
import { freshState } from '../src/compass/model.js';

test.use({ timezoneId: 'America/Los_Angeles' });

async function openRecord(page, record = freshState({ medication: 'Diazepam', dose: 4, startDate: '2026-11-01' })) {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.setFixedTime(new Date('2026-12-04T22:35:00Z'));
  await page.addInitScript(state => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(state));
  }, record);
  await page.goto('/');
}

test('the Field Dossier saves optional details, keeps care team opt-in, and opens the grounding kit', async ({ page }) => {
  await openRecord(page);
  const nav = page.getByRole('navigation', { name: 'Compass' });
  await page.getByRole('banner').getByRole('button', { name: 'Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Field Dossier' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Ink-stamp emblem' }).getByRole('button')).toHaveCount(6);
  await page.getByRole('button', { name: 'Teacup', exact: true }).click();
  await page.getByRole('textbox', { name: 'Display name or alias' }).fill('Fieldwalker');
  await page.getByRole('button', { name: 'One Day at a Time', exact: true }).click();
  await page.getByRole('combobox', { name: 'Duration of use' }).selectOption('1–3 years');
  await page.getByRole('spinbutton', { name: 'Prior taper attempts' }).fill('0');
  await page.getByRole('textbox', { name: 'Prescriber', exact: true }).fill('Dr. Example');
  await page.getByRole('textbox', { name: 'Custom trigger' }).fill('Crowded shops');
  await page.getByRole('button', { name: 'Add trigger' }).click();
  const kit = page.getByRole('textbox', { name: 'My Grounding Kit' });
  await kit.fill('A quiet room and my written notes.');
  await expect(page.getByRole('checkbox', { name: /Include care-team/ })).not.toBeChecked();
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('status')).toContainText('Profile saved ✓');
  await page.reload();

  await openDock(page);
  await nav.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Open Field Dossier' }).click();
  await expect(page.getByRole('textbox', { name: 'Display name or alias' })).toHaveValue('Fieldwalker');
  await expect(page.getByRole('button', { name: 'Teacup', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Crowded shops' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Concurrent Medications →' }).click();
  await expect(page.locator('#concurrent-medications')).toBeFocused();

  await openDock(page);
  await nav.getByRole('button', { name: 'Path' }).click();
  await page.getByRole('button', { name: 'Clinician Printout' }).click();
  await expect(page.getByText('Dr. Example', { exact: true })).toHaveCount(0);
  await page.getByRole('banner').getByRole('button', { name: 'Profile' }).click();
  await page.getByRole('checkbox', { name: /Include care-team/ }).check();
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('status')).toContainText('Profile saved ✓');
  await openDock(page);
  await nav.getByRole('button', { name: 'Path' }).click();
  await page.getByRole('button', { name: 'Clinician Printout' }).click();
  await expect(page.getByRole('region', { name: 'Care team' })).toContainText('Dr. Example');
  await page.getByRole('checkbox', { name: 'Include care-team details', exact: true }).uncheck();
  await expect(page.getByRole('region', { name: 'Care team' })).toHaveCount(0);

  await openDock(page);
  await nav.getByRole('button', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Rough', exact: true }).click();
  await page.getByRole('button', { name: 'Open my Grounding Kit' }).click();
  await expect(kit).toBeFocused();
  await expect(kit).toHaveValue('A quiet room and my written notes.');
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await page.getByRole('button', { name: 'Having a hard day?' }).click();
  await expect(page.getByRole('button', { name: 'Open my Grounding Kit' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('Calendar shows month-only filters, capped dots, day notes, and a jump to the Timeline', async ({ page }) => {
  const record = freshState({ medication: 'Diazepam', dose: 4, startDate: '2026-11-01' });
  record.events.push({ kind: 'step', date: '2026-12-02', dose: 3.5 });
  record.events.push({ kind: 'hold', date: '2026-12-03', dose: 3.5, lengthDays: 1 });
  record.journal['2026-12-02'] = { weather: 'clear', note: 'A quieter afternoon.' };
  const log = (date, symptomIds, window = false) => ({
    date, symptomIds, window, prnMedEntries: [], activityIds: [], note: '', intensity: '', updatedAt: '2026-12-04T22:30:00Z',
  });
  record.dailyLogs = {
    '2026-11-30': log('2026-11-30', ['vision']),
    '2026-12-02': log('2026-12-02', ['sleep', 'panic', 'gut', 'tension', 'fog'], true),
  };
  await openRecord(page, record);
  await page.getByRole('button', { name: 'Zoom out to Calendar →' }).click();
  const calendar = page.getByRole('region', { name: 'Symptom calendar' });
  await expect(calendar.getByRole('heading', { name: 'December 2026' })).toBeVisible();
  const filters = calendar.getByRole('group', { name: 'Filter by symptom' });
  await expect(filters.getByRole('button', { name: 'Vision / light sensitivity' })).toHaveCount(0);
  const windowDay = calendar.getByRole('button', { name: /^December 2, 2026, Steady Window, recorded reduction/ });
  const rest = calendar.getByRole('button', { name: 'December 3, 2026, Rest Point', exact: true });
  await expect(rest).toHaveCSS('background-color', 'rgb(220, 226, 215)');
  await expect(windowDay).toHaveCSS('background-color', 'rgb(227, 230, 214)');
  await expect(windowDay.locator('.calendar-dots .symptom-dot')).toHaveCount(4);
  await expect(windowDay.locator('.calendar-overflow')).toHaveText('+1');
  await filters.getByRole('button', { name: 'Insomnia / poor sleep' }).click();
  await expect(windowDay).not.toHaveClass(/calendar-cell--dim/);
  await expect(rest).toHaveClass(/calendar-cell--dim/);
  await windowDay.click();
  const card = calendar.getByRole('region', { name: 'December 2, 2026' });
  await expect(card).toContainText('Recorded daily dose · 3.5 mg');
  await expect(card).toContainText('Steady');
  await expect(card).toContainText('A quieter afternoon.');
  await card.getByRole('button', { name: 'Jump to this day →' }).click();
  await expect(page.getByRole('button', { name: 'Timeline', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status', { name: 'Path day record' })).toContainText('A quieter afternoon.');

  await page.getByRole('button', { name: 'Calendar', exact: true }).click();
  await calendar.getByRole('button', { name: 'Previous month' }).click();
  await expect(calendar.getByRole('heading', { name: 'November 2026' })).toBeVisible();
  await expect(filters.getByRole('button', { name: 'Vision / light sensitivity' })).toBeVisible();
  await calendar.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(calendar.getByRole('region', { name: 'December 4, 2026' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});
