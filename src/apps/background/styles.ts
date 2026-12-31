import * as postcss from 'postcss';

import { getCurrentTimestamp } from '@stylebot/utils';
import {
  COMPILED_STYLES_KEY,
  STYLES_KEY,
  STYLES_METADATA_KEY,
  getStylesForPage,
  isCompiledStylesCurrent,
  hasAnyCss,
  listProfiles,
  setProfileCss,
  addProfile,
  activateProfile,
  renameProfile as renameStyleProfile,
  removeProfile,
  expandProfiles,
  setProfileOption,
  pruneProfileOptions,
} from '@stylebot/saved-styles';

import type {
  CompiledStyles,
  StyleMap,
  StyleWithoutUrl,
  ApplyStylesToTab,
} from '@stylebot/types';

import { parseStyleOptions } from '@stylebot/css';

import { compileStyles } from './compiled-styles';

export { getStylesForPage } from '@stylebot/saved-styles';

/**
 * Pushes the current styles to every open tab.
 */
export const applyStylesToAllTabs = async (): Promise<void> => {
  const allStyles = await getAll();
  const tabs = await chrome.tabs.query({});

  await Promise.all(
    tabs.map(async tab => {
      if (tab?.url && tab.id !== undefined) {
        const { styles, defaultStyle } = getStylesForPage(tab.url, allStyles);

        const message: ApplyStylesToTab = {
          name: 'ApplyStylesToTab',
          defaultStyle,
          styles,
        };

        try {
          await chrome.tabs.sendMessage(tab.id, message);
        } catch {
          // Tabs without a receiving content script (e.g. browser pages) are
          // expected and must not turn a style change into an unhandled error.
        }
      }
    })
  );
};

/**
 * Reads the full style map from storage, defaulting to an empty map.
 */
export const getAll = async (): Promise<StyleMap> => {
  const items = await chrome.storage.local.get(STYLES_KEY);
  return items[STYLES_KEY] || {};
};

/**
 * Reads the stored style for a single url.
 */
export const get = async (url: string): Promise<StyleWithoutUrl> => {
  const styles = await getAll();
  return styles[url];
};

type StoredState = {
  styles: StyleMap;
  revision?: string;
  compiled?: CompiledStyles;
};

/**
 * Everything a write needs from storage, in one read: the styles it replaces,
 * their revision, and the compiled copy it can reuse entries from.
 */
const readForWrite = async (): Promise<StoredState> => {
  const items = await chrome.storage.local.get([
    STYLES_KEY,
    STYLES_METADATA_KEY,
    COMPILED_STYLES_KEY,
  ]);

  return {
    styles: items[STYLES_KEY] || {},
    revision: items[STYLES_METADATA_KEY]?.modifiedTime,
    compiled: items[COMPILED_STYLES_KEY],
  };
};

/**
 * Writes the style map and refreshes its compiled copy.
 * `previous` saves a caller's read.
 */
const writeToStorage = async (
  styles: StyleMap,
  { previous }: { previous?: StoredState }
): Promise<string> => {
  const modifiedTime = getCurrentTimestamp();
  const before = previous ?? (await readForWrite());
  const reuse =
    before.compiled &&
    isCompiledStylesCurrent(before.compiled, before.revision ?? '')
      ? { styles: before.styles, compiled: before.compiled.styles }
      : undefined;

  await chrome.storage.local.set({
    [STYLES_KEY]: styles,
    [STYLES_METADATA_KEY]: { modifiedTime },
    [COMPILED_STYLES_KEY]: compileStyles(styles, modifiedTime, reuse),
  });

  return modifiedTime;
};

/**
 * Chains writes so each mutation reads styles only after the prior write
 * finished, preventing concurrent writes (e.g. rapid keystrokes in the code
 * editor) from clobbering each other.
 */
let pendingWrite = Promise.resolve();

/**
 * Queues an operation after prior writes. A failed operation rejects its own
 * promise but does not poison the queue, so later writes can recover.
 */
const enqueueWrite = <T>(write: () => Promise<T>): Promise<T> => {
  const attempt = pendingWrite.catch(() => undefined).then(write);
  pendingWrite = attempt.then(
    () => undefined,
    () => undefined
  );
  return attempt;
};

/**
 * Queues every later write behind `ready`, so none reads styles before it
 * resolves. `ready` must never reject, and must not write through this chain
 * itself, or it would wait on its own write.
 */
