import { expect, type Page, test } from '@playwright/test';

const result = (page: Page) => page.locator('output b');
const from = (page: Page) => page.getByRole('combobox', { name: 'From' });
const to = (page: Page) => page.getByRole('combobox', { name: 'To', exact: true });
const value = (page: Page) => page.getByRole('textbox', { name: /^From/ });
const quick = (page: Page) => page.locator('.quick button:not([name])');
const other = (page: Page) => page.getByRole('textbox', { name: /^To/ });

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

  test('converts back when the second field is typed', async ({ page }) => {
    await other(page).fill('26.2');
    await expect(value(page)).toHaveValue('42.16481');
    await expect(result(page)).toHaveText('42.16481 km');
    await expect(page.locator('output')).toContainText('26.2 mi =');
    // Changing a unit keeps the value that was typed, not the one that was computed.
    await to(page).selectOption('m');
    await expect(other(page)).toHaveValue('26.2');
    await expect(value(page)).toHaveValue('0.0262');
    await value(page).fill('2');
    await expect(other(page)).toHaveValue('2,000');
  });

  test('offers usual values', async ({ page }) => {
    await other(page).fill('3');
    await page.getByRole('button', { name: '50', exact: true }).click();
    await expect(value(page)).toHaveValue('50');
    await expect(result(page)).toHaveText('31.06856 mi');
  });

  test('counts in bananas', async ({ page }) => {
    await expect(page.locator('[data-ban]')).toHaveText('5,260');
    await value(page).fill('2');
    await expect(page.locator('[data-ban]')).toHaveText('10,500');
    await value(page).fill('');
    await expect(page.locator('[data-ban]')).toHaveText('–');
  });

  test('asks for a number', async ({ page }) => {
    await value(page).fill('abc');
    await expect(page.locator('output')).toHaveText('Enter a number');
    await expect(other(page)).toHaveValue('');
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

test('copies the result', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('en/length/km-mi/');
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('0.6213712');
  await expect(page.getByRole('button', { name: 'Copy', exact: true })).toBeVisible();
});

test('a category shows every unit at once', async ({ page }) => {
  await page.goto('en/length/');
  await expect(page.locator('[data-u]')).toHaveCount(9);
  await value(page).fill('2');
  await expect(page.locator('[data-u="mi"]')).toHaveText('1.242742');
  await from(page).focus();
  await expect(from(page).locator('option')).toHaveCount(9);
  await from(page).selectOption('ft');
  await expect(page.locator('[data-u="in"]')).toHaveText('24');
  await value(page).fill('two');
  await expect(page.locator('[data-u="in"]')).toHaveText('–');
  await expect(page.locator('output')).toHaveText('Enter a number');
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

test('a pace is shown and typed in minutes and seconds', async ({ page }) => {
  await page.goto('en/speed/kmh-minkm/');
  await expect(result(page)).toHaveText('7:30 min/km');
  await page.getByRole('button', { name: '5', exact: true }).click();
  await expect(result(page)).toHaveText('12:00 min/km');
  await other(page).fill('5:00');
  await expect(value(page)).toHaveValue('12');
  // Phones show a keyboard with a colon for the pace only.
  await expect(value(page)).toHaveAttribute('inputmode', 'decimal');
  await expect(other(page)).toHaveAttribute('inputmode', 'text');
  await value(page).fill('0');
  await expect(result(page)).toHaveText('∞ min/km');

  await page.goto('en/speed/minkm-kmh/');
  await page.getByRole('button', { name: '5:30', exact: true }).click();
  await expect(result(page)).toHaveText('10.90909 km/h');
  await expect(page.locator('output')).toContainText('5:30 min/km =');
  // The value stays when the units are swapped, written the way of its new unit.
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(value(page)).toHaveValue('5.5');
  await expect(page.locator('output')).toContainText('5.5 km/h = 10:55 min/km');
  await expect(value(page)).toHaveAttribute('inputmode', 'decimal');
  await expect(quick(page)).toHaveText(['5', '6', '8', '9', '10', '11', '12']);
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(value(page)).toHaveValue('5:30');
  await expect(quick(page).first()).toHaveText('3:00');

  // Same thing at the end of the typing, or when the unit is picked in the list.
  await value(page).fill('5');
  await value(page).blur();
  await expect(value(page)).toHaveValue('5:00');
  await from(page).focus();
  await from(page).selectOption('mph');
  await expect(value(page)).toHaveValue('5');
  await other(page).fill('12');
  await to(page).selectOption('minkm');
  await expect(other(page)).toHaveValue('12:00');
  await expect(value(page)).toHaveValue('3.106856');
});

test('the buttons follow the unit', async ({ page }) => {
  await page.goto('en/temperature/c-k/');
  await expect(quick(page).first()).toHaveText('-40');
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(quick(page).first()).toHaveText('0');

  await page.goto('en/speed/');
  await expect(quick(page)).toHaveCount(8);
  await from(page).focus();
  await expect(from(page).locator('option')).toHaveCount(6);
  await from(page).selectOption('minkm');
  await expect(value(page)).toHaveValue('1:00');
  await expect(quick(page).first()).toHaveText('3:00');
  // This list is shorter: no empty button is left.
  await expect(quick(page).last()).toBeHidden();
  await from(page).selectOption('kmh');
  await expect(value(page)).toHaveValue('1');
  await expect(quick(page).last()).toHaveText('100');
});

test('speed offers 5 and shows the pace', async ({ page }) => {
  await page.goto('en/speed/');
  await page.getByRole('button', { name: '5', exact: true }).click();
  await expect(page.locator('[data-u="minkm"]')).toHaveText('12:00');
  await expect(page.locator('[data-u="ms"]')).toHaveText('1.388889');
});

test('temperature accepts negative values', async ({ page }) => {
  await page.goto('en/temperature/c-f/');
  await value(page).fill('-40');
  await expect(result(page)).toHaveText('-40 °F');
  // The point of the scale where a computer finds 0.00000000000006.
  await other(page).fill('32');
  await expect(value(page)).toHaveValue('0');
});

test('refuses a temperature below absolute zero', async ({ page }) => {
  const output = page.locator('output');
  await page.goto('en/temperature/c-f/');
  await value(page).fill('-300');
  await expect(output).toHaveText('Below absolute zero (-273.15 °C)');
  await expect(other(page)).toHaveValue('');
  await value(page).fill('-273.15');
  await expect(result(page)).toHaveText('-459.67 °F');
  // The limit is given in the unit of the field typed.
  await other(page).fill('-500');
  await expect(output).toHaveText('Below absolute zero (-459.67 °F)');
  await expect(value(page)).toHaveValue('');

  await page.goto('en/temperature/');
  await value(page).fill('-300');
  await expect(output).toHaveText('Below absolute zero (-273.15 °C)');
  await expect(page.locator('[data-u="k"]')).toHaveText('–');

  await page.goto('en/');
  await page.getByRole('combobox', { name: 'Category' }).selectOption('temperature');
  await value(page).fill('-300');
  await expect(output).toHaveText('Below absolute zero (-273.15 °C)');
  await page.getByRole('combobox', { name: 'Category' }).selectOption('length');
  await expect(result(page)).toHaveText(/^-186\.\d+ mi$/);
});

test('wind converts to the Beaufort scale and back', async ({ page }) => {
  await page.goto('en/wind-force/');
  await expect(result(page)).toHaveText('5 Bft');
  // The force takes the place of the speed: 70 km/h is not a force of 70.
  await value(page).fill('70');
  await page.getByRole('button', { name: 'Swap' }).click();
  await expect(value(page)).toHaveValue('8');
  await expect(result(page)).toHaveText('62–74 km/h');
  await expect(quick(page).last()).toHaveText('12');
  await value(page).fill('30');
  await expect(page.locator('output')).toHaveText('12 Bft = ≥ 118 km/h');
  await value(page).blur();
  await expect(value(page)).toHaveValue('12');
});

test('wind: the slider and the table follow the converter', async ({ page }) => {
  await page.goto('en/wind-force/');
  const row = page.locator('.wind .on');
  await expect(row).toContainText('Fresh breeze');
  await page.getByRole('slider').fill('70');
  await expect(value(page)).toHaveValue('70');
  await expect(result(page)).toHaveText('8 Bft');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('62–74');
  await page.getByRole('button', { name: 'Swap' }).click();
  await value(page).fill('12');
  await expect(row).toContainText('118');
  await expect(page.getByRole('slider')).toHaveValue('12');
});

test('wind: the slider moves the force when the force was typed', async ({ page }) => {
  await page.goto('en/wind-force/');
  await other(page).fill('3');
  await expect(page.getByRole('slider')).toHaveAttribute('max', '12');
  await page.getByRole('slider').fill('7');
  await expect(other(page)).toHaveValue('7');
  await expect(result(page)).toHaveText('50–61 km/h');
});

test('home page: choosing a category changes the units', async ({ page }) => {
  await page.goto('en/');
  await expect(result(page)).toContainText('EUR');
  await page.getByRole('combobox', { name: 'Category' }).selectOption('mass');
  await expect(result(page)).toHaveText('2.204623 lb');
  await expect(page.locator('.king')).toHaveClass('king k-mass');
  await expect(page.locator('.king p')).toHaveText('I lift. You count.');
  await expect(from(page).locator('option')).toHaveCount(9);
  await page.getByRole('combobox', { name: 'Category' }).selectOption('temperature');
  await expect(quick(page).first()).toHaveText('-40');
  await page.getByRole('combobox', { name: 'Category' }).selectOption('currency');
  await expect(from(page).locator('option')).toHaveCount(66);
  await expect(quick(page).last()).toHaveText('500');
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
    await expect(page.locator('tbody tr').nth(3)).toHaveText(/^\s*10\s+20\.00\s+10\s+5\.00\s*$/);
    await expect(page.locator('time')).toHaveAttribute('datetime', day(1));
  });

  test('writes amounts with the decimals of the currency', async ({ page }) => {
    await page.route('**/data/rates.json', (route) =>
      route.fulfill({ json: rates(1.06869, day(1)) }),
    );
    await page.goto('en/currency/EUR-USD/');
    await expect(result(page)).toHaveText('1.06869 USD');
    await value(page).fill('100');
    await expect(result(page)).toHaveText('106.87 USD');
    await expect(page.locator('tbody tr').nth(6)).toHaveText(
      /^\s*100\s+106\.87\s+100\s+93\.57\s*$/,
    );
  });

  test('takes the fees off', async ({ page }) => {
    await page.route('**/data/rates.json', (route) => route.fulfill({ json: rates(2, day(1)) }));
    await page.goto('en/currency/EUR-USD/');
    const [net, bank] = [page.locator('[data-net]').first(), page.locator('[data-net]').last()];
    await value(page).fill('100');
    await expect(net).toHaveText('196.00 USD');
    await expect(bank).toHaveText('4.00 USD');
    await page.getByText('5%').click();
    await expect(net).toHaveText('190.00 USD');
    await other(page).fill('1000');
    await expect(value(page)).toHaveValue('500.00');
    await expect(net).toHaveText('950.00 USD');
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
