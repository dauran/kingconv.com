import { describe, expect, test } from 'bun:test';
import { bananas } from '../src/data/bananas';
import { directedPairs, quickValues, usualValues } from '../src/data/units/pages';
import { type Request, resultText, sourceText } from '../src/lib/convert';
import { bananaText } from '../src/lib/convert/bananas';
import {
  inverseFormula,
  isLinear,
  linearFormula,
  mentalRule,
  rulerScale,
  temperatureFormula,
} from '../src/lib/convert/formula';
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

  test('paces are written in minutes and seconds', () => {
    expect(result('speed', 12, 'kmh', 'minkm')).toBe('5:00');
    expect(result('speed', 11, 'kmh', 'minkm')).toBe('5:27');
    expect(result('speed', 5.5, 'minkm', 'kmh')).toBe('10.90909');
    expect(result('speed', 5.5, 'minkm', 'minkm')).toBe('5:30');
    expect(result('speed', 0, 'kmh', 'minkm')).toBe('∞');
    expect(result('speed', 0, 'minkm', 'kmh')).toBe('∞');
  });

  test('currencies', () => {
    expect(result('currency', 100, 'EUR', 'USD')).toBe('106.87');
    // One unit gives the rate, with all its digits.
    expect(result('currency', 1, 'EUR', 'USD')).toBe('1.06869');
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
    expect(result('wind-force', 36, 'kmh', 'kmh')).toBe('36');
    expect(result('wind-force', 30, 'bft', 'bft')).toBe('12');
  });

  test('repeats the value as it was understood', () => {
    const source = (category: string, value: number): string =>
      sourceText({ category, value, from: 'EUR' }, en);
    expect(source('length', 1234.5)).toBe('1,234.5');
    expect(source('currency', 12.5)).toBe('12.50');
    expect(sourceText({ category: 'speed', value: 5.5, from: 'minkm' }, en)).toBe('5:30');
    // The scale of the wind only has whole forces, from 0 to 12.
    expect(sourceText({ category: 'wind-force', value: 30, from: 'bft' }, en)).toBe('12');
    expect(sourceText({ category: 'wind-force', value: 5.4, from: 'bft' }, en)).toBe('5');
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

  test('a speed and a pace divide the same number', () => {
    expect(inverseFormula('speed', 'kmh', 'minkm')).toBe(60);
    expect(inverseFormula('speed', 'minkm', 'kmh')).toBe(60);
    expect(inverseFormula('speed', 'kmh', 'mph')).toBeUndefined();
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
      const inverse = inverseFormula(category, from, to);
      if (inverse !== undefined) {
        for (const value of values) {
          const expected = convertUnits(category, value, from, to) ?? Number.NaN;
          expect(inverse / value).toBeCloseTo(expected, 12);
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

describe('rules of thumb', () => {
  const rule = (category: string, from: string, to: string) => {
    const found = mentalRule(category, from, to);
    return found && `× ${found.times} ÷ ${found.by}`;
  };

  test('are the ones people know', () => {
    expect(rule('length', 'km', 'mi')).toBe('× 5 ÷ 8');
    expect(rule('length', 'mi', 'km')).toBe('× 8 ÷ 5');
    expect(rule('length', 'ft', 'in')).toBeUndefined();
  });

  test('stay within 2 % of the exact result, and announce their real error', () => {
    for (const { category, from, to } of directedPairs) {
      const found = isLinear(category) && mentalRule(category, from, to);
      if (!found) continue;
      const factor = convertUnits(category, 1, from, to) ?? Number.NaN;
      expect(found.error).toBeLessThanOrEqual(0.02);
      expect(Math.abs(found.times / found.by / factor - 1)).toBeCloseTo(found.error, 12);
    }
  });
});

test('the second scale of the ruler lines up with the first one', () => {
  // 100 km are 62.137 mi: 5 mi are 8.0467 % of the ruler.
  const { step, width, count } = rulerScale('length', 'km', 'mi');
  expect([step, count]).toEqual([5, 13]);
  expect(width).toBeCloseTo(8.04672, 5);
});

test('bananas: 1 km is 5,260 of them, 1 kg is 8.47', () => {
  const count = (category: string, from: string): string => {
    const { unit, size } = bananas[category] ?? { unit: '', size: Number.NaN };
    return bananaText(category, 1, from, unit, size, en);
  };
  // USDA FoodData Central, FDC ID 173944: 118 g, 7 to 7-7/8 in.
  expect(count('length', 'km')).toBe('5,260');
  expect(count('mass', 'kg')).toBe('8.47');
  expect(count('mass', 'g')).toBe('0.00847');
});

describe('pages and links', () => {
  test('31 pairs both ways: 62 pages, all of them convertible', () => {
    expect(directedPairs).toHaveLength(62);
    for (const { category, from, to, values } of directedPairs) {
      expect(convertUnits(category, 1, from, to)).toBeFinite();
      expect(values).toHaveLength(10);
    }
  });

  test('the buttons of every speed include 5, without losing any usual value', () => {
    for (const pair of directedPairs) {
      const quick = quickValues(pair);
      expect(quick).toEqual(expect.arrayContaining(pair.values.slice(0, 7)));
      if (pair.category === 'speed') expect(quick).toContain(5);
      else expect(quick).toHaveLength(7);
    }
  });

  test('the buttons follow the unit', () => {
    expect(usualValues('bft').every((force) => force <= 12)).toBe(true);
    expect(usualValues('k').every((kelvins) => kelvins >= 0)).toBe(true);
    expect(usualValues('r').every((degrees) => degrees >= 0)).toBe(true);
    expect(usualValues('minkm')).toEqual([3, 3.5, 4, 4.5, 5, 5.5, 6]);
    expect(usualValues('mmhg')).toContain(120);
    expect(usualValues('fts')).toContain(5);
    expect(usualValues('pa')).toHaveLength(7);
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
