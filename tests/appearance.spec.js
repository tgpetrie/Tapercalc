import { expect, test } from '@playwright/test';
import { openLibraryCard } from './library-helpers.js';
import { checkContrast } from './contrast-helper.js';
import { addDays, freshState, todayISO } from '../src/compass/model.js';

const preference = (page, name) => page.getByRole('banner').getByRole('button', { name });
// The A/B/C switcher is a design-review tool, shown only with the review flag.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('compass.designReview.v1', '1'));
});

const nav = (page, name) => page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name, exact: true });

test('the public shell retains appearance across reload, opens sign-in as a modal, and exposes it to guests', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('html');
  const variants = page.getByRole('group', { name: 'Visual variation' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  const homeRail = page.getByRole('region', { name: 'Resources for your taper' }).locator('.editorial-rail');
  const homeSection = page.getByRole('region', { name: 'Resources for your taper' });
  for (const width of [375, 768, 1280, 2560]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(homeRail).toBeVisible();
    const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
    const railBox = await homeRail.boundingBox();
    // Narrow screens let the rail peek to the screen edge; once the page is a
    // centred column the rail stops at the column edge.
    const sectionBox = await homeSection.boundingBox();
    const edge = width < 1200 ? viewportWidth : sectionBox.x + sectionBox.width;
    expect(Math.abs(railBox.x + railBox.width - edge)).toBeLessThan(2);
    expect(await homeRail.evaluate(rail => rail.scrollWidth > rail.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewportWidth);
  }
  await variants.getByRole('button', { name: 'B: Swiss Monograph' }).click();
  await preference(page, 'Switch to nightstand mode').click();
  await preference(page, 'Switch to light mode').click();
  await expect(root).toHaveAttribute('data-variant', 'b');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(variants.getByRole('button', { name: 'B: Swiss Monograph' })).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: /Field Guide & Library/ }).click();
  await nav(page, 'Calculator').click();
  await preference(page, 'Switch to dark mode').click();
  await preference(page, 'Switch to nightstand mode').click();
  await expect(root).toHaveAttribute('data-theme', 'nightstand');
  await preference(page, 'Sign in').click();
  const dialog = page.getByRole('dialog', { name: 'Welcome back' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Taper calculator', includeHidden: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await preference(page, 'Sign in').click();
  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(0);
  await preference(page, 'Sign in').click();
  await dialog.getByRole('button', { name: 'Continue as guest' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(preference(page, 'Switch to light mode')).toBeVisible();
});

test('the signed-in header and Settings share the device theme', async ({ page }) => {
  test.skip(!process.env.COMPASS_TEST_CLOUD, 'Requires a cloud-configured test build');
  const user = { id: 'eb1dc168-9600-4c68-b6fa-9cf3781bfa18', aud: 'authenticated', email: 'test@example.com' };
  const state = freshState({ medication: 'Diazepam', dose: 4 });
  await page.route(/\/auth\/v1\/token\?grant_type=password/, route => route.fulfill({
    json: { access_token: 'test-session', refresh_token: 'test-refresh', expires_in: 3600, user },
  }));
  await page.route(/\/rest\/v1\/routes(?:\?|$)/, route => route.fulfill({ json: [{ state }] }));
  await page.route(/\/rest\/v1\/compass_profiles(?:\?|$)/, route => route.fulfill({
    status: route.request().method() === 'GET' ? 200 : 201,
    json: [],
  }));
  await page.route(/\/rest\/v1\/share_links(?:\?|$)/, route => route.fulfill({ json: [] }));
  await page.goto('/');
  await preference(page, 'Sign in').click();
  const dialog = page.getByRole('dialog', { name: 'Welcome back' });
  await dialog.getByLabel('Email').fill(user.email);
  await dialog.getByLabel('Password', { exact: true }).fill('fixture-password');
  await dialog.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(preference(page, 'Sign in')).toHaveCount(0);
  await nav(page, 'Settings').click();
  await page.getByRole('group', { name: 'Appearance' }).getByRole('button', { name: 'Nightstand' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'nightstand');
  await expect(preference(page, 'Switch to light mode')).toBeVisible();
});

test('archival Light ink, focus and control boundaries contrast across all three surfaces', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await preference(page, 'Switch to nightstand mode').click();
  await preference(page, 'Switch to light mode').click();
  const variants = page.getByRole('group', { name: 'Visual variation' });
  for (const name of ['A: Nocturnal Brass', 'B: Swiss Monograph', 'C: Botanical Night']) {
    await variants.getByRole('button', { name }).click();
    const pairs = await page.evaluate(() => {
      const styles = getComputedStyle(document.documentElement);
      const luminance = name => {
        const hex = styles.getPropertyValue(name).trim().slice(1);
        return hex.match(/../g).map(channel => {
          const value = Number.parseInt(channel, 16) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        }).reduce((sum, channel, i) => sum + [0.2126, 0.7152, 0.0722][i] * channel, 0);
      };
      const ratio = (a, b) => {
        const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05);
      };
      return ['--bg-canvas', '--bg-surface', '--bg-recessed'].map(bg =>
        ['--text-primary', '--text-secondary', '--text-muted', '--accent-brass-ink', '--action-border', '--control-focus']
          .map(fg => ratio(bg, fg)));
    });
    for (const [body, labels, muted, brass, border, focus] of pairs) {
      expect(body).toBeGreaterThanOrEqual(7);
      expect(Math.min(labels, muted, brass)).toBeGreaterThanOrEqual(4.5);
      expect(Math.min(border, focus)).toBeGreaterThanOrEqual(3);
    }
    const primary = page.getByRole('button', { name: 'Start a taper' });
    await expect(primary).toHaveCSS('background-color', 'rgb(20, 33, 43)');
    await expect(primary).toHaveCSS('color', 'rgb(245, 242, 235)');
    await primary.hover();
    await expect(primary).toHaveCSS('background-color', 'rgb(30, 49, 64)');
    await checkContrast(page, name);
  }
});

test('initial mobile setup fits its card, alternate action, backup, and footer in every theme', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?design=0');
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  const setup = page.getByRole('main');
  const card = setup.locator('.setup__card');
  const medication = card.getByRole('combobox', { name: 'Medication', exact: true });
  const advance = card.getByRole('button', { name: 'Continue to my record' });
  const explore = setup.getByRole('button', { name: 'Open Taper Calculator' });
  const backup = setup.getByRole('button', { name: 'Restore Backup' });
  const copyright = page.locator('.compass-footer .copyright-notice');
  await expect(setup.getByRole('heading', { name: 'Set up your taper' })).toBeVisible();
  await expect(setup.locator('.welcome__brand')).toHaveCount(0);
  await expect(card.getByText(/Saved on this device only/)).toBeVisible();
  await expect(card).toHaveCSS('border-radius', '6px');
  await expect(card).toHaveCSS('border-top-width', '2px');
  for (const [theme, next] of [['dark', 'nightstand'], ['nightstand', 'light'], ['light', 'dark']]) {
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.evaluate(() => document.fonts.ready);
    for (const control of [medication, advance, explore, backup, copyright]) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
    const cardBounds = await card.boundingBox();
    expect((await explore.boundingBox()).y).toBeLessThan(cardBounds.y);
    expect((await advance.boundingBox()).width).toBeCloseTo((await medication.boundingBox()).width, 0);
    const contrast = await medication.evaluate(select => {
      const luminance = color => color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
      const context = document.createElement('canvas').getContext('2d');
      const computed = element => getComputedStyle(element);
      const color = value => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = value;
        context.fillRect(0, 0, 1, 1);
        return `rgb(${Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3).join(',')})`;
      };
      const border = luminance(color(computed(select).borderColor));
      const well = color(computed(select).backgroundColor);
      const panel = color(computed(select.closest('form')).backgroundColor);
      const canvas = color(computed(document.body).backgroundColor);
      const boundaries = [well, panel].map(background => {
        const fill = luminance(background);
        return (Math.max(fill, border) + 0.05) / (Math.min(fill, border) + 0.05);
      });
      return { surfaces: new Set([well, panel, canvas]).size, boundary: Math.min(...boundaries) };
    });
    expect(contrast.surfaces).toBe(3);
    expect(contrast.boundary).toBeGreaterThanOrEqual(3);
    await checkContrast(page, `Setup in ${theme}`);
    await page.setViewportSize({ width: 320, height: 568 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.setViewportSize({ width: 393, height: 852 });
    await preference(page, `Switch to ${next} mode`).click();
  }
});

test('page and guide headings share Raleway with lining numerals', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('/');

  async function checkHeading(name) {
    const heading = page.getByRole('heading', { name, exact: true });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveCSS('font-family', /^Raleway,/);
    await expect(heading).toHaveCSS('font-weight', /^(500|600)$/);
    await expect(heading).toHaveCSS('font-kerning', 'normal');
    await expect(heading).toHaveCSS('font-variant-numeric', 'lining-nums');
    await expect(heading).toHaveCSS('font-feature-settings', '"lnum"');
    const { lineHeight, tracking } = await heading.evaluate(element => {
      const styles = getComputedStyle(element);
      const size = parseFloat(styles.fontSize);
      return { lineHeight: parseFloat(styles.lineHeight) / size, tracking: parseFloat(styles.letterSpacing) / size };
    });
    expect(lineHeight).toBeGreaterThanOrEqual(1.15);
    expect(lineHeight).toBeLessThanOrEqual(1.2);
    expect(tracking).toBeCloseTo(-0.01, 3);
  }

  await checkHeading('Plan and track your taper.');
  await expect(page.locator('.landing .welcome__lede')).toHaveCSS('font-family', /^"Red Hat Display"/);
  await page.getByRole('button', { name: 'Start a taper', exact: true }).click();
  await page.getByRole('dialog', { name: 'Start a taper' }).getByRole('button', { name: 'Continue as guest' }).click();
  await checkHeading('Set up your taper');
  await page.getByRole('button', { name: 'Open Taper Calculator' }).click();
  await checkHeading('Taper calculator');
  await nav(page, 'Library').click();
  await checkHeading('Library');
  await checkHeading('Tapering Foundations & Clinical Guidelines');
  await page.getByRole('button', { name: /^NICE NG215/ }).click();
  await checkHeading('What NICE NG215 Actually Says About Safe Tapering');
});

test('home and library distinguish headings, actions, and illustrated video covers at phone and desktop widths', async ({ page }) => {
  await page.goto('/');
  const home = page.getByRole('button', { name: 'Compass home' });
  const heading = page.getByRole('heading', { name: 'Resources for your taper' });
  const hero = page.locator('.landing__hero-art');
  const needle = hero.locator('.landing__dial-needle');
  const sheen = hero.locator('.landing__dial-sheen');
  const primary = page.getByRole('button', { name: 'Start a taper' });
  const secondary = page.getByRole('button', { name: /Field Guide & Library/ });
  const sectionTitles = ['Tapering Foundations & Clinical Guidelines', 'Body, Symptoms & Nervous System', 'Support, Therapies & Prescriber Tools', 'Curated Video Library'];

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(hero).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(hero).toHaveCSS('border-top-width', '0px');
    await expect(needle).toHaveCSS('animation-name', 'compass-needle-drift');
    await expect(needle).toHaveCSS('animation-duration', '14s');
    await expect(sheen).toHaveCSS('animation-name', 'compass-ring-sweep');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(needle).toHaveCSS('animation-name', 'none');
    await expect(sheen).toHaveCSS('animation-name', 'none');
    await expect(heading.locator('..')).toHaveCSS('border-bottom-width', '1px');
    await expect(heading).toHaveCSS('border-top-width', '0px');
    await expect(primary).toHaveCSS('border-radius', '4px');
    await expect(primary).toHaveCSS('background-color', 'rgb(201, 162, 91)');
    await expect(secondary).toHaveCSS('border-radius', '4px');
    await expect(secondary).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('main .door--primary')).toHaveCount(1);

    await page.getByRole('button', { name: /Field Guide & Library/ }).click();
    // Measure every section from one settled layout so a late font swap cannot shift one reading against the next.
    await page.evaluate(() => document.fonts.ready);
    const boxes = await page.evaluate(titles => titles.map(title => {
      const region = [...document.querySelectorAll('section[aria-labelledby], section[aria-label]')].find(section =>
        (section.getAttribute('aria-label') || document.getElementById(section.getAttribute('aria-labelledby'))?.textContent.trim() || '').endsWith(title));
      const box = region.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom };
    }), sectionTitles);
    for (const [index, title] of sectionTitles.entries()) {
      const category = page.getByRole('region', { name: title, exact: true });
      const categoryHeading = category.getByRole('heading', { name: title, exact: true });
      await expect(categoryHeading).toHaveCSS('border-bottom-width', '1px');
      if (index > 0) expect(boxes[index].top - boxes[index - 1].bottom, `${title} at ${width}px`).toBeGreaterThanOrEqual(56);
      if (title !== sectionTitles.at(-1)) {
        await expect(category.locator('.library-entry').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(category.locator('.library-section__rows > article').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      }
    }
    const videos = page.getByRole('region', { name: 'Curated Video Library', exact: true });
    const covers = videos.locator('.video-cover');
    await expect(covers).toHaveCount(19);
    await expect(covers.first()).toHaveCSS('aspect-ratio', '16 / 10');
    await expect(videos.locator('img')).toHaveCount(0);
    const motifs = await videos.locator('.video-cover__art path').evaluateAll(paths => paths.map(path => path.getAttribute('d')));
    expect(motifs.every(Boolean)).toBe(true);
    expect(new Set(motifs).size).toBe(await covers.count());
    await expect(videos.getByRole('button', { name: /Play Common Patient Questions/ })).toBeVisible();
    const discovery = page.getByRole('group', { name: 'Filter Library by topic' }).getByRole('button', { name: 'All', exact: true });
    await expect(discovery).toHaveCSS('font-size', '14px');
    await expect(discovery).toHaveCSS('border-radius', '0px');
    const viewport = await page.evaluate(() => ({ visible: document.documentElement.clientWidth, scrollable: document.documentElement.scrollWidth }));
    expect(viewport.scrollable).toBe(viewport.visible);
    await home.click();
  }
});

test('the home compass lies flat, tips like a tabletop, and the needle only leans a little toward the pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const face = page.locator('.landing__hero-art');
  const dial = face.locator('.landing__dial');
  const needle = face.locator('.landing__dial-bearing');
  await page.evaluate(() => document.fonts.ready);
  const move = async x => {
    const box = await face.boundingBox();
    await page.mouse.move(box.x + box.width * x, box.y + box.height / 2);
  };
  const bearing = () => needle.evaluate(element => Math.round(new DOMMatrix(getComputedStyle(element).transform).b * 100));
  const plane = () => dial.evaluate(element => getComputedStyle(element).transform);
  const rest = await plane();
  // At rest the face lies back like a compass on a table, not upright.
  expect(rest).toMatch(/^matrix3d\(/);

  await move(0.8);
  await expect.poll(plane).not.toBe(rest);
  await expect.poll(bearing).toBeGreaterThan(5);
  await page.waitForTimeout(1500);
  // A lean of about ten degrees at most, never a turn: sin(10°) ≈ 0.17.
  expect(Math.abs(await bearing())).toBeLessThanOrEqual(18);
  await move(0.2);
  await expect.poll(bearing).toBeLessThan(-5);

  await page.mouse.move(0, 0);
  await expect.poll(plane).toBe(rest);
  await expect.poll(async () => Math.abs(await bearing())).toBe(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await move(0.8);
  await expect.poll(plane).toBe(rest);
  await expect(needle).toHaveCSS('transform', 'none');
});

test('contrast and workspace geometry at mobile, tablet, and desktop', async ({ page }) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(8_000);
  const today = todayISO();
  const state = freshState({
    medication: 'Diazepam', dose: 4, startDate: addDays(today, -12), routePlanned: true,
    strategy: { percent: 5, intervalDays: 28, formulation: { type: 'liquid', concentration: 1, syringeSize: 5, graduation: 0.1 } },
  });
  state.events.push({ kind: 'hold', date: today, dose: 4, isOpenEnded: true });
  state.dailyLogs = { [today]: { date: today, symptomIds: ['si', 'sleep', 'panic', 'fog'], window: true,
    prnMedEntries: [], activityIds: [], note: '', intensity: '' } };
  await page.addInitScript(record => {
    localStorage.setItem('compass.mode.v2', 'guest');
    localStorage.setItem('compass.guest.v2', JSON.stringify(record));
  }, state);
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const root = page.locator('html');
  const variations = page.getByRole('group', { name: 'Visual variation' });
  const noOverflow = async width => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `page width ${width}px`).toBe(0);
  };

  for (const [width, variant] of [[375, 'a'], [768, 'b'], [1280, 'c']]) {
    await page.setViewportSize({ width, height: 900 });
    await variations.getByRole('button', { name: new RegExp(`^${variant.toUpperCase()}:`) }).click();
    for (const [theme, next] of [['dark', 'nightstand'], ['nightstand', 'light'], ['light', 'dark']]) {
      await expect(root).toHaveAttribute('data-theme', theme);
      await nav(page, 'Today').click();
      const todayGrid = page.locator('.today-workspace');
      await expect(todayGrid).toBeVisible();
      expect(await todayGrid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(width >= 900 ? 2 : 1);
      await noOverflow(width);
      await page.locator('.daily-check-in > summary').click();
      await checkContrast(page, `Today ${variant}/${theme}`);
      await nav(page, 'Path').click();
      const horizon = page.locator('.path-horizon');
      await expect(horizon).toBeVisible();
      expect(Math.abs((await horizon.boundingBox()).x)).toBeLessThan(2);
      await noOverflow(width);
      await page.getByRole('button', { name: 'Calendar', exact: true }).click();
      await expect(page.locator('.calendar-cell .symptom-dot')).toHaveCount(4);
      await checkContrast(page, `Calendar ${variant}/${theme}`);
      await nav(page, 'Calculator').click();
      const calc = page.locator('.calculator-grid');
      await expect(calc).toBeVisible();
      expect(await calc.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(width >= 768 ? 2 : 1);
      await noOverflow(width);
      await checkContrast(page, `Calculator ${variant}/${theme}`);
      await nav(page, 'Library').click();
      const videos = page.getByRole('region', { name: 'Curated Video Library' }).locator('.editorial-rail');
      await expect(videos).toBeVisible();
      expect(await videos.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
      await noOverflow(width);
      await checkContrast(page, `Library ${variant}/${theme}`);
      await nav(page, 'Settings').click();
      await checkContrast(page, `Settings ${variant}/${theme}`);
      await preference(page, `Switch to ${next} mode`).click();
    }
  }
});

async function openNervousSystem(page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Field Guide & Library/ }).click();
  await openLibraryCard(page, /The Dysregulated Nervous System/);
  await expect(page.getByRole('heading', { name: 'The Dysregulated Nervous System' })).toBeVisible();
}

