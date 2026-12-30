import type { Store } from 'vuex';

import type { State } from 'apps/editor/store';
import type { TabMessage } from '@stylebot/types';

import {
  applyStyles,
  toggleStylebot,
  openStylebot,
  updateSelectorWithContextMenuSelector,
} from './common';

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
      openStylebot(store, false);
    } else if (message.name === 'GetIsStylebotOpen') {
      sendResponse(state.visible);
    } else if (message.name === 'TabUpdated') {
      if (window.location.href === lastUrl) {
        return;
      }
      lastUrl = window.location.href;
      if (state.visible) {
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
