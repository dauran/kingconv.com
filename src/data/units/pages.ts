/** What the pages show for each category. Build time only: nothing here is sent to the browser. */

export interface UnitPair {
  from: string;
  to: string;
  /** Common values of `from`, then of `to` for the reverse page. Default: 1 to 1000. */
  values?: readonly [readonly number[], readonly number[]];
  /** Value of the worked example, both ways. Default: 25. */
  example?: readonly [number, number];
}

export interface CategoryPages {
  /** Units of the table are given in this unit. */
  reference: string;
  pairs: readonly UnitPair[];
}

export const DEFAULT_VALUES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] as const;
export const DEFAULT_EXAMPLE = 25;

const roadSpeeds = [10, 20, 30, 50, 70, 80, 100, 110, 130, 200];
const milesPerHour = [10, 20, 25, 30, 40, 50, 60, 70, 80, 100];
const knots = [5, 10, 15, 20, 25, 30, 35, 50, 64, 100];
const runningSpeeds = [5, 6, 8, 9, 10, 11, 12, 14, 16, 20];
const paces = [3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 10];

const celsius = [-40, -18, 0, 10, 20, 25, 30, 37, 40, 100];
const fahrenheit = [-40, 0, 32, 50, 68, 77, 86, 98.6, 104, 212];
const kelvin = [0, 77, 200, 250, 273.15, 293.15, 298.15, 310.15, 373.15, 1000];

export const categoryPages: Readonly<Record<string, CategoryPages>> = {
  length: {
    reference: 'm',
    pairs: [
      { from: 'km', to: 'mi' },
      { from: 'm', to: 'ft' },
      { from: 'cm', to: 'in' },
      { from: 'm', to: 'yd' },
      { from: 'mm', to: 'in' },
      { from: 'km', to: 'nmi' },
      {
        from: 'cm',
        to: 'ft',
        values: [
          [10, 30, 50, 100, 150, 160, 170, 180, 190, 200],
          [1, 2, 3, 4, 5, 5.5, 6, 6.5, 7, 10],
        ],
        example: [175, 5.75],
      },
      { from: 'ft', to: 'in' },
    ],
  },
  area: {
    reference: 'm2',
    pairs: [
      { from: 'm2', to: 'ft2' },
      { from: 'ha', to: 'ac' },
      { from: 'km2', to: 'mi2' },
      { from: 'm2', to: 'ha' },
    ],
  },
  volume: {
    reference: 'l',
    pairs: [
      { from: 'l', to: 'usgal' },
      { from: 'l', to: 'impgal' },
      { from: 'ml', to: 'usfloz' },
      { from: 'ml', to: 'uscup' },
      { from: 'm3', to: 'l' },
    ],
  },
  mass: {
    reference: 'kg',
    pairs: [
      { from: 'kg', to: 'lb' },
      { from: 'g', to: 'oz' },
      { from: 'kg', to: 'st' },
      { from: 't', to: 'uston' },
    ],
  },
  temperature: {
    reference: 'k',
    pairs: [
      { from: 'c', to: 'f', values: [celsius, fahrenheit], example: [37, 98.6] },
      { from: 'c', to: 'k', values: [celsius, kelvin], example: [20, 300] },
      { from: 'f', to: 'k', values: [fahrenheit, kelvin], example: [68, 300] },
    ],
  },
  speed: {
    reference: 'ms',
    pairs: [
      { from: 'kmh', to: 'mph', values: [roadSpeeds, milesPerHour], example: [90, 65] },
      { from: 'kmh', to: 'kn', values: [roadSpeeds, knots], example: [90, 12] },
      { from: 'ms', to: 'kmh', values: [DEFAULT_VALUES, roadSpeeds], example: [15, 90] },
      { from: 'kmh', to: 'minkm', values: [runningSpeeds, paces], example: [8, 7.5] },
    ],
  },
  pressure: {
    reference: 'pa',
    pairs: [
      {
        from: 'bar',
        to: 'psi',
        values: [
          [0.5, 1, 1.5, 2, 2.2, 2.5, 3, 5, 8, 10],
          [5, 10, 20, 28, 30, 32, 35, 40, 50, 100],
        ],
        example: [2.4, 33],
      },
      {
        from: 'hpa',
        to: 'mmhg',
        values: [
          [950, 970, 980, 990, 1000, 1010, 1013.25, 1020, 1030, 1050],
          [60, 80, 90, 100, 120, 140, 740, 750, 760, 780],
        ],
        example: [1015, 130],
      },
      { from: 'bar', to: 'atm' },
    ],
  },
};

/** The same pairs, one entry per page. */
export interface DirectedPair {
  category: string;
  from: string;
  to: string;
  values: readonly number[];
  example: number;
}

export const directedPairs: readonly DirectedPair[] = Object.entries(categoryPages).flatMap(
  ([category, { pairs }]) =>
    pairs.flatMap(({ from, to, values, example }) => [
      {
        category,
        from,
        to,
        values: values?.[0] ?? DEFAULT_VALUES,
        example: example?.[0] ?? DEFAULT_EXAMPLE,
      },
      {
        category,
        from: to,
        to: from,
        values: values?.[1] ?? DEFAULT_VALUES,
        example: example?.[1] ?? DEFAULT_EXAMPLE,
      },
    ]),
);

/** Values offered as buttons. Everyone walks at 5 km/h: speeds always start low enough. */
export const quickValues = ({ category, values }: DirectedPair): readonly number[] => {
  const first = values.slice(0, 7);
  return category === 'speed' && !values.includes(5) ? [5, ...first] : first;
};

/** Values offered for a force of the wind, which stops at 12. */
export const FORCES = [1, 2, 4, 6, 8, 10, 12] as const;

/** Values offered as buttons when a unit is picked in a list, whatever the page. */
export const usualValues = (unit: string): readonly number[] => {
  const pair = directedPairs.find(({ from }) => from === unit);
  if (pair) return quickValues(pair);
  return unit === 'bft' ? FORCES : DEFAULT_VALUES.slice(0, 7);
};

/** Every category page, in display order. */
export const categories: readonly string[] = [
  'currency',
  'length',
  'mass',
  'temperature',
  'volume',
  'area',
  'speed',
  'pressure',
  'wind-force',
];
