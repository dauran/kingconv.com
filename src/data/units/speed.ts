import type { Units } from './types';

/** SI unit: metre per second. */
export const speed = {
  ms: 1,
  // 1000 m in 3600 s: BIPM, SI Brochure, 9th ed., tables 7 and 8.
  kmh: 1000 / 3600,
  // Pace of runners, 1000 m in as many times 60 s: BIPM, SI Brochure, 9th ed., tables 7 and 8.
  minkm: { per: 1000 / 60 },
  // Exact, from the international mile: NIST SP 811 (2008), appendix B.8.
  mph: 0.44704,
  // One nautical mile (1852 m) per hour: NIST SP 811 (2008), appendix B.8.
  kn: 1852 / 3600,
  // Exact, from the international foot: NIST SP 811 (2008), appendix B.8.
  fts: 0.3048,
} as const satisfies Units;
