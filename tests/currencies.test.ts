import { describe, expect, test } from 'bun:test';
import currencyData from 'cldr-core/supplemental/currencyData.json';
import {
  currencies,
  currencyPairs,
  directedCurrencyPairs,
  majorCurrencies,
  officialRateOnly,
} from '../src/data/currencies';
import { zeroDecimals } from '../src/data/zero-decimals';

type Tender = { _to?: string; _tender?: string };
const { fractions, region } = currencyData.supplemental.currencyData as unknown as {
  fractions: Record<string, { _digits: string }>;
  region: Record<string, Record<string, Tender>[]>;
};

describe('published currencies', () => {
  test('66 distinct ISO codes', () => {
    expect(currencies).toHaveLength(66);
    expect(new Set(currencies).size).toBe(66);
    for (const code of currencies) expect(code).toMatch(/^[A-Z]{3}$/);
  });

  test('all in circulation today according to CLDR', () => {
    const current = new Set(
      Object.values(region)
        .flat()
        .flatMap((entry) => Object.entries(entry))
        .filter(([, { _to, _tender }]) => !_to && _tender !== 'false')
        .map(([code]) => code),
    );
    expect(currencies.filter((code) => !current.has(code))).toEqual([]);
  });

  test('decimals follow CLDR', () => {
    const expected = currencies.filter((code) => fractions[code]?._digits === '0');
    expect([...zeroDecimals].sort()).toEqual([...expected].sort());
  });
});

describe('currency pairs', () => {
  test('191 distinct pairs, 382 pages', () => {
    expect(currencyPairs).toHaveLength(191);
    expect(new Set(directedCurrencyPairs.map((pair) => pair.join('-'))).size).toBe(382);
  });

  test('only use published currencies', () => {
    const used = [...currencyPairs.flat(), ...majorCurrencies, ...officialRateOnly];
    expect(used.filter((code) => !currencies.includes(code))).toEqual([]);
    for (const [from, to] of currencyPairs) expect(from).not.toBe(to);
  });
});
