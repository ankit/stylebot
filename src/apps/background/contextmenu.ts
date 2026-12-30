import { t } from '@stylebot/i18n';
import type { OpenStylebotFromContextMenu } from '@stylebot/types';
import { getPageSupport } from '@stylebot/utils';

import { OpenOptionsPage } from './messages';
import { getAll as getAllOptions } from './options';

const CONTEXT_MENU_ID = 'stylebot-contextmenu';
const VIEW_OPTIONS_MENU_ITEM_ID = 'view-options';
const STYLE_ELEMENT_MENU_ITEM_ID = 'style-element';

// Each update asks its tab first; only the latest one may apply its answer.
let latestUpdate = 0;

export const ContextMenu = {
  shown: undefined as boolean | undefined,

  init(): void {
    this.sync();

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes['options']) {
        this.sync();
      }
    });
  },

  /**
   * Adds or removes the menu to match the contextMenu option.
   */
  async sync(): Promise<void> {
    const { contextMenu } = await getAllOptions();

    if (contextMenu !== this.shown) {
      this.shown = contextMenu;
      this.remove();

      if (contextMenu) {
        this.create();
      }
    }
  },

  create(): void {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: 'Stylebot',
      contexts: ['all'],
    });

    chrome.contextMenus.create({
      contexts: ['all'],
      title: t('style_element'),
      parentId: CONTEXT_MENU_ID,
      id: STYLE_ELEMENT_MENU_ITEM_ID,
    });

    chrome.contextMenus.create({
      contexts: ['all'],
      title: t('view_options'),
      parentId: CONTEXT_MENU_ID,
      id: VIEW_OPTIONS_MENU_ITEM_ID,
    });
  },

  async update(tab: chrome.tabs.Tab): Promise<void> {
    if (!tab) {
      return;
    }

    const update = ++latestUpdate;
    const supported = (await getPageSupport(tab)) === 'supported';

    if (update !== latestUpdate) {
      return;
    }

    if (supported) {
      chrome.contextMenus.update(CONTEXT_MENU_ID, {
        documentUrlPatterns: ['<all_urls>'],
      });

      return;
    }

    chrome.contextMenus.update(CONTEXT_MENU_ID, {
      documentUrlPatterns: ['http://foo/' + Math.random()],
    });
  },

  remove(): void {
    chrome.contextMenus.removeAll();
  },
};

/**
 * Handles a click on one of Stylebot's context menu items.
 */
export const handleContextMenuClick = (
  info: chrome.contextMenus.OnClickData,
  tab?: chrome.tabs.Tab
): void => {
  switch (info.menuItemId) {
    case STYLE_ELEMENT_MENU_ITEM_ID:
      if (tab?.id) {
        const message: OpenStylebotFromContextMenu = {
          name: 'OpenStylebotFromContextMenu',
        };

        chrome.tabs.sendMessage(tab.id, message);
      }

      break;

    case VIEW_OPTIONS_MENU_ITEM_ID:
      OpenOptionsPage();
      break;
  }
};
