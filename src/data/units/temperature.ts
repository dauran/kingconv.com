import type { Units } from './types';

/** SI unit: kelvin. */
export const temperature = {
  // T/K = t/°C + 273.15: BIPM, SI Brochure, 9th ed., section 2.3.1.
  c: [1, 273.15],
  // T/K = (t/°F + 459.67) / 1.8: NIST SP 811 (2008), appendix B.8.
  f: [5 / 9, 459.67],
  k: 1,
  // T/K = (T/°R) / 1.8: NIST SP 811 (2008), appendix B.8.
  r: 5 / 9,
} as const satisfies Units;
