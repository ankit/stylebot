import { getBrowserCommands, getPageSupport } from '@stylebot/utils';

import {
  disableStyle,
  enableStyle,
  getCommands,
  getOption,
  getRestoredPageSupport,
  getStyles,
  toggleStylebot,
} from './utils';

jest.mock('@stylebot/utils', () => ({
  ...jest.requireActual('@stylebot/utils'),
  getPageSupport: jest.fn(),
  getBrowserCommands: jest.fn(),
}));

describe('getStyles', () => {
  it(
    'reads matching styles from local storage without messaging the background',
    () => {
      const stored = {
        'example.com': {
          css: 'a { color: red; }',
          enabled: true,
          readability: false,
          modifiedTime: '',
        },
        'example.com/docs': {
          css: 'p { color: blue; }',
          enabled: false,
          readability: false,
          modifiedTime: '',
        },
        'other.com': {
          css: 'h1 { color: green; }',
          enabled: true,
          readability: false,
          modifiedTime: '',
        },
      };
      const sendMessage = jest.fn();
      global.chrome = {
        storage: {
          local: {
            get: jest.fn((_key, callback) => callback({ styles: stored })),
          },
        },
        runtime: { sendMessage },
      } as unknown as typeof chrome;
      const callback = jest.fn();

      getStyles(
        { url: 'https://example.com/docs' } as chrome.tabs.Tab,
        callback
      );

      expect(
        callback.mock.calls[0][0].styles.map(
          (style: { url: string }) => style.url
        )
      ).toEqual(['example.com', 'example.com/docs']);
      expect(sendMessage).not.toHaveBeenCalled();
    }
  );
});

describe('getOption and getCommands', () => {
  it('reads a stored option without messaging the background', () => {
    const sendMessage = jest.fn();
    global.chrome = {
      storage: {
        local: {
          get: jest.fn((_key, callback) =>
            callback({ options: { appearance: 'dark' } })
          ),
        },
      },
      runtime: { sendMessage },
    } as unknown as typeof chrome;
    const callback = jest.fn();

    getOption('appearance', callback);

    expect(callback).toHaveBeenCalledWith('dark');
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('falls back to the default for an option missing from storage', () => {
    global.chrome = {
      storage: {
        local: {
          get: jest.fn((_key, callback) => callback({ options: {} })),
        },
      },
      runtime: { sendMessage: jest.fn() },
    } as unknown as typeof chrome;
    const callback = jest.fn();

    getOption('appearance', callback);

    expect(callback).toHaveBeenCalledWith('system');
  });

  it('reads only the retained browser shortcuts', async () => {
    jest.mocked(getBrowserCommands).mockResolvedValue({
      stylebot: 'alt+shift+m',
      style: 'alt+shift+s',
    });
    const callback = jest.fn();

    getCommands(callback);
    await Promise.resolve();

    expect(callback).toHaveBeenCalledWith({
      stylebot: 'alt+shift+m',
      style: 'alt+shift+s',
    });
  });
});

describe('getRestoredPageSupport', () => {
  const tab = { id: 3, url: 'https://example.com/' } as chrome.tabs.Tab;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it(
    'restores a page that did not answer after an interrupted update',
    async () => {
      jest
        .mocked(getPageSupport)
        .mockResolvedValueOnce('unreachable')
        .mockResolvedValueOnce('supported');
      const sendMessage = jest.fn((_message, callback) => callback());
      global.chrome = {
        runtime: { sendMessage, lastError: undefined },
        storage: {
          session: {
            get: jest.fn(async key => ({ [key]: [0, 1] })),
          },
        },
      } as unknown as typeof chrome;

      await expect(getRestoredPageSupport(tab)).resolves.toBe('supported');
      expect(sendMessage).toHaveBeenCalledWith(
        { name: 'RestoreTab', tabId: 3 },
        expect.any(Function)
      );
    }
  );

  it(
    'does not wake the background when there is no pending restore',
    async () => {
      jest.mocked(getPageSupport).mockResolvedValue('unreachable');
      const sendMessage = jest.fn();
      global.chrome = {
        runtime: { sendMessage },
        storage: {
          session: { get: jest.fn(async () => ({})) },
        },
      } as unknown as typeof chrome;

      await expect(getRestoredPageSupport(tab)).resolves.toBe('unreachable');
      expect(sendMessage).not.toHaveBeenCalled();
    }
  );
});

describe('style toggles', () => {
  it('sends enable and disable messages for the selected style', () => {
    const sendMessage = jest.fn();
    global.chrome = {
      runtime: { sendMessage },
    } as unknown as typeof chrome;

    enableStyle('example.com');
    disableStyle('example.com');

    expect(sendMessage).toHaveBeenNthCalledWith(1, {
      name: 'EnableStyle',
      url: 'example.com',
    });
    expect(sendMessage).toHaveBeenNthCalledWith(2, {
      name: 'DisableStyle',
      url: 'example.com',
    });
  });

  it('toggles the editor in the active tab', () => {
    const sendMessage = jest.fn();
    const close = jest
      .spyOn(window, 'close')
      .mockImplementation(() => undefined);
    global.chrome = {
      tabs: { sendMessage },
    } as unknown as typeof chrome;

    toggleStylebot({ id: 7 } as chrome.tabs.Tab);

    expect(sendMessage).toHaveBeenCalledWith(7, { name: 'ToggleStylebot' });
    expect(close).toHaveBeenCalled();
    close.mockRestore();
  });
});
