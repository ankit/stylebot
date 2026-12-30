import { refreshAllBadges, refreshBadge } from './badge';
import { ContextMenu, handleContextMenuClick } from './contextmenu';
import { restoreOpenTabs, restoreTab } from './restore-tabs';

import {
  GetOption,
  SetOption,
  GetAllOptions,
  OpenOptionsPage,
  OpenDonatePage,
  OpenFeedbackPage,
  SetStyle,
  MoveStyle,
  GetAllStyles,
  SetAllStyles,
  GetStylesForPage,
  EnableStyle,
  DisableStyle,
  SetActiveProfile,
  SetStyleOption,
  CreateProfile,
  RenameProfile,
  DeleteProfile,
  DeleteStyle,
  GetImportCss,
  GetCompiledStyles,
  GetGoogleWebFontExists,
  GetGoogleFontFile,
  GetRecentColors,
  AddRecentColor,
} from './messages';

import { get as getOption, pruneRetired } from './options';
import type {
  TabUpdated,
  BackgroundPageMessage,
  BackgroundPageMessageResponse,
} from '@stylebot/types';

import {
  setNotification,
  getReleaseNotificationId,
  recordInstallTime,
} from '@stylebot/utils';

/**
 * Registers the background's Chrome listeners. They must be registered
 * synchronously when the service worker starts, for Chrome to wake it for them.
 */
export const initListeners = (): void => {
  // Runs on install and on every update.
  chrome.runtime.onInstalled.addListener(async ({ reason }) => {
    refreshAllBadges();

    if (reason === 'install' || reason === 'update') {
      recordInstallTime();
    }

    if (reason === 'install') {
      setNotification(getReleaseNotificationId(), true);
    }

    if (reason === 'update') {
      pruneRetired();
      restoreOpenTabs();
    }
  });

  // Style changes and options update the toolbar badge.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') {
      return;
    }

    const { options, styles } = changes;
    const badgeOptionChanged =
      !!options?.oldValue?.activeStyleBadge !==
      !!options?.newValue?.activeStyleBadge;

    if (styles || badgeOptionChanged) {
      refreshAllBadges();
    }
  });

  // Pick up what other devices pushed while the browser was closed.
  chrome.runtime.onStartup.addListener(async () => {
    // The browser can load its first tabs before it runs content scripts in
    // them. No editors are open at startup.
    restoreOpenTabs();
  });

  // When an existing tab is updated, refresh the context-menu.
  // Navigating clears a tab's badge, sometimes after the new url is reported,
  // so it's set again when the page finishes loading.
  chrome.tabs.onUpdated.addListener((_tabId, { status, url }, tab) => {
    if (url || status === 'complete') {
      refreshBadge(tab);
    }
  });

  // Only loads and URL changes: title, favicon and audio updates on a loaded
  // tab fire this too, and chatty tabs would keep waking the worker.
  chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (
      (changeInfo.status !== 'complete' && !changeInfo.url) ||
      tab.status !== 'complete'
    ) {
      return;
    }

    const option = await getOption('contextMenu');

    if (option) {
      if (tab.active) {
        ContextMenu.update(tab);
      }

      const message: TabUpdated = {
        name: 'TabUpdated',
      };

      if (!tab.url?.includes('chrome-extension://')) {
        chrome.tabs.sendMessage(tabId, message);
      }
    }
  });

  // A tab shown for the first time since an update gets Stylebot back, then
  // its context menu is refreshed, unless another tab was shown meanwhile.
  chrome.tabs.onActivated.addListener(async activeInfo => {
    await restoreTab(activeInfo.tabId);
    const option = await getOption('contextMenu');

    if (option) {
      const tab = await chrome.tabs
        .get(activeInfo.tabId)
        .catch(() => undefined);

      if (tab?.active) {
        ContextMenu.update(tab);
      }
    }
  });

  // Only messages that get an answer keep their channel open: one left open
  // rejects the sender's promise once the worker stops (#1211).
  chrome.runtime.onMessage.addListener(
    (
      message: BackgroundPageMessage,
      sender: chrome.runtime.MessageSender,
      sendResponse: (response: BackgroundPageMessageResponse) => void
    ) => {
      switch (message.name) {
        case 'GetOption':
          GetOption(message, sendResponse);
          return true;
        case 'SetOption':
          SetOption(message, sendResponse);
          return true;
        case 'GetAllOptions':
          GetAllOptions(sendResponse);
          return true;

        case 'OpenOptionsPage':
          OpenOptionsPage(message);
          break;
        case 'OpenDonatePage':
          OpenDonatePage();
          break;
        case 'OpenFeedbackPage':
          OpenFeedbackPage();
          break;

        case 'SetStyle':
          SetStyle(message);
          break;
        case 'MoveStyle':
          MoveStyle(message);
          break;
        case 'GetAllStyles':
          GetAllStyles(sendResponse);
          return true;
        case 'SetAllStyles':
          SetAllStyles(message, sendResponse);
          return true;
        case 'GetStylesForPage':
          GetStylesForPage(sender, sendResponse);
          return true;
        case 'EnableStyle':
          EnableStyle(message);
          break;
        case 'DisableStyle':
          DisableStyle(message);
          break;
        case 'SetActiveProfile':
          SetActiveProfile(message);
          break;
        case 'SetStyleOption':
          SetStyleOption(message);
          break;
        case 'CreateProfile':
          CreateProfile(message, sendResponse);
          return true;
        case 'RenameProfile':
          RenameProfile(message);
          break;
        case 'DeleteProfile':
          DeleteProfile(message);
          break;
        case 'DeleteStyle':
          DeleteStyle(message);
          break;

        case 'GetImportCss':
          GetImportCss(message, sendResponse);
          return true;
        case 'GetCompiledStyles':
          GetCompiledStyles(sendResponse);
          return true;
        case 'GetGoogleWebFontExists':
          GetGoogleWebFontExists(message, sendResponse);
          return true;
        case 'GetGoogleFontFile':
          GetGoogleFontFile(message, sendResponse);
          return true;

        case 'GetRecentColors':
          GetRecentColors(sendResponse);
          return true;
        case 'AddRecentColor':
          AddRecentColor(message, sendResponse);
          return true;

        case 'RestoreTab':
          restoreTab(message.tabId).then(() => sendResponse({ ok: true }));
          return true;
      }

      return false;
    }
  );

  chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
};
