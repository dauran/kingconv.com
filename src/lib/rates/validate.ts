import { ageInDays } from './age';
import type { Rate, Rates } from './types';

const MAX_AGE_DAYS = 4;
const MAX_CHANGE = 0.2;
const MAX_FAILURES = 3;

/** Currencies with a fixed or tightly managed rate: if one is off, the whole response is wrong. */
const PEGS = [
  { per: 'USD', code: 'AED', value: 3.6725, tolerance: 0.01 },
  { per: 'USD', code: 'SAR', value: 3.75, tolerance: 0.01 },
  { per: 'EUR', code: 'XOF', value: 655.957, tolerance: 0.001 },
  { per: 'EUR', code: 'DKK', value: 7.46, tolerance: 0.01 },
] as const;

export interface ValidationOptions {
  /** Codes to publish: anything else is dropped. */
  currencies: readonly string[];
  /** Last published rates, if there are any. */
  previous?: Rates | undefined;
  /** Codes allowed to move by more than the limit, after a real devaluation. */
  allowChange?: readonly string[];
  now: number;
}

export interface ValidationResult {
  /** What to publish, or undefined when no valid rate exists at all. */
  rates: Rates | undefined;
  /** Why something was refused. Empty when everything is fine. */
  problems: string[];
}

const isUsable = (rate: Rate | undefined): rate is Rate =>
  rate !== undefined && Number.isFinite(rate.rate) && rate.rate > 0;

/** Reasons to refuse the whole response. */
function checkResponse({ base, rates }: Rates): string[] {
  if (base !== 'EUR') return [`base is ${base}, not EUR`];
  if (rates.EUR && rates.EUR.rate !== 1) return ['EUR is not worth 1 EUR'];
  if (!isUsable(rates.USD)) return ['USD is missing'];
  return PEGS.flatMap(({ per, code, value, tolerance }) => {
    const rate = (rates[code]?.rate ?? Number.NaN) / (rates[per]?.rate ?? 1);
    return Math.abs(rate / value - 1) <= tolerance
      ? []
      : [`${code} is ${rate} for 1 ${per}, expected ${value}`];
  });
}

/** Reason to refuse one currency, if any. */
function checkCurrency(code: string, rate: Rate | undefined, options: ValidationOptions) {
  if (!rate) return 'missing';
  const { rate: value } = rate;
  if (!isUsable(rate)) return `invalid value ${value}`;
  const age = ageInDays(rate.updatedAt, options.now);
  if (!(age <= MAX_AGE_DAYS)) return `rate dated ${rate.updatedAt}, too old`;
  if (age < -1) return `rate dated ${rate.updatedAt}, in the future`;
  const before = options.previous?.rates[code];
  if (isUsable(before) && !options.allowChange?.includes(code)) {
    const change = rate.rate / before.rate - 1;
    if (Math.abs(change) > MAX_CHANGE) {
      return `moved by ${(change * 100).toFixed(1)} % since the last published rate`;
    }
  }
  return undefined;
}

/**
 * Applies the rules of docs/PLAN.md, section 5.
 * A refused currency keeps its last published rate, with its real date. A refused response keeps
 * all of them.
 */
export function validateRates(
  candidate: Rates | undefined,
  options: ValidationOptions,
): ValidationResult {
  const { currencies, previous } = options;

  const keepAll = (problems: string[]): ValidationResult => ({
    rates: previous && {
      ...previous,
      rates: Object.fromEntries(
        currencies.flatMap((code) => {
          const rate = previous.rates[code];
          return rate ? [[code, rate]] : [];
        }),
      ),
    },
    problems: ['response rejected', ...problems],
  });

  if (!candidate) return keepAll(['no readable response']);
  const rejected = checkResponse(candidate);
  if (rejected.length > 0) return keepAll(rejected);

  const rates: Record<string, Rate> = {};
  const failures: string[] = [];
  for (const code of currencies) {
    const rate =
      code === 'EUR' ? { rate: 1, updatedAt: candidate.updatedAt } : candidate.rates[code];
    const failure = checkCurrency(code, rate, options);
    if (failure) failures.push(`${code}: ${failure}`);
    const kept = failure ? previous?.rates[code] : rate;
    if (kept) rates[code] = kept;
  }
  if (failures.length > MAX_FAILURES) return keepAll(failures);
  return { rates: { base: 'EUR', updatedAt: candidate.updatedAt, rates }, problems: failures };
}
