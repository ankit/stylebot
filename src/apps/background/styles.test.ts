import 'jest-fetch-mock';
import { COMPILED_STYLES_VERSION } from '@stylebot/saved-styles';
import type { StyleMap, StyleProfiles } from '@stylebot/types';

import {
  set,
  setAll,
  enable,
  disable,
  toggleForPage,
  move,
  setActiveProfile,
  setStyleOption,
  createProfile,
  renameProfile,
  deleteProfile,
  deleteStyle,
  getGoogleWebFontExists,
  getGoogleFontFile,
  getImportCss,
  applyStylesToAllTabs,
  ensureCompiledStyles,
  holdWritesUntil,
} from './styles';
import * as compiledStylesModule from './compiled-styles';

describe('set', () => {
  let store: Record<string, unknown>;

  beforeEach(() => {
    jest.resetModules();

    store = {
      styles: {
        'example.com': {
          css: 'body { color: red; }',
          enabled: false,
          modifiedTime: 1,
        },
      },
    };

    global.chrome = {
      storage: {
        local: {
          get: jest.fn(
            (keys: string | Array<string>) =>
              new Promise(resolve => {
                // Simulate the read taking a tick, so a second write can start
                // before the first one's read-modify-write finishes — mirroring
                // rapid keystrokes in the code editor firing overlapping
                // SetStyle messages. Deep-clone, since real chrome.storage.local
                // returns a structured-clone copy, not a live reference.
                const items: Record<string, unknown> = {};
                for (const key of Array.isArray(keys) ? keys : [keys]) {
                  if (store[key] !== undefined) {
                    items[key] = JSON.parse(JSON.stringify(store[key]));
                  }
                }
                setTimeout(() => resolve(items), 10);
              })
          ),
          set: jest.fn(
            (items: Record<string, unknown>) =>
              new Promise<void>(resolve => {
                setTimeout(() => {
                  Object.assign(store, items);
                  resolve();
                }, 0);
              })
          ),
        },
      },
    } as unknown as typeof chrome;
  });

  it('does not lose a concurrent edit to a different url', async () => {
    const otherWrite = set('other.com', 'body { color: blue; }');
    const enableWrite = enable('example.com');

    await Promise.all([otherWrite, enableWrite]);

    const styles = store.styles as Record<string, { enabled: boolean }>;
    expect(styles['other.com']).toBeTruthy();
    expect(styles['example.com'].enabled).toBe(true);
  });

  it('allows later style writes after a storage write fails', async () => {
    const storageSet = chrome.storage.local.set as jest.Mock;
    storageSet.mockImplementationOnce(async () => {
      throw new Error('quota exceeded');
    });

    await expect(disable('example.com')).rejects.toThrow('quota exceeded');
    await expect(
      set('other.com', 'body { color: blue; }')
    ).resolves.toBeUndefined();

    const styles = store.styles as Record<string, { css: string }>;
    expect(styles['other.com'].css).toBe('body { color: blue; }');
  });

  it('keeps fields it does not know about', async () => {
    (store.styles as Record<string, Record<string, unknown>>)[
      'example.com'
    ].futureField = 'kept';

    await set('example.com', 'body { color: blue; }');

    const styles = store.styles as Record<string, object>;
    expect(styles['example.com']).toHaveProperty('futureField', 'kept');
  });
});

