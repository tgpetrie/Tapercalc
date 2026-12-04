import { expect, test } from '@playwright/test';
import { addDays, freshState, todayISO } from '../src/compass/model.js';

const preference = (page, name) => page.getByRole('banner').getByRole('button', { name });
const nav = (page, name) => page.getByRole('navigation', { name: 'Compass' }).getByRole('button', { name, exact: true });

async function checkContrast(page, context) {
  const failures = await page.evaluate(() => {
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const colors = new Map();
    const styles = new Map();
    function color(css) {
      if (!colors.has(css)) {
        pen.clearRect(0, 0, 1, 1);
        pen.fillStyle = 'transparent';
        pen.fillStyle = css;
        pen.fillRect(0, 0, 1, 1);
        colors.set(css, Array.from(pen.getImageData(0, 0, 1, 1).data));
      }
      return colors.get(css);
    }
    function style(element) {
      if (!styles.has(element)) styles.set(element, getComputedStyle(element));
      return styles.get(element);
    }
    function over(front, back, opacity = 1) {
      const alpha = front[3] / 255 * opacity;
      return [...back.slice(0, 3).map((channel, i) => front[i] * alpha + channel * (1 - alpha)), 255];
    }
    function luminance(rgb) {
      return rgb.slice(0, 3).map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0);
    }
    const problems = new Set();
    for (const element of document.querySelectorAll('.compass *, .variant-switcher *')) {
      const dot = element.matches('.symptom-dot');
      const text = Array.from(element.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      const control = element.matches('select, textarea, input:not([type=checkbox], [type=range], [type=radio], [type=file])');
      if ((!dot && !text && !control) || !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) ||
          element.closest(':disabled, [aria-disabled=true], [aria-hidden=true]:not(.symptom-dot)')) continue;
      const own = style(element);
      const foreground = color(dot ? own.borderTopColor : element.matches('svg text') ? own.fill : own.color);
      const parents = [];
      for (let node = dot ? element.parentElement : element; node; node = node.parentElement) parents.unshift(node);
      let background = [255, 255, 255, 255];
      let opacity = 1;
      for (const node of parents) {
        background = over(color(style(node).backgroundColor), background);
        opacity *= Number(style(node).opacity);
      }
      const [dark, light] = [luminance(background), luminance(over(foreground, background, opacity))].sort((a, b) => a - b);
      const ratio = (light + 0.05) / (dark + 0.05);
      const size = parseFloat(own.fontSize);
      const minimum = dot || size >= 24 || size >= 18.666 && Number(own.fontWeight) >= 700 ? 3 : 4.5;
      if (ratio < minimum) {
        const label = text?.textContent.trim().slice(0, 44) || element.getAttribute('aria-label') || element.className;
        problems.add(`${label}: ${ratio.toFixed(2)} (needs ${minimum})`);
      }
    }
    return Array.from(problems).sort();
  });
  expect(failures, context).toEqual([]);
}

