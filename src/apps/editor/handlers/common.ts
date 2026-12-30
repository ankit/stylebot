import type { Store, Dispatch } from 'vuex';
import type { State } from 'apps/editor/store';
import { injectCSSIntoDocument, isForceImportantCss } from '@stylebot/css';
import type { Style } from '@stylebot/types';

import { openEditorWindow, toggleEditorWindow } from '../utils/chrome';
import { initEditor } from '../utils/init-editor';

/**
 * Whether opening the editor for this page means its separate window.
 */
export const usesEditorWindow = (state: State): boolean =>
  state.windowConnected || state.options.layout.dockLocation === 'window';

export const toggleStylebot = (store: Store<State>, inspect = true): void => {
  if (usesEditorWindow(store.state)) {
    toggleEditorWindow();
    return;
  }

  if (store.state.visible) {
    store.dispatch('closeStylebot');
  } else {
    initEditor(store);
    store.dispatch('openStylebot', { inspect });
  }
};

export const openStylebot = (store: Store<State>, inspect = true): void => {
  if (usesEditorWindow(store.state)) {
    openEditorWindow();
    return;
  }

  if (!store.state.visible) {
    initEditor(store);
    store.dispatch('openStylebot', { inspect });
  }
};

/**
 * Applies a fresh set of styles pushed by the background page. If the style
 * the editor is showing is no longer among them (removed on another device
 * and pulled by sync), its CSS is cleared from the page and the editor, or
 * the next keystroke would save the stale copy back.
 */
export const applyStyles = (
  { state, dispatch }: { state: State; dispatch: Dispatch },
  defaultStyle: Style | undefined,
  styles: Array<Style>
): void => {
  styles.forEach(style => {
    if (style.enabled) {
      injectCSSIntoDocument(style.css, style.url, {
        forceImportant: isForceImportantCss(style.css),
      });
    } else {
      injectCSSIntoDocument('', style.url);
    }
  });

  const currentStyleRemoved =
    state.css !== '' && !styles.some(style => style.url === state.url);

  if (currentStyleRemoved) {
    injectCSSIntoDocument('', state.url);
  }

  if (defaultStyle) {
    dispatch('initializeDefaultStyle', defaultStyle);
  } else if (currentStyleRemoved) {
    dispatch('initializeDefaultStyle', {
      url: state.url,
      css: '',
      enabled: true,
      modifiedTime: '',
    });
  }
};

export const updateSelectorWithContextMenuSelector = ({
  state,
  dispatch,
}: {
  state: State;
  dispatch: Dispatch;
}): void => {
  dispatch('pickSelector', state.contextMenuSelector);
};