export const holdWritesUntil = (ready: Promise<void>): void => {
  pendingWrite = pendingWrite.catch(() => undefined).then(() => ready);
};

/**
 * Replaces the entire style map.
 */
export const setAll = (styles: StyleMap): Promise<void> =>
  enqueueWrite(() => writeToStorage(styles, {}).then());

/**
 * Returns the stored compiled styles, rebuilding them first when they're
 * missing, from an older compiler, or built from other styles than the ones
 * stored now. Runs in the write chain, so no write lands halfway through.
 */
export const ensureCompiledStyles = (): Promise<CompiledStyles> =>
  enqueueWrite(async () => {
    const items = await chrome.storage.local.get([
      STYLES_KEY,
      STYLES_METADATA_KEY,
      COMPILED_STYLES_KEY,
    ]);
    const revision: string = items[STYLES_METADATA_KEY]?.modifiedTime ?? '';
    const stored: CompiledStyles | undefined = items[COMPILED_STYLES_KEY];

    if (stored && isCompiledStylesCurrent(stored, revision)) {
      return stored;
    }

    const compiled = compileStyles(items[STYLES_KEY] || {}, revision);
    await chrome.storage.local.set({ [COMPILED_STYLES_KEY]: compiled });
    return compiled;
  });

/**
 * A style with fields changed and the time stamped as edited now. A new
 * object, so the map the write was computed from is left as it was.
 */
const editStyle = (
  style: StyleWithoutUrl,
  changes: Partial<StyleWithoutUrl>
): StyleWithoutUrl => ({
  ...style,
  ...changes,
  modifiedTime: getCurrentTimestamp(),
});

/**
 * Runs a read-mutate-write against the style map through the pendingWrite
 * chain. `mutate` returns the updated map, or undefined to skip the write.
 */
const update = (
  mutate: (styles: StyleMap) => StyleMap | undefined
): Promise<void> =>
  enqueueWrite(async () => {
    const previous = await readForWrite();
    const styles = mutate({ ...previous.styles });

    if (styles) {
      await writeToStorage(styles, { previous });
    }
  });

/**
 * Applies a change to a url's style, skipping the write when it has none or
 * the change returns it as it is.
 */
const updateStyle = (
  url: string,
  change: (style: StyleWithoutUrl) => StyleWithoutUrl
) =>
  update(styles => {
    const style = styles[url] && change(styles[url]);

    if (!style || style === styles[url]) {
      return undefined;
    }

    styles[url] = editStyle(style, {});
    return styles;
  });

/**
 * Saves a profile's css for a url, the active one unless profileId names
 * another, and removes the style once no profile has css left. Skips the
 * write when profileId no longer exists.
 */
export const set = (
  url: string,
  css: string,
  profileId?: string
): Promise<void> =>
  update(styles => {
    const existing = styles[url] ?? {
      css: '',
      enabled: true,
      modifiedTime: getCurrentTimestamp(),
    };
    const id =
      profileId ?? listProfiles(existing).find(profile => profile.active)?.id;

    if (!listProfiles(existing).some(profile => profile.id === id)) {
      return undefined;
    }

    const style = {
      ...setProfileCss(existing, id as string, css),
      enabled: true,
      modifiedTime: getCurrentTimestamp(),
    };

    if (hasAnyCss(style)) {
      styles[url] = style;
    } else {
      delete styles[url];
    }

    return styles;
  });

/**
 * Enables an existing style for a url. No-op if none exists or it is
 * already enabled.
 */
export const enable = (url: string): Promise<void> =>
  update(styles => {
    if (!styles[url] || styles[url].enabled) {
      return undefined;
    }

    styles[url] = editStyle(styles[url], { enabled: true });
    return styles;
  });

/**
 * Disables an existing style for a url. No-op if none exists or it is
 * already disabled.
 */
export const disable = (url: string): Promise<void> =>
  update(styles => {
    if (!styles[url]?.enabled) {
      return undefined;
    }

    styles[url] = editStyle(styles[url], { enabled: false });
    return styles;
  });

/**
 * Flips the enabled state of a page's default style, deciding from the map
 * the write reads so presses in quick succession each flip it once.
 */
export const toggleForPage = (pageUrl: string): Promise<void> =>
  update(styles => {
    const { defaultStyle } = getStylesForPage(pageUrl, styles);

    if (!defaultStyle) {
      return undefined;
    }

    styles[defaultStyle.url] = editStyle(styles[defaultStyle.url], {
      enabled: !defaultStyle.enabled,
    });
    return styles;
  });

