import { expect } from '@playwright/test';

export async function checkContrast(page, context) {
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
