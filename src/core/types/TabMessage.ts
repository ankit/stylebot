import type { Style } from './styles';

export type ToggleStylebot = {
  name: 'ToggleStylebot';
};

export type OpenStylebot = {
  name: 'OpenStylebot';
};

export type OpenStylebotFromContextMenu = {
  name: 'OpenStylebotFromContextMenu';
};

export type ApplyStylesToTab = {
  name: 'ApplyStylesToTab';
  defaultStyle?: Style;
  styles: Array<Style>;
};

export type TabUpdated = {
  name: 'TabUpdated';
};

export type GetIsStylebotOpen = {
  name: 'GetIsStylebotOpen';
};

export type GetCanStylePage = {
  name: 'GetCanStylePage';
};

type TabMessage =
  | ToggleStylebot
  | OpenStylebot
  | OpenStylebotFromContextMenu
  | ApplyStylesToTab
  | TabUpdated
  | GetIsStylebotOpen
  | GetCanStylePage;

export default TabMessage;
