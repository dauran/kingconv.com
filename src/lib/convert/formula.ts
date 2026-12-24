import { units } from '../../data/units';
import { formatNumber, type NumberStyle, round } from '../number';
import { convertUnits, isInverse } from './units';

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

/** For two units that count in opposite ways, such as a speed and a pace: `to = result / from`. */
export function inverseFormula(category: string, from: string, to: string): number | undefined {
  return isInverse(units[category]?.[from]) === isInverse(units[category]?.[to])
    ? undefined
    : exactValue(convertUnits(category, 1, from, to) ?? Number.NaN);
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

/** Nice enough to be used without a calculator: "× 5 ÷ 8", "× 30", "÷ 28". */
export interface MentalRule {
  times: number;
  by: number;
  /** Relative distance to the exact result. */
  error: number;
}

const MENTAL_ERROR = 0.02;

/** The simplest rule of thumb within 2 %, if there is one and if the formula is not as simple. */
export function mentalRule(category: string, from: string, to: string): MentalRule | undefined {
  const factor = convertUnits(category, 1, from, to) ?? Number.NaN;
  const isShort = (value: number): boolean =>
    Math.abs(Number(value.toPrecision(2)) / value - 1) < 1e-12;
  if (isShort(factor) || isShort(1 / factor)) return undefined;
  // Tens are easy, whatever their size.
  const effort = (n: number): number => (n % 10 === 0 ? n / 10 + 3 : n);
  let best: MentalRule | undefined;
  let least = Number.POSITIVE_INFINITY;
  for (let times = 1; times <= 30; times += 1) {
    for (let by = 1; by <= 30; by += 1) {
      if (times === by || (Math.max(times, by) > 12 && Math.min(times, by) > 1)) continue;
      const error = Math.abs(times / by / factor - 1);
      const cost = effort(times) + effort(by);
      if (error <= MENTAL_ERROR && cost < least) {
        best = { times, by, error };
        least = cost;
      }
    }
  }
  return best;
}

/** Second scale of a double ruler whose first scale goes from 0 to 100. */
export function rulerScale(category: string, from: string, to: string) {
  const length = convertUnits(category, 100, from, to) ?? Number.NaN;
  // The smallest of 1, 2 or 5 times a power of ten that leaves room for its label.
  const power = 10 ** Math.floor(Math.log10(length * 0.08));
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= length * 0.08) ?? length;
  return { step, width: (step / length) * 100, count: Math.floor(length / step + 1e-9) + 1 };
}
