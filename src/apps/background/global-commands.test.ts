jest.mock('./editor-window', () => ({ close: jest.fn() }));
jest.mock('./restore-tabs', () => ({
  restoreTab: jest.fn(async () => undefined),
}));
jest.mock('./styles', () => ({
  toggleForPage: jest.fn(async () => undefined),
  applyStylesToAllTabs: jest.fn(async () => undefined),
}));

import * as editorWindow from './editor-window';
import { restoreTab } from './restore-tabs';
import { applyStylesToAllTabs, toggleForPage } from './styles';
import { handleCommand } from './global-commands';

const PAGE = { id: 7, url: 'https://example.com/' } as chrome.tabs.Tab;

const makeChrome = () => {
  const api = {
    runtime: {
      getURL: (path: string) => `chrome-extension://id/${path}`,
      lastError: undefined,
    },
    tabs: {
      sendMessage: jest.fn(),
      get: jest.fn(async (tabId: number) => ({ id: tabId, url: PAGE.url })),
    },
  };
  global.chrome = api as unknown as typeof chrome;
  return api;
};

const flush = () => new Promise(resolve => setTimeout(resolve));

describe('handleCommand', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends the editor shortcut to the page', async () => {
    const api = makeChrome();

    handleCommand('stylebot', PAGE);
    await flush();

    expect(restoreTab).toBeCalledWith(7);
    expect(api.tabs.sendMessage).toBeCalledWith(
      7,
      { name: 'RunCommand', command: 'stylebot' },
      expect.any(Function)
    );
  });

  it('toggles styling without opening the editor', async () => {
    const api = makeChrome();

    handleCommand('style', PAGE);
    await flush();

    expect(api.tabs.get).toBeCalledWith(7);
    expect(toggleForPage).toBeCalledWith(PAGE.url);
    expect(applyStylesToAllTabs).toBeCalled();
    expect(api.tabs.sendMessage).not.toBeCalled();
  });

  it('closes the editor window for its associated tab', () => {
    makeChrome();
    const editorWindowTab = {
      id: 20,
      url: 'chrome-extension://id/editor-window/index.html?tabId=7',
    } as chrome.tabs.Tab;

    handleCommand('stylebot', editorWindowTab);

    expect(editorWindow.close).toBeCalledWith(7);
  });

  it('ignores pages Stylebot cannot run on and unknown commands', () => {
    const api = makeChrome();

    handleCommand('stylebot', {
      id: 3,
      url: 'chrome://settings',
    } as chrome.tabs.Tab);
    handleCommand('unknown', PAGE);

    expect(api.tabs.sendMessage).not.toBeCalled();
  });
});