test('symptom cards open unique exercises and a selected curated chapter', async ({ page }) => {
  await openNervousSystem(page);
  await expect(page.getByRole('button', { name: /try a coping/i })).toHaveCount(0);
  const explanations = new Set();
  async function checkCards(count) {
    const cards = page.locator('.symptom-exercise-card');
    await expect(cards).toHaveCount(count);
    for (const card of await cards.all()) {
      const title = await card.getByRole('heading').textContent();
      const trigger = card.getByRole('button', { name: 'Exercise →', exact: true });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: title, exact: true });
      await expect(dialog.getByRole('heading', { name: 'What’s happening' })).toBeVisible();
      await expect(dialog.locator('ol')).toHaveCount(2);
      await expect(dialog.locator('ol li')).toHaveCount(6);
      await expect(dialog.getByRole('link').first()).toHaveAttribute('href', /^https:\/\//);
      explanations.add(await dialog.locator('p').first().textContent());
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
  }
  await checkCards(9);
  await page.getByRole('button', { name: 'Read about vision and sensory changes' }).click();
  await checkCards(3);
  expect(explanations.size).toBe(12);

  await page.getByRole('region', { name: 'Tingling & pins and needles' }).getByRole('button', { name: 'Exercise →' }).click();
  await page.getByRole('button', { name: 'Windows, Waves & Typical Symptoms', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Windows, Waves & Typical Symptoms' })).toBeVisible();
  await page.getByRole('button', { name: 'Read about vision and sensory changes' }).click();
  await page.getByRole('region', { name: 'Tingling & pins and needles' }).getByRole('button', { name: 'Exercise →' }).click();
  await page.getByRole('button', { name: /Video chapter · Monitoring for withdrawal/ }).click();
  await expect(page.getByText('Selected chapter · Monitoring for withdrawal')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ body: '' }));
  await page.getByRole('button', { name: /^Play Managing Symptoms/ }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /hD8y6QeWDJI.*start=373/);
});

