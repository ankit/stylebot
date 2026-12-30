import type { Store } from 'vuex';

import type { State } from 'apps/editor/store';
import type { StylebotCommandName } from '@stylebot/types';

import { toggleStylebot } from './common';

/**
 * Returns a handler that runs a Stylebot keyboard shortcut against the store.
 */
export const createCommandHandler =
  (store: Store<State>) =>
  (name: StylebotCommandName): void => {
    switch (name) {
      case 'stylebot':
        toggleStylebot(store);
        break;

    }
  };
