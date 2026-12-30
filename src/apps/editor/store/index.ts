import Vue from 'vue';
import type { Store } from 'vuex';
import Vuex from 'vuex';

import type {
  CssDeclaration,
  StylebotOptions,
  StylebotEditorCommands,
} from '@stylebot/types';

import { defaultOptions, defaultEditorCommands } from '@stylebot/settings';

import { DEFAULT_PROFILE_ID } from '@stylebot/saved-styles';
import type { SelectorAlternatives } from '@stylebot/css';
import type { PageSnapshot } from '@stylebot/page-bridge';
import type { AppliedDeclaration } from '@stylebot/page-bridge';
import { emptyPageSnapshot } from '@stylebot/page-bridge';

import getters from './getters';
import actions from './actions';
import mutations from './mutations';
import type { UndoStack } from './undo-stack';
import { emptyUndoStack } from './undo-stack';

export type EditorProfile = {
  id: string;
  name: string;
};

export type CssSelectorMetadata = {
  id: number;
  value: string;
  styleCount: number;
};

export type State = {
  page: PageSnapshot;

  url: string;
  css: string;
  profiles: Array<EditorProfile>;
  activeProfile: string;
  // Undo/redo trail of css, kept only while the editor is open.
  undoStack: UndoStack;
  enabled: boolean;
  forceImportant: boolean;

  activeSelector: string;
  // Computed values on the active selector's first match, for placeholders.
  computedStyles: Record<string, string>;
  // The user's Stylebot declarations in effect on the inspected element.
  appliedDeclarations: Array<AppliedDeclaration>;
  // What the page's own CSS applies to the inspected element.
  pageDeclarations: Array<CssDeclaration>;
  contextMenuSelector: string;
  selectors: Array<CssSelectorMetadata>;

  help: boolean;
  visible: boolean;
  inspecting: boolean;
  // The element under the inspector while picking, previewed in the panel.
  previewSelector: string;
  // Other selectors for the last picked element.
  selectorAlternatives: SelectorAlternatives;
  colorPickerVisible: boolean;

  options: StylebotOptions;
  editorCommands: StylebotEditorCommands;
};

export const createStore = (): Store<State> => {
  Vue.use(Vuex);

  return new Vuex.Store<State>({
    state: {
      page: emptyPageSnapshot(),

      css: '',
      profiles: [{ id: DEFAULT_PROFILE_ID, name: '' }],
      activeProfile: DEFAULT_PROFILE_ID,
      undoStack: emptyUndoStack(),
      enabled: true,
      forceImportant: true,
      url: '',

      selectors: [],
      activeSelector: '',
      computedStyles: {},
      appliedDeclarations: [],
      pageDeclarations: [],
      contextMenuSelector: '',

      help: false,
      visible: false,
      inspecting: false,
      previewSelector: '',
      selectorAlternatives: { existing: [], candidates: [] },
      colorPickerVisible: false,

      options: defaultOptions,
      editorCommands: defaultEditorCommands,
    },

    getters,
    actions,
    mutations,
  });
};
