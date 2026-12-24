export interface Rate {
  /** Units of this currency for 1 EUR. */
  rate: number;
  /** Real date of the rate, ISO 8601 in UTC. */
  updatedAt: string;
}

/** The API contract, described in docs/rates-api.md. */
export interface Rates {
  base: string;
  updatedAt: string;
  rates: Record<string, Rate>;
}
