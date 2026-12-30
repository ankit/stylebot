jest.mock('./badge', () => ({
  refreshAllBadges: jest.fn(),
  refreshBadge: jest.fn(),
}));
jest.mock('./contextmenu', () => ({
  ContextMenu: { update: jest.fn() },
  handleContextMenuClick: jest.fn(),
}));
jest.mock('./messages', () => ({}));
jest.mock('./restore-tabs', () => ({
  restoreOpenTabs: jest.fn(),
  restoreTab: jest.fn(async () => undefined),
}));
jest.mock('./options', () => ({ get: jest.fn(), pruneRetired: jest.fn() }));

import { ContextMenu } from './contextmenu';
import { initListeners } from './listeners';
import { get as getOption, pruneRetired } from './options';
import { restoreOpenTabs, restoreTab } from './restore-tabs';

type InstalledDetails = { reason: string; previousVersion?: string };
type OnInstalled = (details: InstalledDetails) => Promise<void>;

/**
 * Stands in for Chrome at the given extension version, keeping the
 * onInstalled listener so a test can fire it.
 */
const makeChrome = (version: string) => {
  let onInstalled: OnInstalled | undefined;
  const event = () => ({ addListener: jest.fn() });

  const api = {
    runtime: {
      getManifest: () => ({ version }),
      onInstalled: {
        addListener: (fn: OnInstalled) => {
          onInstalled = fn;
        },
      },
      onStartup: event(),
      onMessage: event(),
    },
    tabs: {
      create: jest.fn(),
      get: jest.fn(),
      sendMessage: jest.fn(),
      onUpdated: event(),
      onActivated: event(),
    },
    alarms: { onAlarm: event() },
    idle: undefined,
    storage: {
      local: {
        get: jest.fn(async () => ({})),
        set: jest.fn(async () => undefined),
      },
      onChanged: event(),
    },
    contextMenus: { onClicked: event() },
    i18n: { getMessage: () => 'en' },
  };

  global.chrome = api as unknown as typeof chrome;
  initListeners();

  return {
    api,
    fireInstalled: (details: InstalledDetails) => onInstalled?.(details),
  };
};

describe('onInstalled', () => {
  beforeEach(() => jest.clearAllMocks());

  it('prunes retired options and restores open tabs on update', async () => {
    const { api, fireInstalled } = makeChrome('1.0.6');

    await fireInstalled({ reason: 'update', previousVersion: '1.0.5' });

    expect(pruneRetired).toBeCalled();
    expect(restoreOpenTabs).toBeCalledWith();
    expect(api.tabs.create).not.toBeCalled();
  });

  it('does not open an upstream page on install', async () => {
    const { api, fireInstalled } = makeChrome('1.0.6');

    await fireInstalled({ reason: 'install' });

    expect(api.tabs.create).not.toBeCalled();
    expect(restoreOpenTabs).not.toBeCalled();
  });
});

describe('onStartup', () => {
  beforeEach(() => jest.clearAllMocks());

  it('puts Stylebot into the tabs the browser opened with', async () => {
    const { api } = makeChrome('4.0.0');
    const [[onStartup]] = api.runtime.onStartup.addListener.mock.calls;

    await onStartup();

    expect(restoreOpenTabs).toBeCalledWith();
  });
});

describe('onActivated', () => {
  it('restores a tab left for later when it is first shown', async () => {
    const { api } = makeChrome('4.0.0');
    const [[onActivated]] = api.tabs.onActivated.addListener.mock.calls;

    await onActivated({ tabId: 5, windowId: 1 });

    expect(restoreTab).toBeCalledWith(5);
  });

  it('refreshes the context menu only for a tab still showing once restored', async () => {
    const { api } = makeChrome('4.0.0');
    const [[onActivated]] = api.tabs.onActivated.addListener.mock.calls;
    (getOption as jest.Mock).mockResolvedValue(true);

    api.tabs.get.mockResolvedValueOnce({ id: 5, active: false });
    await onActivated({ tabId: 5, windowId: 1 });
    expect(ContextMenu.update).not.toBeCalled();

    api.tabs.get.mockResolvedValueOnce({ id: 6, active: true });
    await onActivated({ tabId: 6, windowId: 1 });
    expect(ContextMenu.update).toBeCalledWith({ id: 6, active: true });
  });
});

type OnUpdated = (
  tabId: number,
  changeInfo: chrome.tabs.TabChangeInfo,
  tab: Partial<chrome.tabs.Tab>
) => Promise<void>;

describe('onUpdated', () => {
  const loadedTab = {
    id: 1,
    url: 'https://example.com/',
    status: 'complete',
    active: true,
  };

  /**
   * Fires the tab update listener that refreshes the context menu and tells
   * the page, with the contextMenu option on.
   */
  const fireUpdated = async (
    changeInfo: chrome.tabs.TabChangeInfo,
    tab: Partial<chrome.tabs.Tab> = loadedTab
  ) => {
    const { api } = makeChrome('4.0.0');
    const listeners = api.tabs.onUpdated.addListener.mock.calls.map(
      ([listener]) => listener as OnUpdated
    );

    await Promise.all(listeners.map(listener => listener(1, changeInfo, tab)));

    return api;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (getOption as jest.Mock).mockResolvedValue(true);
  });

  it('refreshes the menu and tells the page when a load completes', async () => {
    const api = await fireUpdated({ status: 'complete' });

    expect(ContextMenu.update).toBeCalledWith(loadedTab);
    expect(api.tabs.sendMessage).toBeCalledWith(1, { name: 'TabUpdated' });
  });

  it('tells the page about a URL change on a loaded tab', async () => {
    const api = await fireUpdated({ url: 'https://example.com/next' });

    expect(api.tabs.sendMessage).toBeCalledWith(1, { name: 'TabUpdated' });
  });

  it.each([
    ['title', { title: 'Inbox (3)' }],
    ['favicon', { favIconUrl: 'https://example.com/unread.ico' }],
    ['audible', { audible: true }],
  ])('does nothing on a %s change to a loaded tab', async (_, changeInfo) => {
    const api = await fireUpdated(changeInfo);

    expect(getOption).not.toBeCalled();
    expect(ContextMenu.update).not.toBeCalled();
    expect(api.tabs.sendMessage).not.toBeCalled();
  });

  it('waits for a navigation that is still loading', async () => {
    const api = await fireUpdated(
      { url: 'https://example.com/next', status: 'loading' },
      { ...loadedTab, status: 'loading' }
    );

    expect(ContextMenu.update).not.toBeCalled();
    expect(api.tabs.sendMessage).not.toBeCalled();
  });

  it('tells a background tab without refreshing the menu', async () => {
    const api = await fireUpdated(
      { status: 'complete' },
      { ...loadedTab, active: false }
    );

    expect(ContextMenu.update).not.toBeCalled();
    expect(api.tabs.sendMessage).toBeCalledWith(1, { name: 'TabUpdated' });
  });
});
