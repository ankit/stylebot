import {
  getPrimaryFontFamily,
  getTokenAtCaret,
  unquoteFamily,
} from './font-family';

describe('getTokenAtCaret', () => {
  it('returns the whole value when there are no commas', () => {
    expect(getTokenAtCaret('Lora', 2)).toEqual({
      start: 0,
      end: 4,
      value: 'Lora',
    });
  });

  it('finds the segment containing the caret', () => {
    const text = '"Playfair Display", Georgia, serif';

    expect(getTokenAtCaret(text, 24)).toEqual({
      start: 19,
      end: 27,
      value: 'Georgia',
    });
  });

  it('strips quotes and whitespace from the value', () => {
    expect(getTokenAtCaret('"Playfair Display", serif', 5).value).toBe(
      'Playfair Display'
    );
  });

  it('treats the text after a trailing comma as an empty token', () => {
    expect(getTokenAtCaret('Lora, ', 6)).toEqual({
      start: 5,
      end: 6,
      value: '',
    });
  });

  it('clamps the caret to the text bounds', () => {
    expect(getTokenAtCaret('Lora, serif', 99).value).toBe('serif');
  });
});

describe('unquoteFamily', () => {
  it('strips surrounding quotes only', () => {
    expect(unquoteFamily('"Fira Code"')).toBe('Fira Code');
    expect(unquoteFamily("'Lora'")).toBe('Lora');
    expect(unquoteFamily('Inter')).toBe('Inter');
  });
});

describe('getPrimaryFontFamily', () => {
  it('returns a single family unchanged', () => {
    expect(getPrimaryFontFamily('Muli')).toBe('Muli');
  });

  it('returns the first family of a stack, unquoted', () => {
    expect(getPrimaryFontFamily('"Playfair Display", Georgia, serif')).toBe(
      'Playfair Display'
    );
    expect(getPrimaryFontFamily("'Lora' , serif")).toBe('Lora');
  });

  it('returns an empty string for an empty value', () => {
    expect(getPrimaryFontFamily('   ')).toBe('');
  });
});
