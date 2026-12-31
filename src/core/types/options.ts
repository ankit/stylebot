export type StylebotEditingMode = 'basic' | 'code';

export type StylebotBasicModeSection =
  | 'text'
  | 'colors'
  | 'layout'
  | 'border'
  | 'effects'
  | 'more';

// The Basic tab sections the user collapsed; every other section is open.
export type StylebotCollapsedSections = Partial<
  Record<StylebotBasicModeSection, boolean>
>;

export type StylebotDockLocation = 'left' | 'right';

export type StylebotLayout = {
  width: number;
  // Height is absent on older installs, which use the available viewport height.
  height?: number;
  // Vertical offset from the viewport top; absent on older installs.
  top?: number;
  adjustPageLayout: boolean;
  dockLocation: StylebotDockLocation;
};

export type StylebotFonts = Array<string>;
export type StylebotAppearance = 'light' | 'dark' | 'system';
export type StylebotCodeTheme =
  | 'stylebot'
  | 'catppuccin'
  | 'github'
  | 'gruvbox'
  | 'rose-pine'
  | 'solarized';

export type StylebotOptions = {
  contextMenu: boolean;
  fonts: StylebotFonts;
  layout: StylebotLayout;
  mode: StylebotEditingMode;
  basicModeCollapsedSections: StylebotCollapsedSections;
  appearance: StylebotAppearance;
  // Colour theme for the code editor, shown in its light or dark variant.
  codeTheme: StylebotCodeTheme;
  // Key of the last-picked Palette option — a built-in set, or a scheme name from color-schemes.ts.
  lastColorSet: string;
  // Shows the number of styles active on the page on the toolbar icon.
  activeStyleBadge: boolean;
};
