import { describe, expect, test } from 'bun:test';
import { currencies } from '../src/data/currencies';
import { crossRate } from '../src/lib/rates/age';
import { parseJson, parseXml } from '../src/lib/rates/parse';
import type { Rates } from '../src/lib/rates/types';
import { validateRates } from '../src/lib/rates/validate';

const fixture = await Bun.file('tests/fixtures/rates.json').text();
const DAY = 86_400_000;
const now = Date.parse('2026-12-24T12:00:00Z');
const daysAgo = (days: number): string => new Date(now - days * DAY).toISOString();

/** A fresh copy of valid rates, changed by the test. */
const rates = (change: (rates: Rates) => void = () => {}): Rates => {
  const copy = parseJson(fixture);
  change(copy);
  return copy;
};
const set = (data: Rates, code: string, rate: number): void => {
  data.rates[code] = { rate, updatedAt: data.updatedAt };
};
const scale = (data: Rates, code: string, factor: number): void =>
  set(data, code, (data.rates[code]?.rate ?? Number.NaN) * factor);

const validate = (candidate: Rates | undefined, previous?: Rates, allowChange: string[] = []) =>
  validateRates(candidate, { currencies, previous, allowChange, now });

describe('valid response', () => {
  test('publishes the 66 currencies', () => {
    const result = validate(rates(), rates());
    expect(result.problems).toEqual([]);
    expect(Object.keys(result.rates?.rates ?? {})).toEqual([...currencies]);
  });

  test('drops codes that are not in the allowlist', () => {
    const result = validate(rates((data) => set(data, 'FRF', 6.55957)));
    expect(result.problems).toEqual([]);
    expect(result.rates?.rates.FRF).toBeUndefined();
  });

  test('works without published rates', () => {
    expect(validate(rates()).problems).toEqual([]);
  });
});

describe('rejected response: keeps every published rate', () => {
  const published = rates((data) => {
    data.updatedAt = daysAgo(1);
    for (const rate of Object.values(data.rates)) rate.updatedAt = daysAgo(1);
  });
  const cases: [string, Rates | undefined][] = [
    ['unreadable response', undefined],
    [
      'base other than EUR',
      rates((data) => {
        data.base = 'USD';
      }),
    ],
    ['EUR not worth 1', rates((data) => set(data, 'EUR', 1.1))],
    ['USD missing', rates((data) => void delete data.rates.USD)],
    ['USD at zero', rates((data) => set(data, 'USD', 0))],
    ['AED off its peg', rates((data) => scale(data, 'AED', 1.02))],
    ['AED missing', rates((data) => void delete data.rates.AED)],
    ['SAR off its peg', rates((data) => scale(data, 'SAR', 0.98))],
    ['XOF off its peg', rates((data) => scale(data, 'XOF', 1.002))],
    ['DKK off its peg', rates((data) => scale(data, 'DKK', 1.02))],
    [
      'more than 3 currencies refused',
      rates((data) => {
        for (const code of ['JPY', 'CAD', 'PLN', 'THB']) set(data, code, 0);
      }),
    ],
  ];
  for (const [name, candidate] of cases) {
    test(name, () => {
      const result = validate(candidate, published);
      expect(result.problems[0]).toBe('response rejected');
      expect(result.problems.length).toBeGreaterThan(1);
      expect(result.rates).toEqual(published);
    });
  }

  test('publishes nothing when there is nothing valid', () => {
    expect(validate(undefined).rates).toBeUndefined();
  });
});

