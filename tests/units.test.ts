import { describe, expect, test } from 'bun:test';
import { units } from '../src/data/units';
import { convertUnits, isTooCold } from '../src/lib/convert/units';

/**
 * Reference values: category, value, unit, expected value, unit, relative tolerance.
 * They come from published tables, not from our factors. Exact definitions use a 1e-12 tolerance,
 * rounded table values the precision they are printed with.
 */
const EXACT = 1e-12;
const references: [string, number, string, number, string, number][] = [
  // NIST SP 811, appendix B.8 (length) and SI prefixes.
  ['length', 1, 'm', 1000, 'mm', EXACT],
  ['length', 1, 'm', 100, 'cm', EXACT],
  ['length', 1, 'km', 1000, 'm', EXACT],
  ['length', 1, 'in', 2.54, 'cm', EXACT],
  ['length', 1, 'ft', 30.48, 'cm', EXACT],
  ['length', 1, 'yd', 0.9144, 'm', EXACT],
  ['length', 1, 'mi', 1.609344, 'km', EXACT],
  ['length', 1, 'nmi', 1.852, 'km', EXACT],
  ['length', 1, 'mi', 5280, 'ft', EXACT],
  // NIST Handbook 44, appendix C (area).
  ['area', 1, 'm2', 10_000, 'cm2', EXACT],
  ['area', 1, 'ha', 10_000, 'm2', EXACT],
  ['area', 1, 'km2', 100, 'ha', EXACT],
  ['area', 1, 'in2', 6.4516, 'cm2', EXACT],
  ['area', 1, 'ft2', 144, 'in2', EXACT],
  ['area', 1, 'yd2', 9, 'ft2', EXACT],
  ['area', 1, 'ac', 43_560, 'ft2', EXACT],
  ['area', 1, 'mi2', 640, 'ac', EXACT],
  ['area', 1, 'ha', 2.471054, 'ac', 1e-6],
  // NIST Handbook 44, appendix C (capacity, US and imperial).
  ['volume', 1, 'l', 1000, 'ml', EXACT],
  ['volume', 1, 'l', 100, 'cl', EXACT],
  ['volume', 1, 'm3', 1000, 'l', EXACT],
  ['volume', 1, 'usgal', 231, 'in3', EXACT],
  ['volume', 1, 'ft3', 1728, 'in3', EXACT],
  ['volume', 1, 'usgal', 3.785411784, 'l', EXACT],
  ['volume', 1, 'usgal', 4, 'usqt', EXACT],
  ['volume', 1, 'usgal', 8, 'uspt', EXACT],
  ['volume', 1, 'usgal', 16, 'uscup', EXACT],
  ['volume', 1, 'usgal', 128, 'usfloz', EXACT],
  ['volume', 1, 'usfloz', 2, 'ustbsp', EXACT],
  ['volume', 1, 'usfloz', 6, 'ustsp', EXACT],
  ['volume', 1, 'impgal', 4.54609, 'l', EXACT],
  ['volume', 1, 'impgal', 8, 'imppt', EXACT],
  ['volume', 1, 'impgal', 160, 'impfloz', EXACT],
  // NIST Handbook 44, appendix C (mass).
  ['mass', 1, 'g', 1000, 'mg', EXACT],
  ['mass', 1, 'kg', 1000, 'g', EXACT],
  ['mass', 1, 't', 1000, 'kg', EXACT],
  ['mass', 1, 'lb', 453.59237, 'g', EXACT],
  ['mass', 1, 'lb', 16, 'oz', EXACT],
  ['mass', 1, 'st', 14, 'lb', EXACT],
  ['mass', 1, 'uston', 2000, 'lb', EXACT],
  ['mass', 1, 'impton', 2240, 'lb', EXACT],
  // Fixed points: water freezes and boils, absolute zero, equal values.
  ['temperature', 0, 'c', 32, 'f', EXACT],
  ['temperature', 100, 'c', 212, 'f', EXACT],
  ['temperature', -40, 'c', -40, 'f', 1e-10],
  ['temperature', 0, 'c', 273.15, 'k', EXACT],
  ['temperature', 0, 'k', -459.67, 'f', EXACT],
  ['temperature', 0, 'c', 491.67, 'r', EXACT],
  ['temperature', 98.6, 'f', 37, 'c', 1e-10],
  // Exactly zero: any remainder would be shown with a power of ten.
  ['temperature', 32, 'f', 0, 'c', 0],
  ['temperature', 491.67, 'r', 0, 'c', 0],
  ['temperature', 459.67 / 1.8, 'k', 0, 'f', 0],
  // NIST SP 811, appendix B.8 (velocity).
  ['speed', 1, 'ms', 3.6, 'kmh', EXACT],
  ['speed', 1, 'mph', 1.609344, 'kmh', EXACT],
  ['speed', 1, 'kn', 1.852, 'kmh', EXACT],
  ['speed', 1, 'fts', 0.3048, 'ms', EXACT],
  // BIPM, SI Brochure, table 8: 1 h = 60 min, so 1 km/h is a kilometer in 60 min.
  ['speed', 1, 'kmh', 60, 'minkm', EXACT],
  ['speed', 12, 'kmh', 5, 'minkm', EXACT],
  ['speed', 5, 'minkm', 12, 'kmh', EXACT],
  // The marathon in 3 h: 180 min for 42.195 km.
  ['speed', 14.065, 'kmh', 180 / 42.195, 'minkm', EXACT],
  // NIST SP 811, appendix B.8 (pressure), printed with 7 digits when not exact.
  ['pressure', 1, 'hpa', 100, 'pa', EXACT],
  ['pressure', 1, 'kpa', 1000, 'pa', EXACT],
  ['pressure', 1, 'bar', 100, 'kpa', EXACT],
  ['pressure', 1, 'atm', 1013.25, 'hpa', EXACT],
  ['pressure', 1, 'psi', 6894.757, 'pa', 1e-7],
  ['pressure', 1, 'mmhg', 133.3224, 'pa', 5e-7],
  ['pressure', 1, 'inhg', 3386.389, 'pa', 5e-7],
  ['pressure', 1, 'atm', 14.69595, 'psi', 5e-7],
];

