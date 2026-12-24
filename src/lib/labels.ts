import type { PageContext } from './page';

/** Text of a unit in a drop-down list: "Kilometers (km)". */
export function unitLabel(page: PageContext, id: string): string {
  const name = page.Unit(id);
  const symbol = page.symbol(id);
  return name.toLowerCase().includes(symbol.toLowerCase()) && symbol.length > 2
    ? name
    : `${name} (${symbol})`;
}

/** Text of a currency in a drop-down list: "EUR – Euro". The code comes first, to type it. */
export const currencyLabel = (page: PageContext, code: string): string =>
  `${code} – ${page.currency(code)}`;
