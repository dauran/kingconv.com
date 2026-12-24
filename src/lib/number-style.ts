import type { NumberStyle } from './number';

/** Reads the signs of a language from Intl. Build time only. */
export function numberStyle(locale: string): NumberStyle {
  if (Intl.NumberFormat.supportedLocalesOf(locale).length === 0) {
    throw new Error(`Intl does not know "${locale}"`);
  }
  const format = new Intl.NumberFormat(locale);
  const parts = format.formatToParts(-1_234_567_891.5);
  const value = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  const groups = parts.filter((part) => part.type === 'integer').map((part) => part.value);
  return {
    decimal: value('decimal'),
    group: value('group'),
    minus: value('minusSign').replace(/[\u200e\u200f\u061c]/g, ''),
    zero: format.format(0),
    secondary: groups.at(-2)?.length ?? 3,
    minimum: format.formatToParts(1234).some((part) => part.type === 'group') ? 1 : 2,
  };
}
