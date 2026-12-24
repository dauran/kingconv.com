import { expect, test } from '@playwright/test';
import { locales } from '../src/data/locales';

/** Long words and long names break small screens first. */
const pages = [
  '',
  'volume/',
  'wind-force/',
  'volume/usgal-l/',
  'mass/kg-lb/',
  'currency/BAM/',
  'legal/',
];

test.use({ viewport: { width: 320, height: 640 } });

for (const { code, tag, dir } of locales.filter(({ published }) => published)) {
  test(`${code} fits a small screen`, async ({ page }) => {
    for (const path of pages) {
      await page.goto(`${code}/${path}`);
      await expect(page.locator('html')).toHaveAttribute('lang', tag);
      // As wide as system fonts get, and the same on every machine.
      await page.addStyleTag({ content: ':root { font-family: Verdana, "DejaVu Sans" }' });
      const { direction, overflow, cut } = await page.evaluate(() => ({
        direction: getComputedStyle(document.body).direction,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        // Scrollable tables are fine, like the tip of the bubble and the labels of the ruler:
        // nothing else may be wider than its box.
        cut: [
          ...document.querySelectorAll(
            'h1, h2, p:not(.king p, .ruler p), a, label, output, button',
          ),
        ]
          .filter((element) => element.scrollWidth > element.clientWidth + 1 && element.clientWidth)
          .map((element) => element.textContent?.trim()),
      }));
      expect(direction, path).toBe(dir ?? 'ltr');
      expect(overflow, path).toBeLessThanOrEqual(0);
      expect(cut, path).toEqual([]);
    }
  });
}

test('from right to left, equations and minus signs keep their order', async ({ page }) => {
  /** Position of each part on the screen, from left to right. */
  const order = (selector: string, parts: string[]) =>
    page.evaluate(
      ([target = '', ...words]) => {
        const box = document.querySelector(target) as Element;
        const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        const found: [string, number][] = [];
        while (texts.nextNode()) {
          const node = texts.currentNode as Text;
          for (const word of words) {
            const start = node.data.indexOf(word);
            if (start < 0) continue;
            const range = document.createRange();
            range.setStart(node, start);
            range.setEnd(node, start + word.length);
            found.push([word, range.getBoundingClientRect().left]);
          }
        }
        return found.sort((a, b) => a[1] - b[1]).map(([word]) => word);
      },
      [selector, ...parts],
    );

  await page.goto('ar/currency/EUR-USD/');
  expect(await order('.formula', ['1 ', 'EUR', '=', 'USD'])).toEqual(['1 ', 'EUR', '=', 'USD']);
  await page.goto('ar/length/km-mi/');
  expect(await order('output span', ['1', 'كم', '='])).toEqual(['=', 'كم', '1']);
  await page.goto('ar/temperature/');
  await page.locator('input').fill('-40');
  await expect(page.locator('[data-u="f"]')).toContainText('40');
  expect(await order('li:nth-child(2) span', ['-', '40', 'ف'])).toEqual(['ف', '-', '40']);
});
