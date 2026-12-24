import { describe, expect, test } from 'bun:test';
import { locales } from '../src/data/locales';
import {
  formatMeasure,
  formatMoney,
  formatNumber,
  formatPace,
  formatRate,
  packStyle,
  parseNumber,
  round,
  unpackStyle,
} from '../src/lib/number';
import { numberStyle } from '../src/lib/number-style';

const en = numberStyle('en');
const fr = numberStyle('fr');
const de = numberStyle('de');
const es = numberStyle('es');
const hi = numberStyle('hi');
const fa = numberStyle('fa');

describe('number display', () => {
  test('writes numbers like Intl, in every language of the site', () => {
    const values = [0, 1, -1, 12.5, 999, 1234, 12_345.678, 1_234_567.891, -98_765_432.1];
    for (const { tag, format = tag } of locales) {
      const intl = new Intl.NumberFormat(format, { maximumFractionDigits: 3 });
      const style = unpackStyle(packStyle(numberStyle(format)));
      for (const value of values) {
        expect(`${tag} ${formatNumber(value, style, 3).replace('\u200f', '')}`).toBe(
          `${tag} ${intl.format(value)}`,
        );
      }
    }
  });

  test('groups digits the way each language does', () => {
    expect(formatNumber(1_234_567, hi, 0)).toBe('12,34,567');
    expect(formatNumber(1234, es, 0)).toBe('1234');
    expect(formatNumber(12_345, es, 0)).toBe('12.345');
    expect(formatNumber(1234.5, fa, 1)).toBe('۱٬۲۳۴٫۵');
  });

  test('rounds on the decimal value and hides binary noise', () => {
    expect(round(1.005, 2)).toBe(1.01);
    expect(round(-2.5, 0)).toBe(-3);
    expect(round(0.1 + 0.2, 15)).toBe(0.3);
    expect(round(0, 2)).toBe(0);
    expect(formatNumber(-0.0001, en, 2)).toBe('0');
    expect(formatNumber(10.76391, en, 15)).toBe('10.76391');
    expect(formatNumber(0.1 + 0.2, en, 20)).toBe('0.3');
    expect(formatNumber(1.5, en, 2, 2)).toBe('1.50');
  });

  test('measures: 7 digits, at least 2 decimals, no useless zero', () => {
    expect(formatMeasure(0.621371192237334, en)).toBe('0.6213712');
    expect(formatMeasure(1609.344, en)).toBe('1,609.344');
    expect(formatMeasure(621_371.192237334, en)).toBe('621,371.19');
    expect(formatMeasure(2.5400000000000005, en)).toBe('2.54');
    expect(formatMeasure(0, en)).toBe('0');
    expect(formatMeasure(3.861e-11, en)).toBe('3.861 × 10⁻¹¹');
    expect(formatMeasure(1.5e18, en)).toBe('1.5 × 10¹⁸');
    expect(formatMeasure(9.999_999_9e-12, en)).toBe('1 × 10⁻¹¹');
    // One milligram in tonnes, as computed.
    expect(formatMeasure(0.000001 / 1000, en)).toBe('0.000000001');
  });

  test('money: decimals of the currency, more digits for small amounts', () => {
    expect(formatMoney(1068.69, 2, en)).toBe('1,068.69');
    expect(formatMoney(10, 2, en)).toBe('10.00');
    expect(formatMoney(0.0000589, 2, en)).toBe('0.0000589');
    expect(formatMoney(467.8625, 2, en)).toBe('467.86');
    expect(formatMoney(28_512.4, 0, en)).toBe('28,512');
    expect(formatMoney(2_851_240.4, 0, en)).toBe('2,851,240');
    // One yen more or less would be a lot here.
    expect(formatMoney(1.6421, 0, en)).toBe('1.64');
    expect(formatMoney(0.578051, 2, en)).toBe('0.578051');
    expect(formatMoney(-106.869, 2, en)).toBe('-106.87');
    expect(formatMoney(161.8764, 0, en, true)).toBe('161.876');
    expect(formatRate(1.06869, en)).toBe('1.06869');
  });
});

describe('number input', () => {
  const cases: [string, typeof en, number | undefined][] = [
    ['12.5', en, 12.5],
    ['12,5', en, 12.5],
    ['12,5', fr, 12.5],
    ['12.5', fr, 12.5],
    ['1,234', en, 1234],
    ['1.234', en, 1.234],
    ['1.234', de, 1234],
    ['1,234', de, 1.234],
    ['0.125', de, 0.125],
    ['1234.567', de, 1234.567],
    ['1,234.56', de, 1234.56],
    ['1.234,56', en, 1234.56],
    ['1,234,567', en, 1_234_567],
    ['1.234.567,8', de, 1_234_567.8],
    ['1 234,5', fr, 1234.5],
    ['1\u202f234,5', fr, 1234.5],
    ['1’234.5', en, 1234.5],
    ['١٢٫٥', en, 12.5],
    ['١٬٢٣٤', en, 1234],
    ['۱۲۳', fa, 123],
    ['१२.५', hi, 12.5],
    ['-40', en, -40],
    ['−40', en, -40],
    ['.5', en, 0.5],
    ['5.', en, 5],
    ['', en, undefined],
    ['abc', en, undefined],
    ['1.2,3.4', en, undefined],
    ['1e5', en, undefined],
    ['-', en, undefined],
    ['.', en, undefined],
  ];
  for (const [text, style, expected] of cases) {
    test(`"${text}" gives ${expected}`, () => expect(parseNumber(text, style)).toBe(expected));
  }

  test('reads back what it writes', () => {
    for (const { tag, format = tag } of locales) {
      const style = numberStyle(format);
      for (const value of [0, 0.5, 1000, 1234.5678, 9_876_543.21, -40]) {
        expect(parseNumber(formatNumber(value, style, 4), style)).toBe(value);
      }
    }
  });
});

describe('paces', () => {
  test('minutes and seconds, in the digits of the language', () => {
    expect(formatPace(5.5, en)).toBe('5:30');
    expect(formatPace(4.05, en)).toBe('4:03');
    // 59.6 s round up to the next minute, never to "4:60".
    expect(formatPace(4 + 59.6 / 60, en)).toBe('5:00');
    expect(formatPace(0.3, en)).toBe('0:18');
    expect(formatPace(-5.5, en)).toBe('-5:30');
    expect(formatPace(6000, en)).toBe('6,000:00');
    expect(formatPace(5.5, fa)).toBe('۵:۳۰');
  });

  test('stays readable at the limits', () => {
    expect(formatPace(0, en)).toBe('0');
    expect(formatPace(0.001, en)).toBe('0.001');
    expect(formatPace(Number.POSITIVE_INFINITY, en)).toBe('∞');
  });

  test('are read back, with or without a colon', () => {
    expect(parseNumber('5:30', en)).toBe(5.5);
    expect(parseNumber(' ۵:۳۰ ', fa)).toBe(5.5);
    expect(parseNumber('6,000:30', en)).toBe(6000.5);
    expect(parseNumber('5.5', en)).toBe(5.5);
    for (const text of ['5:', ':30', '5:3', '5:60', '5.5:30', '1:05:30', '-5:30']) {
      expect(parseNumber(text, en)).toBeUndefined();
    }
  });
});
