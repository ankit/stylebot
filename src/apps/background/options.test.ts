import { defaultOptions } from '@stylebot/settings';

import { getAll, set, pruneRetired } from './options';

let store: Record<string, unknown>;
let failNextWrite = false;

beforeEach(() => {
  jest.resetModules();
  failNextWrite = false;

  store = {
    options: {
      mode: 'basic',
      layout: { width: 300, adjustPageLayout: true, dockLocation: 'right' },
    },
  };

  global.chrome = {
    runtime: { getManifest: () => ({}) },
    storage: {
      local: {
        get: jest.fn(
          (keys: string | Array<string>) =>
            new Promise(resolve => {
              // Simulate the read taking a tick, so a second set() call can
              // start before the first one's read-modify-write finishes.
              setTimeout(
                () =>
                  resolve(
                    Object.fromEntries(
                      ([] as Array<string>)
                        .concat(keys)
                        .map(key => [key, store[key]])
                    )
                  ),
                10
              );
            })
        ),
        set: jest.fn(
          (items: Record<string, unknown>) =>
            new Promise<void>((resolve, reject) => {
              setTimeout(() => {
                if (failNextWrite) {
                  failNextWrite = false;
                  reject(new Error('Storage write failed'));
                  return;
                }

                Object.assign(store, items);
                resolve();
              }, 0);
            })
        ),
      },
    },
  } as unknown as typeof chrome;
});

describe('set', () => {
  it('continues writing after a storage write fails', async () => {
    failNextWrite = true;

    await expect(
      set('layout', {
        width: 450,
        adjustPageLayout: true,
        dockLocation: 'left',
      })
    ).rejects.toThrow('Storage write failed');

    await set('mode', 'code');

    expect(store.options).toMatchObject({ mode: 'code' });
  });

  it('does not lose a field written by a concurrent set() call', async () => {
    // Both dispatched before either has read storage, mirroring rapid
    // SetOption messages (e.g. dragging the resize handle right after
    // switching the editor tab).
    const newLayout = {
      width: 450,
      adjustPageLayout: true,
      dockLocation: 'right' as const,
    };

    const modeWrite = set('mode', 'code');
    const layoutWrite = set('layout', newLayout);

    await Promise.all([modeWrite, layoutWrite]);

    expect(store.options).toMatchObject({
      mode: 'code',
      layout: newLayout,
    });
  });
});

describe('getAll', () => {
  it('fills in defaults for keys missing from stored options', async () => {
    // Profiles from before a key existed have no entry for it at all.
    expect(await getAll()).toEqual({
      ...defaultOptions,
      mode: 'basic',
      layout: { width: 300, adjustPageLayout: true, dockLocation: 'right' },
    });
  });

  it('docks right by default, even where the browser has a side panel', async () => {
    store = {};
    (chrome as unknown as { sidePanel: object }).sidePanel = {
      open: jest.fn(),
    };

    expect((await getAll()).layout.dockLocation).toBe('right');
  });

  it('docks right where the browser won’t show the side panel', async () => {
    store = {
      chromiumVariant: 'arc',
      options: {
        layout: {
          width: 360,
          adjustPageLayout: false,
          dockLocation: 'sidepanel',
        },
      },
    };
    (chrome as unknown as { sidePanel: object }).sidePanel = {
      open: jest.fn(),
    };

    expect((await getAll()).layout.dockLocation).toBe('right');
  });

  it('docks right in Vivaldi, as 4.0 recorded it', async () => {
    store = {
      sidePanelIgnoresTabs: true,
      options: {
        layout: {
          width: 360,
          adjustPageLayout: false,
          dockLocation: 'sidepanel',
        },
      },
    };
    (chrome as unknown as { sidePanel: object }).sidePanel = {
      open: jest.fn(),
    };

    expect((await getAll()).layout.dockLocation).toBe('right');
  });

  it('docks right where the browser has no side panel', async () => {
    store = {
      options: {
        layout: {
          width: 360,
          adjustPageLayout: false,
          dockLocation: 'sidepanel',
        },
      },
    };

    expect((await getAll()).layout.dockLocation).toBe('right');
  });

  it('normalizes floating layouts to a hard dock and removes floating bounds', async () => {
    store = {
      options: {
        layout: {
          width: 360,
          adjustPageLayout: true,
          dockLocation: 'floating',
          floating: { left: 30, top: 40, width: 420, height: 520 },
        },
      },
    };

    expect((await getAll()).layout).toEqual({
      width: 420,
      height: 520,
      top: 40,
      adjustPageLayout: true,
      dockLocation: 'right',
    });
  });

  it('normalizes the retired window dock and drops its saved bounds', async () => {
    store = {
      options: {
        layout: {
          width: 360,
          adjustPageLayout: false,
          dockLocation: 'window',
          window: { width: 500, height: 700, left: 40, top: 60 },
        },
      },
    };

    expect((await getAll()).layout).toEqual({
      width: 360,
      adjustPageLayout: false,
      dockLocation: 'right',
    });
  });
});

describe('pruneRetired', () => {
  it('drops keys that are no longer StylebotOptions and keeps the rest', async () => {
    store.options = {
      mode: 'code',
      basicModeSections: { text: true, colors: true },
    };

    await pruneRetired();

    expect(store.options).toEqual({ mode: 'code' });
  });

  it('removes retired window bounds nested in the layout', async () => {
    store.options = {
      layout: {
        width: 360,
        adjustPageLayout: false,
        dockLocation: 'right',
        window: { width: 500, height: 700, left: 40, top: 60 },
      },
    };

    await pruneRetired();

    expect(store.options).toEqual({
      layout: {
        width: 360,
        adjustPageLayout: false,
        dockLocation: 'right',
      },
    });
  });

  it('removes retired floating bounds nested in the layout', async () => {
    store.options = {
      layout: {
        width: 360,
        adjustPageLayout: false,
        dockLocation: 'floating',
        floating: { left: 40, top: 60, width: 420, height: 500 },
      },
    };

    await pruneRetired();

    expect(store.options).toEqual({
      layout: {
        width: 420,
        height: 500,
        top: 60,
        adjustPageLayout: false,
        dockLocation: 'right',
      },
    });
  });

  it('leaves storage untouched when nothing is stored or nothing is retired', async () => {
    store = {};
    await pruneRetired();
    expect(chrome.storage.local.set).not.toHaveBeenCalled();

    store.options = { mode: 'code' };
    await pruneRetired();
    expect(chrome.storage.local.set).not.toHaveBeenCalled();
  });
});
