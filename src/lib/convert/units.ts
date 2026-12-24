import { units } from '../../data/units';
import type { Scale } from '../../data/units/types';

const factorOf = (scale: Scale): number => (typeof scale === 'number' ? scale : scale[0]);
const offsetOf = (scale: Scale): number => (typeof scale === 'number' ? 0 : scale[1]);

/** Converts between two scales. Never rounds: that is the job of the display. */
export function convert(value: number, from: Scale, to: Scale): number {
  if (from === to) return value;
  return ((value + offsetOf(from)) * factorOf(from)) / factorOf(to) - offsetOf(to);
}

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
  return from === to ? value : convert(value, source, target);
}
