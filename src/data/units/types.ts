/**
 * How to go from a unit to the SI unit of its category: `si = (value + offset) * factor`.
 * A plain number is a factor without offset.
 */
export type Scale = number | readonly [factor: number, offset: number];
export type Units = Readonly<Record<string, Scale>>;