/**
 * Renames a style's url, moving its entry from src to dest.
 */
export const move = (src: string, dest: string): Promise<void> =>
  update(styles => {
    if (!styles[src]) {
      return undefined;
    }

    styles[dest] = editStyle(styles[src], {});
    delete styles[src];

    return styles;
  });

/**
 * Makes a profile the one applied for a url. No-op if the style or the
 * profile does not exist, or it is already active. This device's choice is
 * not treated as a CSS edit.
 */
export const setActiveProfile = (url: string, profileId: string) =>
  update(styles => {
    const style = styles[url] && activateProfile(styles[url], profileId);

    if (!style || style === styles[url]) {
      return undefined;
    }

    styles[url] = style;
    return styles;
  });

/**
 * Sets the value of an option a profile's css declares, unless the css
 * doesn't allow it. Like the applied profile, this is a device-local choice.
 */
export const setStyleOption = (
  url: string,
  profileId: string,
  name: string,
  value: string
) =>
  update(styles => {
    const style = styles[url];
    const profile = style && expandProfiles(style).sheets[profileId];
    const declaration = profile && parseStyleOptions(profile.css)[name];

    if (!declaration?.values.includes(value)) {
      return undefined;
    }

    const updated = setProfileOption(style, profileId, name, value);

    if (updated === style) {
      return undefined;
    }

    styles[url] = updated;
    return styles;
  });

/**
 * Adds a profile to a url's style, blank or a copy of sourceProfileId, and
 * returns its id. Creates the style when the url has none yet.
 */
export const createProfile = async (
  url: string,
  {
    name,
    sourceProfileId,
    activate,
  }: { name: string; sourceProfileId?: string; activate: boolean }
): Promise<string> => {
  const id = crypto.randomUUID();

  await update(styles => {
    const existing = styles[url] ?? {
      css: '',
      enabled: true,
      modifiedTime: getCurrentTimestamp(),
    };
    const source = sourceProfileId
      ? expandProfiles(existing).sheets[sourceProfileId]
      : undefined;

    styles[url] = editStyle(
      addProfile(existing, { id, name, css: source?.css ?? '', activate }),
      {}
    );
    return styles;
  });

  return id;
};

/**
 * Renames one of a url's profiles. No-op if it does not exist or already
 * has that name.
 */
export const renameProfile = (url: string, profileId: string, name: string) =>
  updateStyle(url, style => renameStyleProfile(style, profileId, name));

/**
 * Deletes a url's style, with all its profiles.
 */
export const deleteStyle = (url: string) =>
  update(styles => {
    if (!styles[url]) {
      return undefined;
    }

    delete styles[url];
    return styles;
  });

/**
 * Deletes one of a url's profiles, never its last one.
 */
export const deleteProfile = (url: string, profileId: string) =>
  updateStyle(url, style =>
    pruneProfileOptions(removeProfile(style, profileId))
  );

/**
 * Checks whether a Google Web Fonts stylesheet url resolves to a real font.
 */
export const getGoogleWebFontExists = (url: string): Promise<boolean> => {
  return fetch(url)
    .then(response => response.ok)
    .catch(() => false);
};

const GOOGLE_FONT_FILE = /^https:\/\/fonts\.gstatic\.com\//;

/**
 * Fetches a Google Fonts file as base64, for a page whose CSP blocks loading
 * it. Any other url, or a failed request, resolves to an empty string.
 */
export const getGoogleFontFile = async (url: string): Promise<string> => {
  if (!GOOGLE_FONT_FILE.test(url)) {
    return '';
  }

  try {
    const response = await fetch(url);

    if (!response.ok) {
      return '';
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';

    // Chunked, since spreading a whole font into one call overflows the stack.
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }

    return btoa(binary);
  } catch {
    return '';
  }
};

/**
 * Fetches CSS from a url for import, resolving to an empty string on
 * failure or invalid CSS.
 */
export const getImportCss = (url: string): Promise<string> => {
  return new Promise(resolve => {
    fetch(url)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Import request failed: ${response.status}`);
        }

        return response.text();
      })
      .then(css => {
        postcss.parse(css);
        resolve(css);
      })
      .catch(() => {
        // if css is invalid, return back empty css
        resolve('');
      });
  });
};
