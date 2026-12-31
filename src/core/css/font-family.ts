export type FontValueToken = {
  start: number;
  end: number;
  value: string;
};

/**
 * Strips the quotes around a family name: `"Fira Code"` gives `Fira Code`.
 */
export const unquoteFamily = (family: string): string =>
  family.replace(/^["']|["']$/g, '');

/**
 * Finds the comma-separated segment of a font-family value that contains the
 * caret. `start`/`end` bound the raw segment (commas excluded); `value` is
 * the family name inside it, trimmed and unquoted.
 */
export const getTokenAtCaret = (
  text: string,
  caretIndex: number
): FontValueToken => {
  const caret = Math.max(0, Math.min(caretIndex, text.length));
  const start = text.lastIndexOf(',', caret - 1) + 1;
  const nextComma = text.indexOf(',', caret);
  const end = nextComma === -1 ? text.length : nextComma;

  return { start, end, value: unquoteFamily(text.slice(start, end).trim()) };
};

/**
 * The first family of a font-family value, trimmed and unquoted:
 * `"Playfair Display", serif` gives `Playfair Display`.
 */
export const getPrimaryFontFamily = (value: string): string =>
  getTokenAtCaret(value, 0).value;

/**
 * Whether a declaration names a font: `font-family`, or a custom property
 * holding one (GitHub's `--fontStack-sansSerif`), which is how a font change
 * reaches components that set their own.
 */
export const isFontFamilyProperty = (property: string): boolean =>
  property === 'font-family' ||
  (property.startsWith('--') && /font|family|typeface/i.test(property));
