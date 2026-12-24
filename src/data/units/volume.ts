import type { Units } from './types';

/** SI unit: cubic metre. */
export const volume = {
  // 1 L = 1 dm³: BIPM, SI Brochure, 9th ed., table 8.
  ml: 0.000001,
  cl: 0.00001,
  l: 0.001,
  m3: 1,
  // Exact cubes of the international inch and foot: NIST SP 811 (2008), appendix B.8.
  in3: 0.000016387064,
  ft3: 0.028316846592,
  // US customary units, all exact fractions of the US gallon of 231 in³:
  // NIST Handbook 44, appendix C, and NIST SP 811 (2008), appendix B.8.
  ustsp: 0.00000492892159375,
  ustbsp: 0.00001478676478125,
  usfloz: 0.0000295735295625,
  uscup: 0.0002365882365,
  uspt: 0.000473176473,
  usqt: 0.000946352946,
  usgal: 0.003785411784,
  // Imperial units, exact fractions of the gallon of 4.54609 L:
  // NIST SP 811 (2008), appendix B.8 (gallon [Canadian and U.K. (Imperial)]).
  impfloz: 0.0000284130625,
  imppt: 0.00056826125,
  impgal: 0.00454609,
} as const satisfies Units;
