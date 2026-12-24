import { expect, type Page, test } from '@playwright/test';

const result = (page: Page) => page.locator('output b');
const from = (page: Page) => page.getByRole('combobox', { name: 'From' });
const to = (page: Page) => page.getByRole('combobox', { name: 'To' });
const value = (page: Page) => page.getByRole('textbox');

test.describe('units', () => {
  test.beforeEach(({ page }) => page.goto('en/length/km-mi/'));

  test('converts while typing', async ({ page }) => {
    await expect(result(page)).toHaveText('0.6213712 mi');
    await value(page).fill('42.195');
    await expect(result(page)).toHaveText('26.21876 mi');
    await value(page).fill('1,000');
    await expect(result(page)).toHaveText('621.3712 mi');
    await value(page).fill('٤٢');
    await expect(result(page)).toHaveText('26.09759 mi');
  });

  test('asks for a number', async ({ page }) => {
    await value(page).fill('abc');
    await expect(page.locator('output')).toHaveText('Enter a number');
  });

  test('swaps the units', async ({ page }) => {
    await page.getByRole('button', { name: 'Swap' }).click();
    await expect(result(page)).toHaveText('1.609344 km');
    await expect(from(page)).toHaveValue('mi');
    await expect(to(page)).toHaveValue('km');
  });

  test('loads the full list only when it is needed', async ({ page }) => {
    await expect(from(page).locator('option')).toHaveCount(1);
    await from(page).focus();
    await expect(from(page).locator('option')).toHaveCount(9);
    await expect(from(page)).toHaveValue('km');
    await from(page).selectOption('m');
    await to(page).selectOption('ft');
    await expect(result(page)).toHaveText('3.28084 ft');
  });

  test('works after a swap followed by the full list', async ({ page }) => {
    await page.getByRole('button', { name: 'Swap' }).click();
    await from(page).focus();
    await expect(from(page).locator('option')).toHaveCount(9);
    await expect(from(page)).toHaveValue('mi');
    await expect(to(page)).toHaveValue('km');
  });
});

test('says so when the list cannot be loaded, then tries again', async ({ page }) => {
  await page.goto('en/length/km-mi/');
  await page.route('**/units.json', (route) => route.abort());
  await from(page).dispatchEvent('mousedown');
  await expect(page.locator('output')).toContainText('could not be loaded');
  await page.unroute('**/units.json');
  await from(page).dispatchEvent('mousedown');
  await expect(from(page).locator('option')).toHaveCount(9);
});

test('temperature accepts negative values', async ({ page }) => {
  await page.goto('en/temperature/c-f/');
  await value(page).fill('-40');
  await expect(result(page)).toHaveText('-40 °F');
});

test('wind converts to the Beaufort scale and back', async ({ page }) => {
  await page.goto('en/wind-force/');
  await expect(result(page)).toHaveText('5 Bft');
  await value(page).fill('8');
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(result(page)).toHaveText('62–74 km/h');
});

test('home page: choosing a category changes the units', async ({ page }) => {
  await page.goto('en/');
  await expect(result(page)).toContainText('EUR');
  await page.getByRole('combobox', { name: 'Category' }).selectOption('mass');
  await expect(result(page)).toHaveText('2.204623 lb');
  await expect(from(page).locator('option')).toHaveCount(9);
  await page.getByRole('combobox', { name: 'Category' }).selectOption('currency');
  await expect(from(page).locator('option')).toHaveCount(66);
  await expect(result(page)).toContainText('EUR');
});

test.describe('currencies', () => {
  const rates = (usd: number, updatedAt: string) => ({
    base: 'EUR',
    updatedAt,
    rates: { EUR: { rate: 1, updatedAt }, USD: { rate: usd, updatedAt } },
  });
  const day = (offset: number): string =>
    `${new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10)}T00:00:00Z`;

  test('converts any combination', async ({ page }) => {
    await page.goto('en/currency/EUR-USD/');
    await from(page).focus();
    await expect(from(page).locator('option')).toHaveCount(66);
    await from(page).selectOption('BRL');
    await to(page).selectOption('NZD');
    await expect(result(page)).toHaveText(/^0\.\d+ NZD$/);
  });

  test('uses fresher rates than the page', async ({ page }) => {
    await page.route('**/data/rates.json', (route) => route.fulfill({ json: rates(2, day(1)) }));
    await page.goto('en/currency/EUR-USD/');
    await expect(result(page)).toHaveText('2.00 USD');
    await expect(page.locator('.formula').first()).toHaveText('1 EUR = 2 USD');
    await expect(page.locator('tbody tr').nth(3)).toHaveText('10 20.00');
    await expect(page.locator('time')).toHaveAttribute('datetime', day(1));
  });

  test('shows no figure when the rate is too old', async ({ page }) => {
    await page.route('**/data/rates.json', (route) => route.fulfill({ json: rates(2, day(16)) }));
    await page.goto('en/currency/EUR-USD/');
    await expect(page.locator('output')).toHaveText('Rate unavailable');
    await expect(page.locator('.formula').first()).toContainText('Rate unavailable');
  });

  test('keeps the figures of the page when the rates cannot be loaded', async ({ page }) => {
    await page.route('**/data/rates.json', (route) => route.abort());
    await page.goto('en/currency/EUR-USD/');
    await expect(result(page)).toHaveText(/^\s*1\.\d+ USD\s*$/);
  });
});
