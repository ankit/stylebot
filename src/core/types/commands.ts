export type StylebotEditorCommandName =
  | 'inspect'
  | 'basic'
  | 'code'
  | 'help'
  | 'hide'
  | 'dockLeft'
  | 'dockRight'
  | 'dockWindow'
  | 'dockSidePanel'
  | 'pageLayout'
  | 'close';

export type StylebotEditorCommands = {
  [key in StylebotEditorCommandName]: string;
};
