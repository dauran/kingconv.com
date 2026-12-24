export interface Locale {
  /** Segment of the URL: BCP 47 in lower case. */
  code: string;
  /** Value of `lang` and `hreflang`, with the standard case. */
  tag: string;
  /** Name of the language, in the language. */
  name: string;
  /** Folder of the CLDR data. */
  cldr: string;
  dir?: 'rtl';
  /** Locale given to Intl for numbers and dates, when it is not `tag`. */
  format?: string;
  /** Currency shown first on the home page: the most useful one for the readers of the language. */
  currency?: string;
  /** Only published languages are built. check-i18n refuses one that is not fully reviewed. */
  published: boolean;
}

/**
 * Launch languages, in publication order. Variants: neutral Spanish, Brazilian Portuguese, Serbian
 * in Latin script, Traditional Chinese of Taiwan. Arabic uses Western digits, as browsers do.
 */
export const locales: readonly Locale[] = [
  // Wave 1.
  { code: 'en', tag: 'en', name: 'English', cldr: 'en', published: true },
  { code: 'fr', tag: 'fr', name: 'Français', cldr: 'fr', published: false },
  { code: 'es', tag: 'es', name: 'Español', cldr: 'es', published: false },
  { code: 'tr', tag: 'tr', name: 'Türkçe', cldr: 'tr', currency: 'TRY', published: false },
  { code: 'ru', tag: 'ru', name: 'Русский', cldr: 'ru', currency: 'RUB', published: false },
  {
    code: 'id',
    tag: 'id',
    name: 'Bahasa Indonesia',
    cldr: 'id',
    currency: 'IDR',
    published: false,
  },
  // Wave 2.
  { code: 'th', tag: 'th', name: 'ไทย', cldr: 'th', currency: 'THB', published: false },
  {
    code: 'sr',
    tag: 'sr-Latn',
    name: 'Srpski',
    cldr: 'sr-Latn',
    currency: 'RSD',
    published: false,
  },
  { code: 'pt', tag: 'pt', name: 'Português', cldr: 'pt', currency: 'BRL', published: false },
  { code: 'hr', tag: 'hr', name: 'Hrvatski', cldr: 'hr', published: false },
  { code: 'vi', tag: 'vi', name: 'Tiếng Việt', cldr: 'vi', currency: 'VND', published: false },
  { code: 'uk', tag: 'uk', name: 'Українська', cldr: 'uk', currency: 'UAH', published: false },
  { code: 'ro', tag: 'ro', name: 'Română', cldr: 'ro', currency: 'RON', published: false },
  { code: 'bg', tag: 'bg', name: 'Български', cldr: 'bg', published: false },
  { code: 'el', tag: 'el', name: 'Ελληνικά', cldr: 'el', published: false },
  { code: 'it', tag: 'it', name: 'Italiano', cldr: 'it', published: false },
  { code: 'de', tag: 'de', name: 'Deutsch', cldr: 'de', published: false },
  {
    code: 'ar',
    tag: 'ar',
    name: 'العربية',
    cldr: 'ar',
    dir: 'rtl',
    format: 'ar-u-nu-latn',
    currency: 'SAR',
    published: false,
  },
  // Wave 3.
  { code: 'hu', tag: 'hu', name: 'Magyar', cldr: 'hu', currency: 'HUF', published: false },
  { code: 'pl', tag: 'pl', name: 'Polski', cldr: 'pl', currency: 'PLN', published: false },
  { code: 'ja', tag: 'ja', name: '日本語', cldr: 'ja', currency: 'JPY', published: false },
  {
    code: 'zh-hans',
    tag: 'zh-Hans',
    name: '简体中文',
    cldr: 'zh-Hans',
    currency: 'CNY',
    published: false,
  },
  {
    code: 'zh-hant',
    tag: 'zh-Hant',
    name: '繁體中文',
    cldr: 'zh-Hant',
    currency: 'TWD',
    published: false,
  },
  { code: 'nl', tag: 'nl', name: 'Nederlands', cldr: 'nl', published: false },
  { code: 'cs', tag: 'cs', name: 'Čeština', cldr: 'cs', currency: 'CZK', published: false },
  { code: 'af', tag: 'af', name: 'Afrikaans', cldr: 'af', currency: 'ZAR', published: false },
  { code: 'be', tag: 'be', name: 'Беларуская', cldr: 'be', published: false },
  { code: 'ca', tag: 'ca', name: 'Català', cldr: 'ca', published: false },
  { code: 'cy', tag: 'cy', name: 'Cymraeg', cldr: 'cy', currency: 'GBP', published: false },
  { code: 'da', tag: 'da', name: 'Dansk', cldr: 'da', currency: 'DKK', published: false },
  { code: 'et', tag: 'et', name: 'Eesti', cldr: 'et', published: false },
  {
    code: 'fa',
    tag: 'fa',
    name: 'فارسی',
    cldr: 'fa',
    dir: 'rtl',
    currency: 'IRR',
    published: false,
  },
  { code: 'fi', tag: 'fi', name: 'Suomi', cldr: 'fi', published: false },
  { code: 'fil', tag: 'fil', name: 'Filipino', cldr: 'fil', currency: 'PHP', published: false },
  { code: 'ga', tag: 'ga', name: 'Gaeilge', cldr: 'ga', published: false },
  { code: 'hi', tag: 'hi', name: 'हिन्दी', cldr: 'hi', currency: 'INR', published: false },
  { code: 'is', tag: 'is', name: 'Íslenska', cldr: 'is', published: false },
  { code: 'lt', tag: 'lt', name: 'Lietuvių', cldr: 'lt', published: false },
  { code: 'lv', tag: 'lv', name: 'Latviešu', cldr: 'lv', published: false },
  { code: 'mk', tag: 'mk', name: 'Македонски', cldr: 'mk', published: false },
  { code: 'ms', tag: 'ms', name: 'Bahasa Melayu', cldr: 'ms', currency: 'MYR', published: false },
  { code: 'mt', tag: 'mt', name: 'Malti', cldr: 'mt', published: false },
  { code: 'nb', tag: 'nb', name: 'Norsk bokmål', cldr: 'nb', currency: 'NOK', published: false },
  { code: 'sk', tag: 'sk', name: 'Slovenčina', cldr: 'sk', published: false },
  { code: 'sl', tag: 'sl', name: 'Slovenščina', cldr: 'sl', published: false },
  { code: 'sq', tag: 'sq', name: 'Shqip', cldr: 'sq', published: false },
  { code: 'sv', tag: 'sv', name: 'Svenska', cldr: 'sv', currency: 'SEK', published: false },
  { code: 'sw', tag: 'sw', name: 'Kiswahili', cldr: 'sw', published: false },
];

export const publishedLocales: readonly Locale[] = locales.filter(({ published }) => published);
