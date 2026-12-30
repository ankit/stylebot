import type {
  ToggleStylebot,
  GetCommandsResponse,
  GetOptionResponse,
  GetIsStylebotOpen,
  GetStylesForPageResponse,
  EnableStyle,
  DisableStyle,
  StylebotOptions,
  RestoreTab,
} from '@stylebot/types';
import { STYLES_KEY, getStylesForPage } from '@stylebot/saved-styles';
import { defaultOptions } from '@stylebot/settings';
import {
  openOptionsPage,
  openFeedbackPage,
  getSiteUrl,
  getBrowserCommands,
  getPageSupport,
  getRestorePendingKey,
  isWebPageUrl,
} from '@stylebot/utils';
import type { PageSupport } from '@stylebot/utils';

export const getCurrentTab = (
  callback: (tab: chrome.tabs.Tab) => void
): void => {
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
    if (tab) {
      callback(tab);
    }
  });
};

const isRestorePending = async (tabId: number): Promise<boolean> => {
  const key = getRestorePendingKey(tabId);
  const items = await chrome.storage.session?.get(key).catch(() => undefined);
  return !!items?.[key];
};

export const getRestoredPageSupport = async (
  tab: chrome.tabs.Tab
): Promise<PageSupport> => {
  const support = await getPageSupport(tab);
  if (
    support !== 'unreachable' ||
    tab.id === undefined ||
    !isWebPageUrl(tab.url ?? '') ||
    !(await isRestorePending(tab.id))
  ) {
    return support;
  }

  const message: RestoreTab = { name: 'RestoreTab', tabId: tab.id };
  await new Promise<void>(resolve =>
    chrome.runtime.sendMessage(message, () => {
      void chrome.runtime.lastError;
      resolve();
    })
  );
  return getPageSupport(tab);
};

export const enableStyle = (url: string): void => {
  const message: EnableStyle = { name: 'EnableStyle', url };
  chrome.runtime.sendMessage(message);
};

export const disableStyle = (url: string): void => {
  const message: DisableStyle = { name: 'DisableStyle', url };
  chrome.runtime.sendMessage(message);
};

export const getStyles = (
  tab: chrome.tabs.Tab,
  callback: (styles: GetStylesForPageResponse) => void
): void => {
  chrome.storage.local.get(STYLES_KEY, items => {
    callback(getStylesForPage(tab.url ?? '', items[STYLES_KEY] || {}));
  });
};

export const getIsStylebotOpen = (
  tab: chrome.tabs.Tab,
  callback: (isOpen: boolean) => void
): void => {
  if (tab.id === undefined) {
    return;
  }
  const message: GetIsStylebotOpen = { name: 'GetIsStylebotOpen' };
  chrome.tabs.sendMessage(tab.id, message, (response: boolean) =>
    callback(!!response)
  );
};

export const toggleStylebot = (tab: chrome.tabs.Tab): void => {
  if (tab.id === undefined) {
    return;
  }
  const message: ToggleStylebot = { name: 'ToggleStylebot' };
  chrome.tabs.sendMessage(tab.id, message);
  window.close();
};

export const getCommands = (
  callback: (commands: GetCommandsResponse) => void
): void => {
  getBrowserCommands().then(callback);
};

export const getOption = <K extends keyof StylebotOptions>(
  optionName: K,
  callback: (value: GetOptionResponse) => void
): void => {
  chrome.storage.local.get('options', items => {
    callback({ ...defaultOptions, ...items.options }[optionName]);
  });
};

export const openOptions = (): void => {
  openOptionsPage();
  window.close();
};

export const openHelp = (): void => {
  chrome.tabs.create({ url: getSiteUrl('/manual') });
  window.close();
};

export const openFeedback = (): void => {
  openFeedbackPage();
  window.close();
};

export const openExtensionDetails = (): void => {
  chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` });
  window.close();
};
