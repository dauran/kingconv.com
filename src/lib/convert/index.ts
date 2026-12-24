import { zeroDecimals } from '../../data/zero-decimals';
import { formatMeasure, formatMoney, formatNumber, formatPace, type NumberStyle } from '../number';
import { crossRate } from '../rates/age';
import type { Rates } from '../rates/types';
import { forceOf, forceToSpeed, isWindUnit, toForce } from './beaufort';
import { convertUnits } from './units';

export const decimalsOf = (currency: string): number => (zeroDecimals.has(currency) ? 0 : 2);

/** A pace is written in minutes and seconds, and typed with a colon. */
export const isPace = (unit: string): boolean => unit === 'minkm';

/** Text of a measure, without its unit. */
export const measureText = (value: number, unit: string, style: NumberStyle): string =>
  (isPace(unit) ? formatPace : formatMeasure)(value, style);

export interface Request {
  category: string;
  value: number;
  from: string;
  to: string;
}

/** Text of a result without its unit, or undefined if it cannot be computed. Same code on both sides. */
export function resultText(
  { category, value, from, to }: Request,
  style: NumberStyle,
  rates: Rates | undefined,
  now: number,
): string | undefined {
  if (category === 'currency') {
    const cross = rates && crossRate(rates, from, to, now);
    // For one unit, the amount is the rate itself: it keeps its digits.
    return cross && formatMoney(value * cross.rate, decimalsOf(to), style, value === 1);
  }
  if (category === 'wind-force') {
    if (to === 'bft') return formatNumber(forceOf(value, from), style, 0);
    if (from === 'bft' && isWindUnit(to)) {
      const range = forceToSpeed(toForce(value), to);
      const decimals = to === 'ms' ? 1 : 0;
      const text = (speed: number): string => formatNumber(speed, style, decimals, decimals);
      if (range.from === undefined) return `< ${text(range.to ?? 0)}`;
      return range.to === undefined
        ? `≥ ${text(range.from)}`
        : `${text(range.from)}–${text(range.to)}`;
    }
  }
  const result = convertUnits(category === 'wind-force' ? 'speed' : category, value, from, to);
  return result === undefined ? undefined : measureText(result, to, style);
}

/** Text of the value to convert, as understood by the converter. */
export const sourceText = (
  { category, value, from }: Omit<Request, 'to'>,
  style: NumberStyle,
): string =>
  category === 'currency' && !Number.isInteger(value)
    ? formatMoney(value, decimalsOf(from), style, true)
    : isPace(from)
      ? formatPace(value, style)
      : formatNumber(from === 'bft' ? toForce(value) : value, style, 12);
