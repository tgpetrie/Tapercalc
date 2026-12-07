// The header toggle cycles in this order. Nightstand follows Dark so a
// dark-adapted reader at night never passes through Light to reach it.
export const THEMES = [
  { id: 'dark', title: 'Dark', icon: 'moon' },
  { id: 'nightstand', title: 'Nightstand', icon: 'nightstand' },
  { id: 'light', title: 'Light', icon: 'contrast' },
];

export const VARIANTS = [
  { id: 'a', title: 'Nocturnal Brass' },
  { id: 'b', title: 'Swiss Monograph' },
  { id: 'c', title: 'Botanical Night' },
];

const THEME_COLORS = {
  dark: { a: '#24272A', b: '#0C0D0E', c: '#0F1512' },
  light: { a: '#E6E0D4', b: '#E6E0D4', c: '#E6E0D4' },
  nightstand: { a: '#0C121D', b: '#0C121D', c: '#0C121D' },
};

export function preferredTheme() {
  return readPreference('theme', 'light');
}

export function preferredVariant() {
  return readPreference('variant', 'a');
}

function readPreference(name, fallback) {
  try {
    const value = localStorage.getItem(`compass.${name}.v1`);
    const choices = name === 'theme' ? THEMES : VARIANTS;
    return choices.some(choice => choice.id === value) ? value : fallback;
  } catch { return fallback; }
}

export function applyAppearance(theme, variant) {
  const { dataset } = document.documentElement;
  dataset.theme = theme;
  dataset.variant = variant;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme][variant]);
}

export function savePreference(name, value) {
  try { localStorage.setItem(`compass.${name}.v1`, value); } catch { /* keep the in-session choice */ }
}

/**
 * The A/B/C visual-variation switcher is a design-review tool. It shows only
 * after visiting with ?design (or ?design=1), and ?design=0 hides it again.
 */
export function designReviewEnabled() {
  try {
    const flag = new URLSearchParams(window.location.search).get('design');
    if (flag !== null) {
      if (flag === '0') localStorage.removeItem('compass.designReview.v1');
      else localStorage.setItem('compass.designReview.v1', '1');
    }
    return localStorage.getItem('compass.designReview.v1') === '1';
  } catch { return false; }
}