test('symptom cards and dialogs fit phone and desktop in all three themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openNervousSystem(page);
  const panic = page.getByRole('region', { name: 'Panic & air hunger' });
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    for (const [theme, next] of [['dark', 'nightstand'], ['nightstand', 'light'], ['light', 'dark']]) {
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const cards = await page.locator('.symptom-exercise-card').evaluateAll(items => items.map(item => {
        const card = item.getBoundingClientRect();
        const button = item.querySelector('button').getBoundingClientRect();
        return { top: card.top, bottom: card.bottom, buttonTop: button.top, buttonBottom: button.bottom };
      }));
      for (const [index, card] of cards.entries()) {
        expect(card.buttonTop).toBeGreaterThan(card.top);
        expect(card.buttonBottom).toBeLessThan(card.bottom);
        if (index > 0) expect(card.top).toBeGreaterThanOrEqual(cards[index - 1].bottom);
      }
      const trigger = panic.getByRole('button', { name: 'Exercise →' });
      await expect(trigger).toHaveCSS('border-radius', '4px');
      await trigger.click();
      const modal = page.getByRole('dialog', { name: 'Panic & air hunger' });
      const { x, width: dialogWidth } = await modal.boundingBox();
      expect(x).toBeGreaterThan(0);
      expect(x + dialogWidth).toBeLessThan(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await checkContrast(page, `Symptom exercises at ${width}px in ${theme}`);
      await modal.getByRole('heading', { name: 'Other resources' }).scrollIntoViewIfNeeded();
      const close = modal.getByRole('button', { name: 'Close', exact: true });
      const closeBounds = await close.boundingBox();
      const modalBounds = await modal.boundingBox();
      expect(closeBounds.y).toBeGreaterThanOrEqual(modalBounds.y);
      expect(closeBounds.y + closeBounds.height).toBeLessThan(modalBounds.y + 92);
      await close.click();
      await expect(modal).toHaveCount(0);
      await preference(page, `Switch to ${next} mode`).click();
    }
  }
});

