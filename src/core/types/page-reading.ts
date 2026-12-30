import type { CssDeclaration } from './css';

/**
 * Declarations to set on a selector; an empty value removes the property
 * from the rule.
 */
export type CssEdit = {
  selector: string;
  declarations: Array<CssDeclaration>;
};

/**
 * Something the page check found once CSS was applied: text that became
 * hard to read, a surface a new theme missed, or a declaration that changed
 * nothing.
 */
export type StyleProblem =
  | {
      type: 'unreadable-text';
      selector: string;
      count: number;
      of: number;
      color: string;
      background: string;
      ratio: number;
      paintedBy?: string;
      coloredBy?: string;
    }
  | {
      type: 'missed-surface';
      selector: string;
      count: number;
      background: string;
      page: 'dark' | 'light';
    }
  | {
      type: 'overridden-declaration';
      selector: string;
      property: string;
      value: string;
    };

export type PageSignals = {
  dark: boolean;
  list: boolean;
  sidebar: boolean;
  pinnedHeader: boolean;
  ads: boolean;
};

export type SuggestionContext = {
  signals: PageSignals | null;
  article: boolean;
};

export type PseudoState =
  | 'hover'
  | 'active'
  | 'focus'
  | 'focus-visible'
  | 'focus-within';

export type PseudoStateAction =
  | { op: 'add'; selector: string; state: PseudoState; all?: boolean }
  | { op: 'release'; selector: string; state: PseudoState }
  | { op: 'list' }
  | { op: 'clear' };

export type ForcedPseudoState = {
  selector: string;
  state: PseudoState;
  elements: number;
  ancestors: number;
};

export type PseudoStateResult = {
  forced: Array<ForcedPseudoState>;
  changed: Array<ForcedPseudoState>;
  unreadable: Array<string>;
};

export type PointerAction = {
  kind: 'hover' | 'inspect';
  selector?: string;
  css?: string;
  x?: number;
  y?: number;
};

export type InspectedSelector = {
  selector: string;
  matches: number | null;
  saved: boolean;
};

export type PointerResult = {
  x: number;
  y: number;
  selector: string;
  matches?: number | null;
  alternatives?: Array<InspectedSelector>;
};

export type ViewportRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ElementFrame = { rect: ViewportRect; scrolled: boolean };

export type FragileSelector = {
  selector: string;
  stable: string | null;
  unstable: Array<string>;
};

export type StyleCheckReport = {
  matchCounts: Array<number | null>;
  styleProblems: Array<StyleProblem>;
  fragileSelectors: Array<FragileSelector>;
};
