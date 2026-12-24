import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** One page of each type. */
const pages = [
  '',
  'en/',
  'en/length/',
  'en/temperature/',
  'en/wind-force/',
  'en/length/km-mi/',
  'en/temperature/c-f/',
  'en/currency/',
  'en/currency/EUR/',
  'en/currency/IDR-SAR/',
  'en/about/',
  'en/legal/',
  'en/privacy/',
  '404.html',
];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });
    for (const path of pages) {
      test(`/${path} is accessible and fits the screen`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(path || './');
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        expect(errors).toEqual([]);
      });
    }
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the result, the formula and the table are there', async ({ page }) => {
    await page.goto('en/length/km-mi/');
    await expect(page.locator('output')).toContainText('0.6213712 mi');
    await expect(page.locator('.formula').first()).toHaveText('mi = km ÷ 1.609344');
    await expect(page.locator('tbody tr')).toHaveCount(10);
    await expect(page.getByRole('button')).toHaveCount(0);
    await page.goto('en/length/');
    await expect(page.locator('[data-u="mi"]')).toHaveText('0.6213712');
  });

  test('every language can be reached', async ({ page }) => {
    await page.goto('en/length/km-mi/');
    await page.getByRole('link', { name: 'Change language' }).click();
    await page.getByRole('link', { name: 'Français' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  });
});

test('changing the language keeps the page', async ({ page }) => {
  await page.goto('en/length/km-mi/');
  await page.getByRole('link', { name: 'Change language' }).click();
  await page.getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(/\/fr\/length\/km-mi\/$/);
});

test.describe('language of the browser', () => {
  test.use({ locale: 'fr-CA' });

  test('is suggested first, without any redirection', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#languages a').first()).toHaveText('Français');
    await expect(page.locator('#languages a').first()).toHaveClass('suggested');
  });
});

test('goes from a category to a pair, then to the reverse pair', async ({ page }) => {
  await page.goto('en/');
  await page
    .getByRole('navigation', { name: 'All conversions' })
    .getByRole('link', { name: 'Length' })
    .click();
  await page.getByRole('link', { name: 'Kilometers → miles', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Kilometers → miles');
  await page.getByRole('link', { name: 'Miles → kilometers', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/length\/mi-km\/$/);
});

test('an unknown page answers 404 with a way out', async ({ page }) => {
  const response = await page.goto('en/length/nothing/');
  expect(response?.status()).toBe(404);
  await page.getByRole('link', { name: 'Choose your language' }).click();
  await expect(page.locator('#languages')).toBeVisible();
});

test.describe('light and dark mode', () => {
  test.use({ colorScheme: 'light' });
  const background = 'getComputedStyle(document.documentElement).backgroundColor';

  test('the choice is kept on the other pages, and in both directions', async ({ page }) => {
    await page.goto('en/length/');
    const light = await page.evaluate(background);
    const button = page.getByRole('button', { name: 'Light / dark mode' });
    await button.click();
    const dark = await page.evaluate(background);
    expect(dark).not.toBe(light);

    await page.getByRole('link', { name: 'Privacy' }).click();
    await expect(page).toHaveURL(/privacy/);
    expect(await page.evaluate(background)).toBe(dark);
    await button.click();
    expect(await page.evaluate(background)).toBe(light);

    await page.goBack();
    await expect(page).toHaveURL(/length/);
    await expect.poll(() => page.evaluate(background)).toBe(light);
  });

  test('starts from the mode of the system', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('en/');
    const dark = await page.evaluate(background);
    await page.getByRole('button', { name: 'Light / dark mode' }).click();
    expect(await page.evaluate(background)).not.toBe(dark);
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await page.evaluate(background)).not.toBe(dark);
  });
});

test('the crown never flies away in Thai', async ({ page }) => {
  const drawing = () =>
    page.locator('.king').evaluate((king) => getComputedStyle(king).getPropertyValue('--k').trim());
  await page.goto('en/wind-force/');
  expect(await drawing()).toBe('9');
  await page.goto('th/wind-force/');
  expect(await drawing()).toBe('0');
  await page.goto('th/');
  await page.locator('[name="category"]').selectOption('wind-force');
  await expect(page.locator('.king')).toHaveClass(/k-wind-force/);
  expect(await drawing()).toBe('0');
});
