/**
 * Number display and input, shared by the build and the browser.
 *
 * Browsers do not all know our 48 languages (Chrome has no Welsh or Maltese), so the page carries
 * the few signs its language needs, read from Intl at build time.
 */
export interface NumberStyle {
  decimal: string;
  group: string;
  minus: string;
  /** The digit zero: "0", or "۰" in Persian. */
  zero: string;
  /** Size of the groups after the first one: 2 in Hindi, 3 elsewhere. */
  secondary: number;
  /** Digits needed before the first separator: 2 in Spanish or Polish (1234 but 12.345). */
  minimum: number;
}

/** Compact form, for an HTML attribute. */
export const packStyle = (style: NumberStyle): string =>
  [style.decimal, style.group, style.minus, style.zero, style.secondary, style.minimum].join('|');

export const unpackStyle = (text: string): NumberStyle => {
  const [decimal = '.', group = ',', minus = '-', zero = '0', secondary, minimum] = text.split('|');
  return { decimal, group, minus, zero, secondary: Number(secondary), minimum: Number(minimum) };
};

const localDigits = (text: string, zero: string): string =>
  text.replace(/\d/g, (digit) => String.fromCodePoint((zero.codePointAt(0) ?? 48) + Number(digit)));

/**
 * Rounds half away from zero on the decimal writing of the number, as people do by hand:
 * 1.005 gives 1.01, although its binary value is slightly below. 15 digits also hide the noise
 * of binary computations.
 */
export function round(value: number, decimals: number): number {
  const shift = (x: number, by: number): number => {
    const [digits, exponent] = x.toExponential(14).split('e');
    return Number(`${digits}e${Number(exponent) + by}`);
  };
  return Math.sign(value) * shift(Math.round(shift(Math.abs(value), decimals)), -decimals);
}

/** Position of the first digit: 3 for 1234, -2 for 0.012. 15 digits, to ignore the binary noise. */
const magnitude = (value: number): number => Number(value.toExponential(14).split('e')[1]);

/** Writes a number with at most `most` decimals, and at least `least`. */
export function formatNumber(value: number, style: NumberStyle, most: number, least = 0): string {
  const rounded = round(value, most);
  // Beyond 15 digits, toFixed would show the binary noise: 10.763909999999999 for 10.76391.
  const shown = Math.min(Math.max(14 - magnitude(rounded), 0), most);
  let [integer = '0', fraction = ''] = Math.abs(rounded).toFixed(shown).split('.');
  fraction = fraction.replace(/0+$/, '').padEnd(least, '0');
  if (integer.length >= 3 + style.minimum) {
    let groups = integer.slice(-3);
    for (let end = integer.length - 3; end > 0; end -= style.secondary) {
      groups = integer.slice(Math.max(end - style.secondary, 0), end) + style.group + groups;
    }
    integer = groups;
  }
  return (
    (rounded < 0 ? style.minus : '') +
    localDigits(integer, style.zero) +
    (fraction && style.decimal + localDigits(fraction, style.zero))
  );
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Very small and very large numbers are written with a power of ten. */
function formatScientific(value: number, style: NumberStyle): string {
  // Rounded first: 9.9999999 × 10⁻¹² is 1 × 10⁻¹¹, not 10 × 10⁻¹².
  const [digits, exponent] = value.toExponential(6).split('e');
  const power = String(Number(exponent))
    .replace('-', '⁻')
    .replace(/\d/g, (digit) => SUPERSCRIPT.charAt(Number(digit)));
  return `${formatNumber(Number(digits), style, 6)} × 10${power}`;
}

/**
 * Shows `digits` significant digits, but never fewer than `least` decimals. A measure drops its
 * trailing zeros; money keeps `least` decimals.
 */
function formatSignificant(
  value: number,
  style: NumberStyle,
  digits: number,
  least: number,
  keepZeros: boolean,
): string {
  const position = magnitude(value);
  if (value !== 0 && (position < -9 || position > 14)) return formatScientific(value, style);
  const decimals = Math.max(digits - 1 - position, least);
  return formatNumber(value, style, decimals, keepZeros ? least : 0);
}

/** Standing still is an infinite pace: the only way to get a result that is not finite. */
export const formatMeasure = (value: number, style: NumberStyle): string =>
  Math.abs(value) === Number.POSITIVE_INFINITY ? '∞' : formatSignificant(value, style, 7, 2, false);

/** Minutes and seconds, as runners write a pace: 5.5 gives "5:30". */
export function formatPace(value: number, style: NumberStyle): string {
  const seconds = round(Math.abs(value) * 60, 0);
  // Less than a second, or too long to mean anything.
  if (!(seconds > 0 && seconds < 1e12)) return formatMeasure(value, style);
  const rest = localDigits(String(seconds % 60).padStart(2, '0'), style.zero);
  return `${value < 0 ? style.minus : ''}${formatNumber(Math.floor(seconds / 60), style, 0)}:${rest}`;
}

/**
 * `decimals`: minor unit of the currency. Small amounts get more digits, to stay useful: always
 * three of them, and six below one unit or when `precise`.
 */
export const formatMoney = (
  value: number,
  decimals: number,
  style: NumberStyle,
  precise = false,
): string =>
  formatSignificant(value, style, precise || Math.abs(value) < 1 ? 6 : 3, decimals, true);

/** Rate for one unit of currency. */
export const formatRate = (value: number, style: NumberStyle): string =>
  formatSignificant(value, style, 6, 0, false);

/** First digit of each set of digits accepted in the field: Arabic, Persian, Devanagari, Thai. */
const ZEROS = [0x660, 0x6f0, 0x966, 0xe50];

/**
 * Reads what people type: comma or point, with or without spaces or thousands separators, in
 * several sets of digits. "5:30" is 5.5, whatever the unit: the value stays when the units are
 * swapped. Gives undefined if it is not a number.
 */
export function parseNumber(text: string, style: NumberStyle): number | undefined {
  let clean = text
    .replace(/[٠-٩۰-۹०-९๐-๙]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code - (ZEROS.findLast((zero) => zero <= code) ?? code));
    })
    .replace(/[\s'’٬\u200e\u200f\u061c]/g, '')
    .replace(/٫/g, '.')
    .replace(/^[−‐–]/, '-');

  const [, minutes, seconds] = /^(\d.*):([0-5]\d)$/.exec(clean) ?? [];
  if (minutes) {
    const whole = parseNumber(minutes, style) ?? Number.NaN;
    return Number.isInteger(whole) ? whole + Number(seconds) / 60 : undefined;
  }

  const separators = clean.replace(/[^.,]/g, '');
  const last = separators.at(-1);
  if (last) {
    const single = separators.length === 1;
    const mixed = separators.includes('.') && separators.includes(',');
    // One separator is a decimal sign, unless it is the thousands separator of the language,
    // placed as one: "1.234" is 1234 in German but 1.234 in English.
    const thousands = single
      ? last === style.group && /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(clean)
      : !mixed;
    if (thousands) clean = clean.replace(/[.,]/g, '');
    else {
      const position = clean.lastIndexOf(last);
      const integer = clean.slice(0, position).replace(/[.,]/g, '');
      // The decimal sign can appear only once: "1.2,3.4" is not a number.
      if (mixed && clean.slice(0, position).includes(last)) return undefined;
      clean = `${integer}.${clean.slice(position + 1)}`;
    }
  }
  return /^-?(?:\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : undefined;
}
