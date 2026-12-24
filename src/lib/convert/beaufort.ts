import { beaufort, beaufortStep, type WindUnit } from '../../data/units/wind-force';

export const isWindUnit = (unit: string): unit is WindUnit => unit in beaufort;

/** Beaufort force (0 to 12) of a wind speed. */
export const speedToForce = (value: number, unit: WindUnit): number =>
  beaufort[unit].filter((start) => value >= start).length;

/** The closest force of the scale: nothing exists between two of them, nor above 12. */
export const toForce = (value: number): number => Math.min(Math.max(Math.round(value), 0), 12);

/** Force of a wind given in any unit, or already as a force. */
export const forceOf = (value: number, unit: string): number =>
  isWindUnit(unit) ? speedToForce(value, unit) : toForce(value);

/**
 * Speeds a force covers, as shown in the published scale.
 * Force 0 has no start and force 12 has no end.
 */
export function forceToSpeed(
  force: number,
  unit: WindUnit,
): { from?: number | undefined; to?: number | undefined } {
  const starts = beaufort[unit];
  const next = starts[force];
  return { from: starts[force - 1], to: next && force ? next - beaufortStep(unit) : next };
}
