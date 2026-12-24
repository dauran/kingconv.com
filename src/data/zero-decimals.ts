/**
 * Currencies with no minor unit in everyday use, so amounts have no decimals. Checked against CLDR
 * in the tests. On its own because it is sent to the browser, unlike the lists of currencies.
 */
export const zeroDecimals: ReadonlySet<string> = new Set(
  'AFN CLP COP HUF IDR IQD IRR JPY KPW KRW LAK MMK SYP UGX VND XAF XOF'.split(' '),
);
