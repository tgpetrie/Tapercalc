import { expect, test } from '@playwright/test';
import { addDays, commitStrategy, freshState, todayISO } from '../src/compass/model.js';

const user = { id: 'eb1dc168-9600-4c68-b6fa-9cf3781bfa18', aud: 'authenticated', email: 'test@example.com' };
const settings = page => page.getByRole('button', { name: 'Settings', exact: true });
const caffeine = page => page.getByRole('group', { name: 'Context (optional)' }).getByRole('button', { name: 'Caffeine' });

async function signIn(page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Welcome back' });
  await dialog.getByLabel('Email').fill(user.email);
  await dialog.getByLabel('Password', { exact: true }).fill('fixture-password');
  await dialog.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test('a guest-only build offers local records without sending any Supabase requests', async ({ page }) => {
  test.skip(Boolean(process.env.COMPASS_TEST_CLOUD), 'Requires a build without Supabase variables');
  const requests = [];
  page.on('request', request => {
    if (/\/(auth|rest)\/v1\//.test(request.url())) requests.push(request.url());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Welcome back' });
  await expect(dialog.getByText('Cloud accounts aren’t enabled here.', { exact: false })).toBeVisible();
  await expect(dialog.getByLabel('Email')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Continue as guest' }).click();
  await page.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
  await page.getByRole('spinbutton', { name: 'Total daily dose, in mg' }).fill('4');
  await page.getByRole('button', { name: 'Continue to my record' }).click();
  await settings(page).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export Local Backup (.json)' }).click();
  const backup = await download;
  await page.locator('input[type="file"][accept*=".json"]').setInputFiles(await backup.path());
  await settings(page).click();
  await expect(page.getByLabel('Current profile').locator('option')).toHaveCount(2);
  await page.reload();
  await expect(settings(page)).toBeVisible();
  await settings(page).click();
  await page.getByRole('button', { name: 'Add profile' }).click();
  const entry = page.getByRole('dialog', { name: 'Start a taper' });
  await expect(entry.getByRole('button', { name: 'Create account' })).toHaveCount(0);
  await entry.getByRole('button', { name: 'Continue as guest' }).click();
  await expect(page.getByRole('heading', { name: 'Set up your taper' })).toBeVisible();
  await page.getByRole('button', { name: 'Return to current profile' }).click();
  await expect(settings(page)).toBeVisible();
  expect(requests).toEqual([]);
});

test('the start choice promotes accounts and opens setup after signing in with an existing taper', async ({ page }) => {
  test.skip(!process.env.COMPASS_TEST_CLOUD, 'Requires a cloud-configured test build');
  await page.route(/\/auth\/v1\/token\?grant_type=password/, route => route.fulfill({
    json: { access_token: 'test-session', refresh_token: 'test-refresh', expires_in: 3600, user },
  }));
  await page.route(/\/rest\/v1\/compass_profiles(?:\?|$)/, route => route.fulfill({
    json: [{ profile_id: 'eaac7461-37ef-45c5-aec9-1aca2beb411f', revision: '89c99f77-01d0-46a6-8510-f79849e74b1a',
      state: freshState({ medication: 'Diazepam', dose: 4 }) }],
  }));
  await page.goto('/');
  await page.getByRole('main').getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('dialog', { name: 'Create your account' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  const choice = page.getByRole('dialog', { name: 'Start a taper' });
  await expect(choice.getByRole('button', { name: 'Create account' })).toHaveClass(/door--primary/);
  await expect(choice.getByRole('button', { name: 'Continue as guest' })).toBeVisible();
  await choice.getByRole('button', { name: 'Create account' }).click();
  const signup = page.getByRole('dialog', { name: 'Create your account' });
  await signup.getByRole('button', { name: 'Already have an account? Sign in' }).click();
  const signin = page.getByRole('dialog', { name: 'Welcome back' });
  await signin.getByLabel('Email').fill(user.email);
  await signin.getByLabel('Password', { exact: true }).fill('fixture-password');
  await signin.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Set up your taper' })).toBeVisible();
  await page.getByRole('button', { name: 'Return to current profile' }).click();
  await expect(settings(page)).toBeVisible();
});

test('account profiles hydrate on another browser and offline edits survive reload and retry', async ({ page, browser }) => {
  test.skip(!process.env.COMPASS_TEST_CLOUD, 'Requires a cloud-configured test build');
  const today = todayISO();
  const record = freshState({ medication: 'Clonazepam', dose: 1, startDate: addDays(today, -20) });
  const state = commitStrategy(record, { shape: 'percent', percent: 10, intervalDays: 14, distribution: 'step', targetDose: 0.5,
    anchor: { date: today, dose: 1 } }, today);
  const profile = 'eaac7461-37ef-45c5-aec9-1aca2beb411f';
  const remote = new Map([[profile, { profile_id: profile, revision: '89c99f77-01d0-46a6-8510-f79849e74b1a', state }]]);
  let apiOffline = false;
  let logoutCalls = 0;
  let uploads = 0;

  async function registerApi(tab) {
    await tab.route(/\/auth\/v1\/token\?grant_type=password/, route => route.fulfill({
      json: { access_token: 'test-session', refresh_token: 'test-refresh', expires_in: 3600, user },
    }));
    await tab.route(/\/auth\/v1\/logout\?scope=local/, route => {
      logoutCalls++;
      return route.fulfill({ status: 204 });
    });
    await tab.route(/\/rest\/v1\/share_links(?:\?|$)/, route => route.fulfill({ json: [] }));
    await tab.route(/\/rest\/v1\/compass_profiles(?:\?|$)/, async route => {
      const request = route.request();
      expect(request.headers().authorization).toBe('Bearer test-session');
      if (apiOffline) return route.fulfill({ status: 400, json: { message: 'Cloud unavailable' } });
      if (request.method() === 'GET') {
        expect(new URL(request.url()).searchParams.get('user_id')).toBe(`eq.${user.id}`);
        return route.fulfill({ json: [...remote.values()] });
      }
      const row = request.postDataJSON();
      expect(row.user_id).toBe(user.id);
      remote.set(row.profile_id, row);
      uploads++;
      return route.fulfill({ status: 201 });
    });
  }

  await registerApi(page);
  await signIn(page);
  await caffeine(page).click();
  await page.getByRole('button', { name: 'Path', exact: true }).click();
  const steps = page.getByRole('region', { name: 'Upcoming steps' });
  await steps.getByRole('button', { name: /^Edit step 3 / }).click();
  await steps.getByRole('spinbutton', { name: 'Hold at this dose (days)' }).fill('28');
  await steps.getByRole('button', { name: 'Save step' }).click();
  await settings(page).click();
  await page.getByRole('button', { name: '24-hour (14:30)' }).click();
  await page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Nightstand' }).click();
  await expect.poll(() => remote.get(profile).state.theme).toBe('nightstand');

  apiOffline = true;
  await page.getByLabel('Profile label').fill('Offline rename');
  await page.getByLabel('Profile label').press('Tab');
  await expect(page.getByText(/Cloud sync paused/)).toBeVisible();
  await page.reload();
  await settings(page).click();
  await expect(page.getByLabel('Profile label')).toHaveValue('Offline rename');
  apiOffline = false;
  await page.getByRole('button', { name: 'Sync now' }).click();
  await expect.poll(() => remote.get(profile).state.profileLabel).toBe('Offline rename');
  await page.getByRole('button', { name: 'sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start a taper' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Start a taper' })).toBeVisible();
  expect(logoutCalls).toBe(1);

  const other = await browser.newPage();
  try {
    const writesBeforeRead = uploads;
    await registerApi(other);
    await signIn(other);
    await expect(caffeine(other)).toHaveAttribute('aria-pressed', 'true');
    await expect(other.locator('html')).toHaveAttribute('data-theme', 'nightstand');
    await settings(other).click();
    await expect(other.getByLabel('Profile label')).toHaveValue('Offline rename');
    await expect(other.getByRole('button', { name: '24-hour (14:30)' })).toHaveAttribute('aria-pressed', 'true');
    await other.getByRole('button', { name: 'Sync now' }).click();
    await other.getByRole('button', { name: 'Path', exact: true }).click();
    await expect(other.getByRole('region', { name: 'Upcoming steps' }).locator('.upcoming-step').nth(2)).toContainText('holds 28 days');
    expect(uploads).toBe(writesBeforeRead);

    await settings(other).click();
    await other.getByRole('button', { name: 'Add profile' }).click();
    await other.getByRole('combobox', { name: 'Medication', exact: true }).selectOption('Diazepam');
    await other.getByRole('spinbutton', { name: 'Total daily dose, in mg' }).fill('4');
    await other.getByRole('button', { name: 'Continue to my record' }).click();
    await expect.poll(() => [...remote.values()].map(row => row.state.medication)).toEqual(['Clonazepam', 'Diazepam']);
    await other.reload();
    await settings(other).click();
    await expect(other.getByLabel('Current profile').locator('option')).toHaveCount(2);
  } finally {
    await other.close();
  }
});

test('password recovery changes the password and opens the account workspace', async ({ page }) => {
  test.skip(!process.env.COMPASS_TEST_CLOUD, 'Requires a cloud-configured test build');
  let updatedPassword;
  await page.route(/\/auth\/v1\/user$/, route => {
    if (route.request().method() === 'PUT') updatedPassword = route.request().postDataJSON().password;
    return route.fulfill({ json: user });
  });
  await page.route(/\/rest\/v1\/(routes|compass_profiles)(?:\?|$)/, route => route.fulfill({ json: [] }));
  await page.goto('/#access_token=recovery-access&refresh_token=recovery-refresh&expires_in=3600&token_type=bearer&type=recovery');
  await expect(page.getByRole('heading', { name: 'Choose a new password' })).toBeVisible();
  await page.getByLabel('New password').fill('updated-test-password');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('button', { name: 'Continue to my record' })).toBeVisible();
  expect(updatedPassword).toBe('updated-test-password');
});