const close = (actual: number, expected: number, tolerance: number): boolean =>
  Math.abs(actual - expected) <= tolerance * Math.max(Math.abs(expected), 1);

describe('unit conversions', () => {
  for (const [category, value, from, expected, to, tolerance] of references) {
    test(`${value} ${from} = ${expected} ${to}`, () => {
      const actual = convertUnits(category, value, from, to) ?? Number.NaN;
      if (!close(actual, expected, tolerance)) expect(actual).toBe(expected);
    });
  }

  test('every unit has a reference value', () => {
    for (const [category, list] of Object.entries(units)) {
      for (const unit of Object.keys(list)) {
        const found = references.some(
          ([c, , from, , to]) => c === category && (from === unit || to === unit),
        );
        expect(found ? unit : `${category}/${unit} has no reference`).toBe(unit);
      }
    }
  });

  test('going there and back gives the same value', () => {
    for (const [category, list] of Object.entries(units)) {
      for (const from of Object.keys(list)) {
        for (const to of Object.keys(list)) {
          for (const value of [0, 1, 12.34, 98_765.4321]) {
            const there = convertUnits(category, value, from, to) ?? Number.NaN;
            const back = convertUnits(category, there, to, from) ?? Number.NaN;
            if (!close(back, value, 1e-10)) expect(`${from} -> ${to}: ${back}`).toBe(`${value}`);
          }
        }
      }
    }
  });

  test('unit identifiers are URL-safe and never contain a hyphen', () => {
    for (const list of Object.values(units)) {
      for (const unit of Object.keys(list)) expect(unit).toMatch(/^[a-z0-9]+$/);
    }
  });

  test('nothing is colder than absolute zero, which is a temperature itself', () => {
    const zeros = { c: -273.15, f: -459.67, k: 0, r: 0 };
    for (const [unit, zero] of Object.entries(zeros)) {
      expect(isTooCold('temperature', zero, unit)).toBe(false);
      expect(isTooCold('temperature', zero - 0.01, unit)).toBe(true);
    }
    expect(isTooCold('length', -300, 'm')).toBe(false);
    expect(isTooCold('currency', -300, 'EUR')).toBe(false);
    expect(isTooCold('temperature', Number.NaN, 'c')).toBe(false);
  });

  test('an unknown unit gives no result', () => {
    expect(convertUnits('length', 1, 'm', 'kg')).toBeUndefined();
    expect(convertUnits('nothing', 1, 'm', 'm')).toBeUndefined();
  });
});
