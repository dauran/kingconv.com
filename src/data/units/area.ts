import type { Units } from './types';

/** SI unit: square metre. */
export const area = {
  // Squares of decimal multiples of the metre: BIPM, SI Brochure, 9th ed., table 7.
  cm2: 0.0001,
  m2: 1,
  // 1 ha = 10^4 m²: BIPM, SI Brochure, 9th ed., table 8.
  ha: 10_000,
  km2: 1_000_000,
  // Exact squares of the international inch, foot and yard: NIST SP 811 (2008), appendix B.8.
  in2: 0.00064516,
  ft2: 0.09290304,
  yd2: 0.83612736,
  // International acre, 43 560 ft²: NIST SP 811 (2008), appendix B.6, and the withdrawal of the
  // US survey foot on 31 December 2022 (Federal Register, 85 FR 62698).
  ac: 4046.8564224,
  // Exact square of the international mile: NIST SP 811 (2008), appendix B.8.
  mi2: 2_589_988.110336,
} as const satisfies Units;
