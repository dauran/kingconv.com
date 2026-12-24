/** A unit that counts the other way round, like a pace, which is a time per distance. */
export interface Inverse {
  readonly per: number;
}
/**
 * How to go from a unit to the SI unit of its category: `si = (value + offset) * factor`.
 * A plain number is a factor without offset. An inverse unit has none: `si = per / value`.
 */
export type Scale = number | readonly [factor: number, offset: number] | Inverse;
export type Units = Readonly<Record<string, Scale>>;
