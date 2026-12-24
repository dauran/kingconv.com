import { formatMeasure, type NumberStyle } from '../number';
import { convertUnits } from './units';

/** Number of bananas, with three digits: nobody counts them one by one. */
export const bananaText = (
  category: string,
  value: number,
  from: string,
  unit: string,
  size: number,
  style: NumberStyle,
): string => {
  const total = (convertUnits(category, value, from, unit) ?? Number.NaN) / size;
  return formatMeasure(Number(total.toPrecision(3)), style);
};
