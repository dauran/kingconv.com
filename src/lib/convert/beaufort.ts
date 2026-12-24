import { beaufort, beaufortStep, type WindUnit } from '../../data/units/wind-force';

export const isWindUnit = (unit: string): unit is WindUnit => unit in beaufort;

/** Beaufort force (0 to 12) of a wind speed. */
export const speedToForce = (value: number, unit: WindUnit): number =>
  beaufort[unit].filter((start) => value >= start).length;

/**
 * Speeds a force covers, as shown in the published scale.
 * Force 0 has no start and force 12 has no end.
 */
export function forceToSpeed(force: number, unit: WindUnit): { from?: number; to?: number } {
  const starts = beaufort[unit];
  const next = starts[force];
  return {
    ...(force > 0 && { from: starts[force - 1] }),
    ...(next !== undefined && { to: force === 0 ? next : next - beaufortStep[unit] }),
  };
}
