/**
 * No minor unit in everyday use, so amounts have no decimals. Checked against CLDR in the tests.
 * Apart from the other lists: the browser needs this one only.
 */
export const zeroDecimals: ReadonlySet<string> = new Set(
  'AFN CLP COP HUF IDR IQD IRR JPY KPW KRW LAK MMK SYP UGX VND XAF XOF'.split(' '),
);
