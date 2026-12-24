import { describe, expect, test } from 'bun:test';
import { directedPairs } from '../src/data/units/pages';
import { type Request, resultText, sourceText } from '../src/lib/convert';
import { linearFormula, temperatureFormula } from '../src/lib/convert/formula';
import { convertUnits } from '../src/lib/convert/units';
import { numberStyle } from '../src/lib/number-style';
import { parseJson } from '../src/lib/rates/parse';
import { relatedCurrencyPairs, relatedPairs } from '../src/lib/related';

const en = numberStyle('en');
const rates = parseJson(await Bun.file('tests/fixtures/rates.json').text());
const now = Date.parse(rates.updatedAt);
const result = (category: string, value: number, from: string, to: string): string | undefined =>
  resultText({ category, value, from, to }, en, rates, now);

describe('result of the converter', () => {
  test('units', () => {
    expect(result('length', 1, 'km', 'mi')).toBe('0.6213712');
    expect(result('temperature', 100, 'c', 'f')).toBe('212');
    expect(result('temperature', -40, 'f', 'c')).toBe('-40');
    expect(result('length', 3, 'km', 'km')).toBe('3');
    expect(result('length', 3, 'km', 'kg')).toBeUndefined();
  });

  test('currencies', () => {
    expect(result('currency', 100, 'EUR', 'USD')).toBe('106.869');
    expect(result('currency', 1000, 'EUR', 'USD')).toBe('1,068.69');
    expect(result('currency', 1, 'EUR', 'ZZZ')).toBeUndefined();
    const request: Request = { category: 'currency', value: 1, from: 'EUR', to: 'USD' };
    expect(resultText(request, en, undefined, now)).toBeUndefined();
    expect(resultText(request, en, rates, now + 15 * 86_400_000)).toBeUndefined();
  });

  test('wind', () => {
    expect(result('wind-force', 30, 'kmh', 'bft')).toBe('5');
    expect(result('wind-force', 0, 'bft', 'kmh')).toBe('< 1');
    expect(result('wind-force', 5, 'bft', 'ms')).toBe('8.0–10.7');
    expect(result('wind-force', 12, 'bft', 'kn')).toBe('≥ 64');
    expect(result('wind-force', 40, 'bft', 'kn')).toBe('≥ 64');
    expect(result('wind-force', 36, 'kmh', 'ms')).toBe('10');
  });

  test('repeats the value as it was understood', () => {
    const source = (category: string, value: number): string =>
      sourceText({ category, value, from: 'EUR', to: 'USD' }, en);
    expect(source('length', 1234.5)).toBe('1,234.5');
    expect(source('currency', 12.5)).toBe('12.50');
  });
});

describe('formulas', () => {
  const steps = (category: string, from: string, to: string) =>
    linearFormula(category, from, to).steps.map(
      ({ operator, factor, exact }) => `${exact ? '=' : '≈'} ${operator} ${factor}`,
    );

  test('the exact operation comes first, when there is one', () => {
    expect(steps('length', 'in', 'cm')).toEqual(['= × 2.54']);
    expect(steps('length', 'km', 'mi')).toEqual(['= ÷ 1.609344', '≈ × 0.6213712']);
    expect(steps('mass', 'kg', 'lb')).toEqual(['= ÷ 0.45359237', '≈ × 2.204623']);
    expect(steps('volume', 'usgal', 'l')).toEqual(['= × 3.785411784']);
    expect(steps('area', 'mi2', 'km2')).toEqual(['= × 2.589988110336']);
    expect(steps('pressure', 'bar', 'psi')).toEqual(['≈ × 14.50377']);
  });

  test('every formula gives the same result as the converter', () => {
    for (const { category, from, to, values } of directedPairs) {
      if (category === 'temperature') {
        for (const value of values) {
          const text = temperatureFormula(from, to, `(${value})`, { ...en, group: '' });
          const expected = convertUnits(category, value, from, to) ?? Number.NaN;
          const computed = Number(
            new Function(`return ${text.replace(/−/g, '-').replace(/×/g, '*')}`)(),
          );
          expect(computed).toBeCloseTo(expected, 8);
        }
        continue;
      }
      const factor = convertUnits(category, 1, from, to) ?? Number.NaN;
      for (const step of linearFormula(category, from, to).steps) {
        const computed = step.operator === '×' ? step.factor : 1 / step.factor;
        expect(Math.abs(computed / factor - 1)).toBeLessThan(step.exact ? 1e-14 : 5e-7);
      }
    }
  });
});

describe('pages and links', () => {
  test('30 pairs both ways: 60 pages, all of them convertible', () => {
    expect(directedPairs).toHaveLength(60);
    for (const { category, from, to, values } of directedPairs) {
      expect(convertUnits(category, 1, from, to)).toBeFinite();
      expect(values).toHaveLength(10);
    }
  });

  test('4 related pairs, without the page itself or its reverse', () => {
    for (const pair of directedPairs) {
      const names = relatedPairs(pair).map(({ from, to }) => `${from}-${to}`);
      expect(new Set(names).size).toBe(4);
      expect(names).not.toContain(`${pair.from}-${pair.to}`);
      expect(names).not.toContain(`${pair.to}-${pair.from}`);
    }
    for (const [from, to] of [
      ['EUR', 'USD'],
      ['IDR', 'SAR'],
      ['HUF', 'XOF'],
    ] as const) {
      const names = relatedCurrencyPairs(from, to).map((pair) => pair.join('-'));
      expect(new Set(names).size).toBe(4);
      expect(names).not.toContain(`${from}-${to}`);
      expect(names).not.toContain(`${to}-${from}`);
    }
  });
});