describe('refused currency: keeps its published rate and its real date', () => {
  const published = rates((data) => {
    data.rates.JPY = { rate: 170, updatedAt: daysAgo(1) };
  });
  const cases: [string, Rates][] = [
    ['missing', rates((data) => void delete data.rates.JPY)],
    ['zero', rates((data) => set(data, 'JPY', 0))],
    ['negative', rates((data) => set(data, 'JPY', -1))],
    ['not a number', rates((data) => set(data, 'JPY', Number.NaN))],
    [
      'older than 4 days',
      rates((data) => {
        data.rates.JPY = { rate: 172, updatedAt: daysAgo(4.1) };
      }),
    ],
    [
      'dated in the future',
      rates((data) => {
        data.rates.JPY = { rate: 172, updatedAt: daysAgo(-2) };
      }),
    ],
    ['up by more than 20 %', rates((data) => set(data, 'JPY', 170 * 1.21))],
    ['down by more than 20 %', rates((data) => set(data, 'JPY', 170 * 0.79))],
  ];
  for (const [name, candidate] of cases) {
    test(name, () => {
      const result = validate(candidate, published);
      expect(result.problems).toHaveLength(1);
      expect(result.problems[0]).toStartWith('JPY: ');
      expect(result.rates?.rates.JPY).toEqual({ rate: 170, updatedAt: daysAgo(1) });
      expect(result.rates?.rates.CAD).toEqual(candidate.rates.CAD);
    });
  }

  test('a currency never published before stays absent', () => {
    const result = validate(rates((data) => void delete data.rates.JPY));
    expect(result.rates?.rates.JPY).toBeUndefined();
    expect(result.problems).toEqual(['JPY: missing']);
  });

  test('limits are inclusive', () => {
    const candidate = rates((data) => {
      data.rates.JPY = { rate: 170 * 1.199, updatedAt: daysAgo(4) };
      for (const code of ['CAD', 'PLN', 'THB']) set(data, code, 0);
    });
    const result = validate(candidate, published);
    expect(result.problems).toHaveLength(3);
    expect(result.rates?.rates.JPY?.rate).toBe(170 * 1.199);
  });

  test('a real devaluation can be let through by hand', () => {
    const candidate = rates((data) => set(data, 'JPY', 400));
    expect(validate(candidate, published, ['JPY']).problems).toEqual([]);
    expect(validate(candidate, published, ['JPY']).rates?.rates.JPY?.rate).toBe(400);
  });
});

describe('parsers', () => {
  const value = (code: string, rate: string, date = '24 Dec 2026'): string =>
    `<Value><dev>${code}</dev><taux>${rate}</taux><date>${date}</date><prioritaire>0</prioritaire></Value>`;

  test('converts the XML feed to the contract format', () => {
    const xml = `<?xml version="1.0"?><data>${value('USD', '1.06869')}${value('JPY', '')}${value('X', '3')}</data>`;
    const updatedAt = '2026-12-24T00:00:00Z';
    expect(parseXml(xml)).toEqual({
      base: 'EUR',
      updatedAt,
      rates: { USD: { rate: 1.06869, updatedAt }, EUR: { rate: 1, updatedAt } },
    });
  });

  test('refuses XML that is not the feed, or not quoted against the euro', () => {
    expect(() => parseXml('')).toThrow();
    expect(() => parseXml('<html>Error</html>')).toThrow();
    expect(() => parseXml(`<data>${value('EUR', '0.93')}</data>`)).toThrow();
  });

  test('refuses JSON that does not follow the contract', () => {
    for (const text of ['', '<html>', '[]', '{}', '{"base":"EUR","rates":{}}']) {
      expect(() => parseJson(text)).toThrow();
    }
  });

  test('leaves out JSON entries without a usable number or date', () => {
    const updatedAt = '2026-12-24T08:00:00Z';
    const text = JSON.stringify({
      base: 'EUR',
      updatedAt,
      rates: {
        USD: { rate: 1.07, updatedAt },
        JPY: { rate: '172', updatedAt },
        CAD: { rate: 1.5 },
      },
    });
    expect(Object.keys(parseJson(text).rates)).toEqual(['USD']);
  });
});

describe('cross rates', () => {
  test('combines two rates quoted against the euro', () => {
    const data = rates((copy) => {
      set(copy, 'USD', 1.25);
      set(copy, 'JPY', 200);
    });
    expect(crossRate(data, 'USD', 'JPY', now)?.rate).toBe(160);
    expect(crossRate(data, 'EUR', 'USD', now)?.rate).toBe(1.25);
  });

  test('has the date of the older rate, and disappears after 14 days', () => {
    const data = (days: number): Rates =>
      rates((copy) => {
        copy.rates.JPY = { rate: 200, updatedAt: daysAgo(days) };
      });
    expect(crossRate(data(14), 'JPY', 'USD', now)?.updatedAt).toBe(daysAgo(14));
    expect(crossRate(data(14.1), 'JPY', 'USD', now)).toBeUndefined();
    expect(crossRate(data(1), 'JPY', 'ZZZ', now)).toBeUndefined();
  });
});
