import { expect, test } from '@playwright/test';
import { locales } from '../src/data/locales';

/** Long words and long names break small screens first. */
const pages = ['', 'volume/', 'wind-force/', 'volume/usgal-l/', 'currency/BAM/', 'legal/'];

test.use({ viewport: { width: 320, height: 640 } });

for (const { code, tag, dir } of locales.filter(({ published }) => published)) {
  test(`${code} fits a small screen`, async ({ page }) => {
    for (const path of pages) {
      await page.goto(`${code}/${path}`);
      await expect(page.locator('html')).toHaveAttribute('lang', tag);
      const { direction, overflow, cut } = await page.evaluate(() => ({
        direction: getComputedStyle(document.body).direction,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        // Scrollable tables are fine: nothing else may be wider than its box.
        cut: [...document.querySelectorAll('h1, h2, p, a, label, output, button')]
          .filter((element) => element.scrollWidth > element.clientWidth + 1 && element.clientWidth)
          .map((element) => element.textContent?.trim()),
      }));
      expect(direction, path).toBe(dir ?? 'ltr');
      expect(overflow, path).toBeLessThanOrEqual(0);
      expect(cut, path).toEqual([]);
    }
  });
}