const clinicalReferences = [
  [/^NICE NG215/, 'What NICE NG215 Actually Says About Safe Tapering', 2, 'https://www.nice.org.uk/guidance/ng215'],
  [/^ASAM Benzodiazepine Tapering Guideline/, 'A Benzodiazepine Taper That Fits the Person', 1, 'https://www.asam.org/quality-care/clinical-guidelines/benzodiazepine-tapering'],
  [/^The Maudsley Deprescribing Guidelines/, 'Why Smaller Steps Can Matter at Lower Doses', 1, 'https://onlinelibrary.wiley.com/doi/book/10.1002/9781394291052'],
  [/^The Ashton Manual/, 'Gradual Withdrawal and the Shape of Recovery', 1, 'https://www.benzoinfo.com/ashtonmanual/'],
];

for (const width of [375, 1280]) {
  test(`native clinical guides fit ${width}px in all three themes`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 812 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.getByRole('button', { name: /Field Guide & Library/ }).click();
    const process = page.getByRole('region', { name: 'Tapering Foundations & Clinical Guidelines' });
    const article = page.locator('.clinical-guide');
    for (const [theme, next] of [['dark', 'nightstand'], ['nightstand', 'light'], ['light', 'dark']]) {
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      for (const [card, title, figureCount, source] of clinicalReferences) {
        await process.getByRole('button', { name: card }).click();
        const heading = article.getByRole('heading', { name: title });
        await expect(heading).toBeFocused();
        expect(await heading.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThan(30);
        const figures = article.getByRole('img');
        await expect(figures).toHaveCount(figureCount);
        await expect(article).toHaveCSS('animation-name', 'none');
        for (const figure of await figures.all()) {
          await expect(figure).toHaveAttribute('stroke-width', '1.25');
          const bounds = await figure.boundingBox();
          expect(bounds.x).toBeGreaterThanOrEqual(0);
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await checkContrast(page, `${title} at ${width}px in ${theme}`);
        if (figureCount === 2) {
          await expect(article.getByRole('list', { name: 'Scope' }).getByRole('listitem')).toHaveCount(5);
          await expect(article.getByText(/separate fixed-amount guidance for gabapentinoids/)).toBeVisible();
        }
        const official = article.getByRole('link', { name: 'Read official source ↗' });
        await expect(official).toHaveAttribute('href', source);
        await article.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Core principles' }).click();
        await expect(article.getByRole('heading', { name: 'Core principles' })).toBeInViewport();
        await expect(article.locator('.clinical-guide__takeaways > section').first()).toHaveCSS('border-left-width', '0px');
        await official.scrollIntoViewIfNeeded();
        await expect(official).toBeInViewport();
        const back = article.getByRole('button', { name: '← Back to Library' });
        await expect(back).not.toBeInViewport();
        await back.click();
        await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeFocused();
      }
      await preference(page, `Switch to ${next} mode`).click();
    }
  });
}
