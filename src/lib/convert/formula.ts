import { units } from '../../data/units';
import { formatNumber, type NumberStyle, round } from '../number';
import { convertUnits } from './units';

export interface Formula {
  /** What comes after the source value: "× 2.54", "÷ 1.609344". */
  steps: { operator: '×' | '÷'; factor: number; exact: boolean }[];
}

const digitsAfterPoint = (value: number, significant: number): number =>
  Math.max(significant - 1 - Math.floor(Math.log10(Math.abs(value))), 0);

/** The number written in full, if 13 significant digits are enough to write it exactly. */
function exactValue(value: number): number | undefined {
  const written = round(value, digitsAfterPoint(value, 13));
  return Math.abs(written - value) <= Math.abs(value) * 1e-15 * 2 ? written : undefined;
}

/**
 * How to convert by hand between two units that share the same zero. The exact operation comes
 * first when there is one, then a rounded multiplication.
 */
export function linearFormula(category: string, from: string, to: string): Formula {
  const factor = convertUnits(category, 1, from, to) ?? Number.NaN;
  const inverse = convertUnits(category, 1, to, from) ?? Number.NaN;
  const exact = exactValue(factor);
  if (exact !== undefined) return { steps: [{ operator: '×', factor: exact, exact: true }] };
  const exactInverse = exactValue(inverse);
  const rounded = round(factor, digitsAfterPoint(factor, 7));
  return {
    steps: [
      ...(exactInverse === undefined
        ? []
        : [{ operator: '÷' as const, factor: exactInverse, exact: true }]),
      { operator: '×', factor: rounded, exact: false },
    ],
  };
}

export const isLinear = (category: string): boolean =>
  Object.values(units[category] ?? {}).every((scale) => typeof scale === 'number');

/** Temperature formulas, written as people learn them. `x` is the source value. */
export function temperatureFormula(
  from: string,
  to: string,
  x: string,
  style: NumberStyle,
): string {
  const n = (value: number): string => formatNumber(value, style, 2);
  const ratio = (a: number, b: number): string => `${n(a)}/${n(b)}`;
  switch (`${from}-${to}`) {
    case 'c-f':
      return `${x} × ${ratio(9, 5)} + ${n(32)}`;
    case 'f-c':
      return `(${x} − ${n(32)}) × ${ratio(5, 9)}`;
    case 'c-k':
      return `${x} + ${n(273.15)}`;
    case 'k-c':
      return `${x} − ${n(273.15)}`;
    case 'f-k':
      return `(${x} + ${n(459.67)}) × ${ratio(5, 9)}`;
    case 'k-f':
      return `${x} × ${ratio(9, 5)} − ${n(459.67)}`;
    default:
      throw new Error(`no formula from ${from} to ${to}`);
  }
}