describe('style edits', () => {
  type StoredStyle = {
    css: string;
    enabled: boolean;
    modifiedTime: string;
    profiles?: StyleProfiles;
  };

  let store: { styles: Record<string, StoredStyle> };
  const stored = (url: string) => store.styles[url];
  // Counts writes to the saved style map, not metadata or compiled cache.
  const writes = () =>
    (chrome.storage.local.set as jest.Mock).mock.calls.filter(
      ([items]) => 'styles' in items
    ).length;

  beforeEach(() => {
    jest.resetModules();

    store = {
      styles: {
        'example.com': {
          css: 'body { color: red; }',
          enabled: true,
          modifiedTime: '2024-01-01T00:00:00.000Z',
        },
      },
    };

    global.chrome = {
      storage: {
        local: {
          get: jest.fn(async (keys: string | Array<string>) => {
            const items: Record<string, unknown> = {};

            (Array.isArray(keys) ? keys : [keys]).forEach(key => {
              const held = store[key as 'styles'];

              items[key] =
                held === undefined
                  ? undefined
                  : JSON.parse(JSON.stringify(held));
            });

            return items;
          }),
          set: jest.fn(async (items: Record<string, unknown>) => {
            Object.assign(store, items);
          }),
        },
      },
    } as unknown as typeof chrome;
  });

  // A CSS edit updates modifiedTime; toggles and profile selection do not.
  it('stamps modifiedTime when a style is disabled, enabled or moved', async () => {
    await disable('example.com');
    expect(stored('example.com').enabled).toBe(false);
    expect(stored('example.com').modifiedTime).not.toBe(
      '2024-01-01T00:00:00.000Z'
    );

    store.styles['example.com'].modifiedTime = '2024-01-01T00:00:00.000Z';
    await enable('example.com');
    expect(stored('example.com').modifiedTime).not.toBe(
      '2024-01-01T00:00:00.000Z'
    );

    store.styles['example.com'].modifiedTime = '2024-01-01T00:00:00.000Z';
    await move('example.com', 'moved.com');
    expect(stored('example.com')).toBeUndefined();
    expect(stored('moved.com').modifiedTime).not.toBe(
      '2024-01-01T00:00:00.000Z'
    );
  });

  it('skips the write when enabling or disabling changes nothing', async () => {
    await enable('example.com');
    await disable('missing.com');

    expect(writes()).toBe(0);
  });

  it('flips the page style once per toggle, however quickly they come', async () => {
    await Promise.all([
      toggleForPage('https://example.com/a'),
      toggleForPage('https://example.com/b'),
      toggleForPage('https://example.com/c'),
    ]);

    expect(stored('example.com').enabled).toBe(false);
    expect(writes()).toBe(3);
  });

  it('skips the toggle on a page without a style', async () => {
    await toggleForPage('https://missing.com/');

    expect(writes()).toBe(0);
  });

  it('adds a profile in one write, keeping the existing css as the default', async () => {
    const id = await createProfile('example.com', {
      name: 'Dark',
      activate: true,
    });

    expect(writes()).toBe(1);
    expect(stored('example.com')).toMatchObject({
      css: '',
      activeProfile: id,
      profiles: {
        default: { name: '', css: 'body { color: red; }' },
        [id]: { name: 'Dark' },
      },
    });
  });

  it('duplicates the css of the profile it copies', async () => {
    const id = await createProfile('example.com', {
      name: 'Copy',
      sourceProfileId: 'default',
      activate: false,
    });

    expect(stored('example.com')).toMatchObject({
      css: 'body { color: red; }',
      profiles: { [id]: { name: 'Copy', css: 'body { color: red; }' } },
    });
  });

  it('switches, renames and deletes profiles', async () => {
    const id = await createProfile('example.com', {
      name: 'Dark',
      activate: false,
    });

    const { modifiedTime } = stored('example.com');
    await setActiveProfile('example.com', id);
    expect(stored('example.com')).toMatchObject({
      css: '',
      activeProfile: id,
      modifiedTime,
    });

    await renameProfile('example.com', id, 'Night');
    expect(stored('example.com')).toMatchObject({
      profiles: { [id]: { name: 'Night' } },
    });

    await deleteProfile('example.com', id);
    expect(stored('example.com')).toMatchObject({
      css: 'body { color: red; }',
      activeProfile: 'default',
      profiles: { default: { name: '' } },
    });
  });

  it('skips the write when a profile change does nothing', async () => {
    await setActiveProfile('example.com', 'default');
    await setActiveProfile('example.com', 'missing');
    await renameProfile('example.com', 'missing', 'x');
    await deleteProfile('example.com', 'default');

    expect(writes()).toBe(0);
  });

  it('keeps option values per profile, without stamping an edit', async () => {
    (store.styles as StyleMap)['example.com'].css =
      '/* ==Stylebot==\n@option scheme select [system, light, dark] system\n==/Stylebot== */';
    const id = await createProfile('example.com', {
      name: 'Dark',
      sourceProfileId: 'default',
      activate: false,
    });
    const { modifiedTime } = stored('example.com');

    await setStyleOption('example.com', 'default', 'scheme', 'dark');
    await setStyleOption('example.com', id, 'scheme', 'light');

    expect(stored('example.com')).toMatchObject({
      modifiedTime,
      profileOptions: {
        default: { scheme: 'dark' },
        [id]: { scheme: 'light' },
      },
    });

    const written = writes();
    await setStyleOption('example.com', id, 'scheme', 'light');
    await setStyleOption('example.com', 'missing', 'scheme', 'light');
    await setStyleOption('other.com', 'default', 'scheme', 'light');
    await setStyleOption('example.com', id, 'scheme', 'sepia');
    await setStyleOption('example.com', id, 'accent', 'blue');
    expect(writes()).toBe(written);

    await deleteProfile('example.com', id);
    expect(stored('example.com')).toHaveProperty('profileOptions', {
      default: { scheme: 'dark' },
    });
  });

  it('deletes a style with all its profiles, and skips the write for one that is gone', async () => {
    await deleteStyle('example.com');
    expect(stored('example.com')).toBeUndefined();

    const written = writes();
    await deleteStyle('example.com');
    expect(writes()).toBe(written);
  });

  it('saves css to the profile it names, and keeps a style whose active profile is blank', async () => {
    const id = await createProfile('example.com', {
      name: 'Dark',
      activate: false,
    });

    await set('example.com', 'a {}', id);
    expect(stored('example.com')).toMatchObject({
      css: 'body { color: red; }',
      profiles: { [id]: { css: 'a {}' } },
    });

    await set('example.com', '');
    expect(stored('example.com')).toMatchObject({ css: '' });

    await set('example.com', '', id);
    expect(stored('example.com')).toBeUndefined();
  });

  it('never adds profile fields to a style that has none', async () => {
    await set('example.com', 'a {}');
    await disable('example.com');
    await enable('example.com');
    await move('example.com', 'moved.com');

    expect(stored('moved.com')).not.toHaveProperty('profiles');
    expect(stored('moved.com')).not.toHaveProperty('activeProfile');
  });

  it('still deletes a style without profiles when its css is cleared', async () => {
    await set('example.com', '');

    expect(stored('example.com')).toBeUndefined();
  });

  it('drops a save to a profile that no longer exists', async () => {
    await set('example.com', 'a {}', 'gone');

    expect(writes()).toBe(0);
  });
});

