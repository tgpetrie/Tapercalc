export const THEMES = [
  { id: 'dark', title: 'Dark', icon: 'moon' },
  { id: 'light', title: 'Light', icon: 'sun' },
  { id: 'nightstand', title: 'Nightstand', icon: 'nightstand' },
];

export const VARIANTS = [
  { id: 'a', title: 'Nocturnal Brass' },
  { id: 'b', title: 'Swiss Monograph' },
  { id: 'c', title: 'Botanical Night' },
];

const THEME_COLORS = {
  dark: { a: '#111315', b: '#0C0D0E', c: '#0F1512' },
  light: { a: '#F8F7F4', b: '#FAF9F6', c: '#F8F7F4' },
  nightstand: { a: '#080706', b: '#080706', c: '#080706' },
};

export function preferredTheme() {
  return readPreference('theme', 'dark');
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
