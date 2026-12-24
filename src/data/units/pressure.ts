import type { Units } from './types';

// Standard acceleration of gravity, exact: NIST SP 811 (2008), appendix B.8.
const STANDARD_GRAVITY = 9.80665;

/** SI unit: pascal. */
export const pressure = {
  // Decimal multiples of the pascal: BIPM, SI Brochure, 9th ed., tables 4 and 7.
  pa: 1,
  hpa: 100,
  kpa: 1000,
  // 1 bar = 0.1 MPa and standard atmosphere, exact: NIST SP 811 (2008), appendix B.8.
  bar: 100_000,
  atm: 101_325,
  // Pound-force per square inch, from the exact pound and inch: NIST SP 811 (2008), appendix B.8.
  psi: (0.45359237 * STANDARD_GRAVITY) / 0.0254 ** 2,
  // Conventional millimetre and inch of mercury, density 13 595.1 kg/m³:
  // NIST SP 811 (2008), appendix B.8.
  mmhg: 13_595.1 * STANDARD_GRAVITY * 0.001,
  inhg: 13_595.1 * STANDARD_GRAVITY * 0.0254,
} as const satisfies Units;