describe('applyStylesToAllTabs', () => {
  it('ignores tabs that cannot receive content-script messages', async () => {
    global.chrome = {
      storage: {
        local: {
          get: jest.fn(async () => ({ styles: {} })),
        },
      },
      tabs: {
        query: jest.fn(async () => [
          { id: 1, url: 'https://example.com/' },
          { id: 2, url: 'chrome://settings/' },
        ]),
        sendMessage: jest.fn((tabId: number) =>
          tabId === 2
            ? Promise.reject(new Error('No receiving end'))
            : Promise.resolve(undefined)
        ),
      },
    } as unknown as typeof chrome;

    await expect(applyStylesToAllTabs()).resolves.toBeUndefined();
    expect(chrome.tabs.sendMessage).toHaveBeenCalledTimes(2);
  });
});

describe('getImportCss', () => {
  it('returns an empty string for unsuccessful HTTP responses', async () => {
    fetchMock.mockResponse(() =>
      Promise.resolve({ status: 404, body: 'a { color: red; }' })
    );

    await expect(getImportCss('https://example.com/missing.css')).resolves.toBe(
      ''
    );
  });
});

const fontUrl = 'https://fonts.googleapis.com/css2?family=Muli&display=swap';

describe('getGoogleWebFontExists', () => {
  it('is true when the google web font API serves the family', async () => {
    fetchMock.mockResponse(() => Promise.resolve({ status: 200 }));

    await expect(getGoogleWebFontExists(fontUrl)).resolves.toBe(true);
  });

  it.each([400, 404, 500])(
    'is false when the google web font API returns %i',
    async status => {
      fetchMock.mockResponse(() => Promise.resolve({ status }));

      await expect(getGoogleWebFontExists(fontUrl)).resolves.toBe(false);
    }
  );

  it('is false when the request fails', async () => {
    fetchMock.mockResponse(() => Promise.reject(new Error('offline')));

    await expect(getGoogleWebFontExists(fontUrl)).resolves.toBe(false);
  });
});

const fontFileUrl = 'https://fonts.gstatic.com/s/muli/v1/a.woff2';

describe('getGoogleFontFile', () => {
  it('resolves to the file as base64', async () => {
    fetchMock.mockResponse(() => Promise.resolve({ body: 'wOF2' }));

    await expect(getGoogleFontFile(fontFileUrl)).resolves.toBe(btoa('wOF2'));
  });

  it('fetches nothing outside Google Fonts', async () => {
    fetchMock.mockClear();

    await expect(
      getGoogleFontFile('https://example.com/a.woff2')
    ).resolves.toBe('');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is empty when the request fails', async () => {
    fetchMock.mockResponse(() => Promise.resolve({ status: 404 }));
    await expect(getGoogleFontFile(fontFileUrl)).resolves.toBe('');

    fetchMock.mockResponse(() => Promise.reject(new Error('offline')));
    await expect(getGoogleFontFile(fontFileUrl)).resolves.toBe('');
  });
});

