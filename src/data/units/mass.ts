import type { Units } from './types';

/** SI unit: kilogram. */
export const mass = {
  // Decimal multiples of the gram: BIPM, SI Brochure, 9th ed., table 7.
  mg: 0.000001,
  g: 0.001,
  kg: 1,
  // 1 t = 10^3 kg: BIPM, SI Brochure, 9th ed., table 8.
  t: 1000,
  // Exact avoirdupois pound, and its exact fractions and multiples (1/16, 14, 2000 and 2240 lb):
  // NIST SP 811 (2008), appendix B.8, and NIST Handbook 44, appendix C.
  oz: 0.028349523125,
  lb: 0.45359237,
  st: 6.35029318,
  uston: 907.18474,
  impton: 1016.0469088,
} as const satisfies Units;