test('the public shell retains appearance across reload, opens sign-in as a modal, and exposes it to guests', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('html');
  const variants = page.getByRole('group', { name: 'Visual variation' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  const homeRail = page.getByRole('region', { name: 'Explore Resources to Help Along the Way' }).locator('.editorial-rail');
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(homeRail).toBeVisible();
    const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
    const railBox = await homeRail.boundingBox();
    expect(Math.abs(railBox.x + railBox.width - viewportWidth)).toBeLessThan(2);
    expect(await homeRail.evaluate(rail => rail.scrollWidth > rail.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewportWidth);
  }
  await variants.getByRole('button', { name: 'B: Swiss Monograph' }).click();
  await preference(page, 'Switch to light mode').click();
  await expect(root).toHaveAttribute('data-variant', 'b');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(variants.getByRole('button', { name: 'B: Swiss Monograph' })).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Open taper calculator' }).click();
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
  await expect(preference(page, 'Switch to dark mode')).toBeVisible();
});

test('the signed-in header and Settings share the device theme', async ({ page }) => {
  const user = { id: 'eb1dc168-9600-4c68-b6fa-9cf3781bfa18', aud: 'authenticated', email: 'test@example.com' };
  const state = freshState({ medication: 'Diazepam', dose: 4 });
  await page.route(/\/auth\/v1\/token\?grant_type=password/, route => route.fulfill({
    json: { access_token: 'test-session', refresh_token: 'test-refresh', expires_in: 3600, user },
  }));
  await page.route(/\/rest\/v1\/routes(?:\?|$)/, route => route.fulfill({ json: [{ state }] }));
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
  await expect(preference(page, 'Switch to dark mode')).toBeVisible();
});

test('light body ink and structural borders reach the requested contrast in every variation', async ({ page }) => {
  await page.goto('/');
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
      return ['--bg-canvas', '--bg-surface'].map(bg =>
        ['--text-primary', '--text-secondary', '--border-hairline'].map(fg => (luminance(bg) + 0.05) / (luminance(fg) + 0.05)));
    });
    for (const [body, labels, border] of pairs) {
      expect(body).toBeGreaterThanOrEqual(7);
      expect(labels).toBeGreaterThanOrEqual(4.5);
      expect(border).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('home and library distinguish headings, actions, and illustrated video covers at phone and desktop widths', async ({ page }) => {
  await page.goto('/');
  const home = page.getByRole('button', { name: 'Compass home' });
  const heading = page.getByRole('heading', { name: 'Explore Resources to Help Along the Way' });
  const hero = page.locator('.landing__hero-art');
  const needle = hero.locator('.landing__dial-needle');
  const sheen = hero.locator('.landing__dial-sheen');
  const primary = page.getByRole('button', { name: 'Start a taper record' });
  const secondary = page.getByRole('button', { name: 'Open taper calculator' });
  const sectionTitles = ['Understanding the Process', 'Body & Nervous System', 'Support, Tools & Printables', 'Curated Video Library'];

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(hero).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(hero).toHaveCSS('border-top-width', '0px');
    await expect(needle).toHaveCSS('animation-name', 'compass-needle-drift');
    await expect(needle).toHaveCSS('animation-duration', '7.5s');
    await expect(sheen).toHaveCSS('animation-name', 'compass-ring-sweep');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(needle).toHaveCSS('animation-name', 'none');
    await expect(sheen).toHaveCSS('animation-name', 'none');
    await expect(heading).toHaveCSS('border-bottom-width', '1px');
    await expect(heading).toHaveCSS('border-top-width', '0px');
    await expect(primary).toHaveCSS('border-radius', '3px');
    await expect(primary).toHaveCSS('background-color', 'rgb(201, 162, 91)');
    await expect(secondary).toHaveCSS('border-radius', '3px');
    await expect(secondary).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('main .door--primary')).toHaveCount(1);

    await page.getByRole('button', { name: /Field Guide & Library/ }).click();
    let previousBottom = null;
    for (const title of sectionTitles) {
      const category = page.getByRole('region', { name: title, exact: true });
      const categoryHeading = category.getByRole('heading', { name: title, exact: true });
      await expect(categoryHeading).toHaveCSS('border-bottom-width', '1px');
      const { y, height } = await category.boundingBox();
      if (previousBottom !== null) expect(y - previousBottom).toBeGreaterThanOrEqual(48);
      previousBottom = y + height;
      if (title !== sectionTitles.at(-1)) {
        await expect(category.locator('.library-entry--featured')).toHaveCount(1);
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
    await expect(discovery).toHaveCSS('font-size', '11px');
    await expect(discovery).toHaveCSS('border-radius', '3px');
    const viewport = await page.evaluate(() => ({ visible: document.documentElement.clientWidth, scrollable: document.documentElement.scrollWidth }));
    expect(viewport.scrollable).toBe(viewport.visible);
    await home.click();
  }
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
    for (const [theme, next] of [['dark', 'light'], ['light', 'nightstand'], ['nightstand', 'dark']]) {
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
      const rail = page.getByRole('region', { name: 'Quick Doors' }).locator('.editorial-rail');
      await expect(rail).toBeVisible();
      expect(await rail.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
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
  await page.getByRole('button', { name: 'Dysregulation & Waves' }).click();
  await expect(page.getByRole('heading', { name: 'When Your Nervous System Feels Dysregulated' })).toBeVisible();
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
  await page.getByRole('button', { name: 'What to Expect Along the Way', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What to Expect Along the Way' })).toBeVisible();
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
    for (const [theme, next] of [['dark', 'light'], ['light', 'nightstand'], ['nightstand', 'dark']]) {
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const cards = await page.locator('.symptom-exercise-card').evaluateAll(items => items.map(item => {
        const card = item.getBoundingClientRect();
        const button = item.querySelector('button').getBoundingClientRect();
        return { top: card.top, bottom: button.bottom, inset: card.bottom - button.bottom };
      }));
      expect(Math.max(...cards.map(card => card.inset)) - Math.min(...cards.map(card => card.inset))).toBeLessThan(1);
      for (const row of new Set(cards.map(card => card.top))) {
        const bottoms = cards.filter(card => card.top === row).map(card => card.bottom);
        expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThan(1);
      }
      const trigger = panic.getByRole('button', { name: 'Exercise →' });
      await expect(trigger).toHaveCSS('border-radius', '3px');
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
