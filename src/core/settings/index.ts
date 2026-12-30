import type { StylebotOptions } from '@stylebot/types';

export const defaultOptions: StylebotOptions = {
  mode: 'basic',
  contextMenu: true,
  fonts: [],
  basicModeCollapsedSections: { border: true, effects: true, more: true },
  layout: {
    width: 360,
    adjustPageLayout: false,
    dockLocation: 'right',
  },
  appearance: 'system',
  codeTheme: 'stylebot',
  lastColorSet: 'neutrals',
  activeStyleBadge: false,
};

