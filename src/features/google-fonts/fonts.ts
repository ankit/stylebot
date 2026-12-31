import { googleWebFontExists } from '@stylebot/css';

let pending: Promise<Array<string>> | null = null;

/**
 * Loads the bundled Google Fonts names, most popular first. The list is
 * used only to preserve Google's canonical spelling when importing a font.
 */
const loadGoogleFonts = (): Promise<Array<string>> => {
  if (pending) {
    return pending;
  }

  pending = fetch(chrome.runtime.getURL('google-fonts/fonts.json'))
    .then(response => {
      if (!response.ok) {
        throw new Error('Could not load the bundled Google Fonts list');
      }

      return response.json() as Promise<unknown>;
    })
    .then(fonts =>
      Array.isArray(fonts)
        ? fonts.filter((font): font is string => typeof font === 'string')
        : []
    )
    .catch(() => {
      pending = null;
      return [];
    });

  return pending;
};

/**
 * Returns the canonical Google Fonts family name, or null when the family
 * isn't served by Google Fonts.
 */
export const resolveGoogleFont = async (
  family: string
): Promise<string | null> => {
  const id = family.toLowerCase();
  const bundled = (await loadGoogleFonts()).find(
    name => name.toLowerCase() === id
  );

  if (bundled) {
    return bundled;
  }

  return (await googleWebFontExists(family)) ? family : null;
};
