import type { Units } from './types';

/** SI unit: metre. */
export const length = {
  // Decimal multiples of the metre: BIPM, SI Brochure, 9th ed., table 7.
  mm: 0.001,
  cm: 0.01,
  m: 1,
  km: 1000,
  // Exact international inch, foot, yard and mile: NIST SP 811 (2008), appendix B.8.
  in: 0.0254,
  ft: 0.3048,
  yd: 0.9144,
  mi: 1609.344,
  // Exact nautical mile: NIST SP 811 (2008), table 9 and appendix B.8.
  nmi: 1852,
} as const satisfies Units;