describe('compiled styles', () => {
  let store: Record<string, unknown>;

  const style = { css: 'a { color: red; }', enabled: true };

  beforeEach(() => {
    store = {};

    global.chrome = {
      storage: {
        local: {
          get: jest.fn(async (keys: string | Array<string>) => {
            const items: Record<string, unknown> = {};
            for (const key of Array.isArray(keys) ? keys : [keys]) {
              if (store[key] !== undefined) {
                items[key] = JSON.parse(JSON.stringify(store[key]));
              }
            }
            return items;
          }),
          set: jest.fn(async (items: Record<string, unknown>) => {
            Object.assign(store, items);
          }),
        },
      },
    } as unknown as typeof chrome;
  });

  it('stores the compiled copy with every write, stamped with its revision', async () => {
    await setAll({ 'a.com': { ...style, modifiedTime: 't' } });

    const revision = (store['styles-metadata'] as { modifiedTime: string })
      .modifiedTime;

    expect(store['styles-compiled']).toEqual({
      version: COMPILED_STYLES_VERSION,
      revision,
      styles: {
        'a.com': {
          css: 'a { color: red !important; }',
          importUrls: [],
          enabled: true,
        },
      },
    });
  });

  it('reuses the stored compiled copy on a write only when it matches the styles being replaced', async () => {
    const compileStyles = jest.spyOn(compiledStylesModule, 'compileStyles');

    await setAll({ 'a.com': { ...style, modifiedTime: 't' } });
    await setAll({ 'a.com': { ...style, enabled: false, modifiedTime: 't' } });

    expect(compileStyles.mock.calls[1][2]).toEqual({
      styles: { 'a.com': { ...style, modifiedTime: 't' } },
      compiled: expect.objectContaining({ 'a.com': expect.anything() }),
    });

    store['styles-metadata'] = { modifiedTime: 'written-elsewhere' };
    await setAll({ 'a.com': { ...style, modifiedTime: 't' } });

    expect(compileStyles.mock.calls[2][2]).toBeUndefined();
    compileStyles.mockRestore();
  });

  it('builds the compiled copy when none is stored yet', async () => {
    store.styles = { 'a.com': { ...style, modifiedTime: 't' } };
    store['styles-metadata'] = { modifiedTime: 'rev-1' };

    const compiled = await ensureCompiledStyles();

    expect(compiled.revision).toBe('rev-1');
    expect(compiled.styles['a.com'].css).toBe('a { color: red !important; }');
    expect(store['styles-compiled']).toEqual(compiled);
  });

  it('keeps a stored copy that matches the current styles', async () => {
    const stored = {
      version: COMPILED_STYLES_VERSION,
      revision: 'rev-1',
      styles: {},
    };
    store.styles = { 'a.com': { ...style, modifiedTime: 't' } };
    store['styles-metadata'] = { modifiedTime: 'rev-1' };
    store['styles-compiled'] = stored;

    expect(await ensureCompiledStyles()).toEqual(stored);
    expect(chrome.storage.local.set).not.toHaveBeenCalled();
  });

  it.each([
    [
      'built from other styles',
      { version: COMPILED_STYLES_VERSION, revision: 'rev-0', styles: {} },
    ],
    [
      'from an older compiler',
      { version: COMPILED_STYLES_VERSION - 1, revision: 'rev-1', styles: {} },
    ],
  ])('rebuilds a stored copy %s', async (_label, stored) => {
    store.styles = { 'a.com': { ...style, modifiedTime: 't' } };
    store['styles-metadata'] = { modifiedTime: 'rev-1' };
    store['styles-compiled'] = stored;

    const compiled = await ensureCompiledStyles();

    expect(compiled).toMatchObject({
      version: COMPILED_STYLES_VERSION,
      revision: 'rev-1',
    });
    expect(Object.keys(compiled.styles)).toEqual(['a.com']);
  });
});

describe('holdWritesUntil', () => {
  it('reads styles for a write only once the hold is released', async () => {
    const store: Record<string, unknown> = {
      styles: { 'example.com': { css: 'a {}', enabled: false } },
    };

    global.chrome = {
      storage: {
        local: {
          get: jest.fn(async (keys: string | Array<string>) =>
            JSON.parse(
              JSON.stringify(
                Object.fromEntries([keys].flat().map(key => [key, store[key]]))
              )
            )
          ),
          set: jest.fn(async (items: Record<string, unknown>) => {
            Object.assign(store, items);
          }),
          remove: jest.fn(async () => undefined),
        },
      },
    } as unknown as typeof chrome;

    let release = (): void => undefined;
    holdWritesUntil(new Promise<void>(resolve => (release = resolve)));

    const write = enable('example.com');
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(chrome.storage.local.get).not.toBeCalled();

    // What a migration repairs while the write waits.
    store.styles = {
      'example.com': { css: 'a {}', enabled: false },
      'repaired.com': { css: 'b {}', enabled: true },
    };
    release();
    await write;

    expect(store.styles).toMatchObject({
      'example.com': { enabled: true },
      'repaired.com': { css: 'b {}' },
    });
    expect(chrome.storage.local.get).toBeCalled();
  });
});
