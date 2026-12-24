import { describe, expect, test } from 'bun:test';
import { beaufort, type WindUnit } from '../src/data/units/wind-force';
import { forceToSpeed, speedToForce } from '../src/lib/convert/beaufort';

const windUnits = Object.keys(beaufort) as WindUnit[];

describe('Beaufort scale', () => {
  test('known speeds', () => {
    expect(speedToForce(0, 'kmh')).toBe(0);
    expect(speedToForce(30, 'kmh')).toBe(5);
    expect(speedToForce(33, 'kn')).toBe(7);
    // Gale and hurricane thresholds used in marine warnings.
    expect(speedToForce(34, 'kn')).toBe(8);
    expect(speedToForce(48, 'kn')).toBe(10);
    expect(speedToForce(63.9, 'kn')).toBe(11);
    expect(speedToForce(64, 'kn')).toBe(12);
    expect(speedToForce(32.7, 'ms')).toBe(12);
    expect(speedToForce(73, 'mph')).toBe(12);
  });

  test('ranges', () => {
    expect(forceToSpeed(0, 'kmh')).toEqual({ to: 1 });
    expect(forceToSpeed(5, 'kmh')).toEqual({ from: 29, to: 38 });
    expect(forceToSpeed(8, 'kn')).toEqual({ from: 34, to: 40 });
    expect(forceToSpeed(12, 'mph')).toEqual({ from: 73 });
    expect(forceToSpeed(3, 'ms').to).toBeCloseTo(5.4, 10);
  });

  test('both ends of a range give the same force', () => {
    for (const unit of windUnits) {
      expect(beaufort[unit]).toHaveLength(12);
      for (let force = 1; force <= 12; force++) {
        const { from, to } = forceToSpeed(force, unit);
        expect(speedToForce(from ?? Number.NaN, unit)).toBe(force);
        if (to !== undefined) expect(speedToForce(to, unit)).toBe(force);
      }
    }
  });

  test('columns agree with each other, within the rounding of the published scale', () => {
    const toMs = { kmh: 1 / 3.6, mph: 0.44704, kn: 1852 / 3600, ms: 1 };
    for (const unit of windUnits) {
      const step = unit === 'ms' ? 0.1 : 1;
      beaufort[unit].forEach((start, index) => {
        const reference = beaufort.kn[index] ?? Number.NaN;
        const gap = Math.abs(start * toMs[unit] - reference * toMs.kn);
        expect(gap).toBeLessThanOrEqual((step + 1) * Math.max(toMs[unit], toMs.kn));
      });
    }
  });
});
