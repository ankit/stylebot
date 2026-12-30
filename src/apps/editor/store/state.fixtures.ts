import type { State } from '.';
import { emptyUndoStack } from './undo-stack';
import { emptyPageSnapshot } from '@stylebot/page-bridge';

import { defaultOptions, defaultEditorCommands } from '@stylebot/settings';

const mockState: State = {
  page: { ...emptyPageSnapshot(), domain: document.domain },

  css: '',
  profiles: [{ id: 'default', name: '' }],
  activeProfile: 'default',
  undoStack: emptyUndoStack(),
  enabled: true,
  url: document.domain,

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
  forceImportant: true,
  colorPickerVisible: false,

  options: defaultOptions,
  editorCommands: defaultEditorCommands,
};

export default mockState;
