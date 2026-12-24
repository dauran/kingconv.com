/**
 * Beaufort scale: the lowest speed of forces 1 to 12, in each unit.
 * Below the first value, the force is 0. It is a scale, not a unit: no factor applies.
 *
 * Source: WMO-No. 306, Manual on Codes, code table 1100, defined in knots and m/s.
 * km/h and mph are its usual whole-number equivalents. The tests check that the columns agree.
 */
export const beaufort = {
  kmh: [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118],
  mph: [1, 4, 8, 13, 19, 25, 32, 39, 47, 55, 64, 73],
  kn: [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64],
  ms: [0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7],
} as const satisfies Readonly<Record<string, readonly number[]>>;

/** Smallest step of the scale in each unit: the end of a force is one step below the next one. */
export const beaufortStep = (unit: WindUnit): number => (unit === 'ms' ? 0.1 : 1);

export type WindUnit = keyof typeof beaufort;
