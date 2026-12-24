const words = (text: string): string[] => text.trim().split(/\s+/);

/**
 * Published currencies: an ordered allowlist, by audience then by weight of the country.
 * A code that is not here never appears on the site, even if the API returns it.
 */
export const currencies: readonly string[] = words(`
  EUR USD TRY IDR THB RUB IRR XOF INR BAM COP CHF VND UAH SAR MYR GBP CLP UZS SYP CNY BDT AFN
  BRL PKR MXN PEN RSD RON LAK CUP AED CAD NGN ILS TJS AZN KZT TWD MAD KGS UGX MMK ARS PLN KPW
  NOK MZN AMD IQD
  AUD JPY HUF KRW XAF EGP SEK ZAR HKD PHP DZD SGD CZK DKK QAR NZD
`);

/** Most searched pairs with neither the dollar nor the euro. Each one gets a page both ways. */
const regionalPairs = words(`
  IDR-SAR IRR-TRY IDR-MYR LAK-THB BAM-CHF SYP-TRY MYR-THB IDR-TWD IRR-UAH MMK-THB AFN-TRY
  RUB-UZS CNY-THB RUB-UAH BAM-RSD RUB-TJS HKD-IDR AMD-RUB BDT-INR THB-VND IDR-IRR RUB-XOF
  AED-IDR NOK-THB KRW-THB KGS-UZS RUB-THB IDR-IQD TRY-UZS AZN-RUB KPW-TRY IDR-TRY MZN-ZAR
  KZT-RUB AED-RUB JPY-THB INR-SAR RON-XOF INR-MYR IDR-SGD RUB-TRY BAM-CAD CNY-IDR IQD-TRY
  TWD-VND IDR-RUB CNY-VND AFN-IRR NGN-XOF HUF-UAH IDR-SYP BDT-IRR HUF-XOF BAM-NOK KZT-UZS
  RSD-RUB IDR-KPW EGP-IDR THB-TRY PLN-RUB BAM-TRY BRL-CHF
`);

/** No minor unit in everyday use, so amounts have no decimals. Checked against CLDR in the tests. */
export const zeroDecimals: ReadonlySet<string> = new Set(
  words('AFN CLP COP HUF IDR IQD IRR JPY KPW KRW LAK MMK SYP UGX VND XAF XOF'),
);

/** The official rate can be far from the rate people really get: the page says so. */
export const officialRateOnly: ReadonlySet<string> = new Set(words('IRR SYP CUP KPW MMK'));

/** Reference currencies of the table on each currency page. One more than shown, to skip itself. */
export const majorCurrencies: readonly string[] = words(
  'USD EUR GBP JPY CHF CNY CAD AUD INR SAR BRL',
);

export type Pair = readonly [from: string, to: string];

const split = (pair: string): Pair => {
  const [from = '', to = ''] = pair.split('-');
  return [from, to];
};

/** Pairs with their own page, in one direction: every currency against USD and EUR, then regional. */
export const currencyPairs: readonly Pair[] = [
  ['EUR', 'USD'],
  ...['EUR', 'USD'].flatMap((base) =>
    currencies.filter((code) => code !== 'EUR' && code !== 'USD').map((code): Pair => [base, code]),
  ),
  ...regionalPairs.map(split),
];

/** The same pairs in both directions: one page each. */
export const directedCurrencyPairs: readonly Pair[] = currencyPairs.flatMap(
  ([from, to]): Pair[] => [
    [from, to],
    [to, from],
  ],
);
