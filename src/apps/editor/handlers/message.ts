import type { Store } from 'vuex';

import type { State } from 'apps/editor/store';
import type { TabMessage } from '@stylebot/types';

import {
  applyStyles,
  toggleStylebot,
  openStylebot,
  usesEditorWindow,
  updateSelectorWithContextMenuSelector,
} from './common';

import { getIsEditorWindowOpen } from '../utils/chrome';

/**
 * Returns a handler for tab messages to the editor, which answers whether it
 * will respond asynchronously. Messages are held until `ready`, so one sent
 * before the store has initialized isn't dropped.
 */
export const createMessageHandler = (
  store: Store<State>,
  ready: Promise<void>
): ((
  message: TabMessage,
  sendResponse: (response: boolean) => void
) => boolean) => {
  const { state, dispatch } = store;

  // Ignore favicon/title-only TabUpdated events for the same document.
  let lastUrl: string | null = null;

  const handleMessage = (
    message: TabMessage,
    sendResponse: (response: boolean) => void
  ): void => {
    if (message.name === 'ToggleStylebot') {
      toggleStylebot(store);
    } else if (message.name === 'OpenStylebot') {
      openStylebot(store);
    } else if (message.name === 'OpenStylebotFromContextMenu') {
      updateSelectorWithContextMenuSelector({ state, dispatch });
      // The panel picks up the selector when it connects.
      if (!message.sidePanel) {
        openStylebot(store, false);
      }
    } else if (message.name === 'GetIsStylebotOpen') {
      // A window that is open but still loading hasn't connected yet;
      // the background knows either way.
      if (state.visible || state.windowConnected) {
        sendResponse(true);
      } else if (usesEditorWindow(state)) {
        getIsEditorWindowOpen().then(sendResponse);
      } else {
        sendResponse(false);
      }
    } else if (message.name === 'TabUpdated') {
      if (window.location.href === lastUrl) {
        return;
      }
      lastUrl = window.location.href;
      if (state.visible || state.windowConnected) {
        dispatch('refreshPage');
      }
    } else if (message.name === 'ApplyStylesToTab') {
      applyStyles({ state, dispatch }, message.defaultStyle, message.styles);
    }
  };

  // Only GetIsStylebotOpen answers, so only it holds the channel open.
  return (message, sendResponse) => {
    ready.then(() => handleMessage(message, sendResponse));
    return message.name === 'GetIsStylebotOpen';
  };
};
