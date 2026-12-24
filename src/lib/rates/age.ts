import type { Rates } from './types';

/** Past this age, the site shows "rate unavailable" instead of a number. */
export const MAX_SHOWN_AGE_DAYS = 14;

const DAY = 86_400_000;

export const ageInDays = (date: string, now: number): number => (now - Date.parse(date)) / DAY;

export interface CrossRate {
  rate: number;
  /** The older of the two dates: a pair is only as fresh as its oldest rate. */
  updatedAt: string;
}

/** Units of `to` for 1 `from`, or undefined if a rate is missing or too old to be shown. */
export function crossRate(
  { rates }: Rates,
  from: string,
  to: string,
  now: number,
): CrossRate | undefined {
  const a = rates[from];
  const b = rates[to];
  if (!a || !b) return undefined;
  const updatedAt = Date.parse(a.updatedAt) < Date.parse(b.updatedAt) ? a.updatedAt : b.updatedAt;
  // Written so that an unreadable date counts as too old.
  if (!(ageInDays(updatedAt, now) <= MAX_SHOWN_AGE_DAYS)) return undefined;
  return { rate: b.rate / a.rate, updatedAt };
}
