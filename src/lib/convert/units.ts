import { units } from '../../data/units';
import type { Inverse, Scale } from '../../data/units/types';

const linear = (scale: Exclude<Scale, Inverse>): readonly [number, number] =>
  typeof scale === 'number' ? [scale, 0] : scale;

export const isInverse = (scale: Scale | undefined): scale is Inverse =>
  typeof scale === 'object' && 'per' in scale;

/** Converts between two scales. Never rounds: that is the job of the display. */
export function convert(value: number, from: Scale, to: Scale): number {
  if (from === to) return value;
  let si: number;
  if (isInverse(from)) si = from.per / value;
  else {
    const [factor, offset] = linear(from);
    si = (value + offset) * factor;
  }
  if (isInverse(to)) return to.per / si;
  const [factor, offset] = linear(to);
  const result = si / factor - offset;
  // 32 °F is 0 °C, but the subtraction leaves 0.00000000000006: too little to be a temperature.
  return Math.abs(result) < offset * 1e-14 ? 0 : result;
}

/** Below absolute zero: only a temperature can be written in kelvins. */
export const isTooCold = (category: string, value: number, unit: string): boolean =>
  (convertUnits(category, value, unit, 'k') ?? 0) < 0;

/** Converts between two units of a category, or gives undefined if one does not exist. */
export function convertUnits(
  category: string,
  value: number,
  from: string,
  to: string,
): number | undefined {
  const source = units[category]?.[from];
  const target = units[category]?.[to];
  if (source === undefined || target === undefined) return undefined;
  return convert(value, source, target);
}
