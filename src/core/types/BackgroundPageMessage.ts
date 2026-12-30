import type { StyleMap } from './styles';
import type { StylebotOptions } from './options';

export type SetStyle = {
  name: 'SetStyle';
  url: string;
  css: string;
  // Left out, the css goes to the active profile.
  profileId?: string;
};

export type SetActiveProfile = {
  name: 'SetActiveProfile';
  url: string;
  profileId: string;
};

// Ignored unless the value is one the profile's css declares for the option.
export type SetStyleOption = {
  name: 'SetStyleOption';
  url: string;
  profileId: string;
  option: string;
  value: string;
};

export type CreateProfile = {
  name: 'CreateProfile';
  url: string;
  profileName: string;
  // Left out, the new profile starts blank.
  sourceProfileId?: string;
  activate: boolean;
};

export type RenameProfile = {
  name: 'RenameProfile';
  url: string;
  profileId: string;
  profileName: string;
};

export type DeleteProfile = {
  name: 'DeleteProfile';
  url: string;
  profileId: string;
};

export type DeleteStyle = {
  name: 'DeleteStyle';
  url: string;
};

export type EnableStyle = {
  name: 'EnableStyle';
  url: string;
};

export type DisableStyle = {
  name: 'DisableStyle';
  url: string;
};

export type GetAllStyles = {
  name: 'GetAllStyles';
};

export type SetAllStyles = {
  name: 'SetAllStyles';
  styles: StyleMap;
  shouldPersist?: boolean;
};

export type MoveStyle = {
  name: 'MoveStyle';
  sourceUrl: string;
  destinationUrl: string;
};

export type GetStylesForPage = {
  name: 'GetStylesForPage';
};

export type GetAllOptions = {
  name: 'GetAllOptions';
};

export type GetOption = {
  name: 'GetOption';
  optionName: keyof StylebotOptions;
};

export type SetOption = {
  name: 'SetOption';
  option: {
    name: keyof StylebotOptions;
    value: StylebotOptions[keyof StylebotOptions]; // todo
  };
};

export type OpenOptionsPage = {
  name: 'OpenOptionsPage';
  route?: string;
};

export type OpenDonatePage = {
  name: 'OpenDonatePage';
};

export type OpenFeedbackPage = {
  name: 'OpenFeedbackPage';
};

export type GetImportCss = {
  name: 'GetImportCss';
  url: string;
};

export type GetCompiledStyles = {
  name: 'GetCompiledStyles';
};

export type GetGoogleWebFontExists = {
  name: 'GetGoogleWebFontExists';
  url: string;
};

export type GetGoogleFontFile = {
  name: 'GetGoogleFontFile';
  url: string;
};

export type GetRecentColors = {
  name: 'GetRecentColors';
};

export type AddRecentColor = {
  name: 'AddRecentColor';
  color: string;
};

// tabId defaults to the sending tab, for messages from a content script.
export type OpenEditorWindow = {
  name: 'OpenEditorWindow';
  tabId?: number;
};

export type ToggleEditorWindow = {
  name: 'ToggleEditorWindow';
  tabId?: number;
};

export type CloseEditorWindow = {
  name: 'CloseEditorWindow';
  tabId?: number;
};

export type GetIsEditorWindowOpen = {
  name: 'GetIsEditorWindowOpen';
  tabId?: number;
};

export type GetSupportsEditorWindow = {
  name: 'GetSupportsEditorWindow';
};

export type RestoreTab = {
  name: 'RestoreTab';
  tabId: number;
};

// Leave out tabId to capture the tab the message came from, as taken.
type BackgroundPageMessage =
  | SetStyle
  | EnableStyle
  | DisableStyle
  | GetAllStyles
  | SetAllStyles
  | MoveStyle
  | GetStylesForPage
  | SetActiveProfile
  | SetStyleOption
  | CreateProfile
  | RenameProfile
  | DeleteProfile
  | DeleteStyle
  | GetAllOptions
  | GetOption
  | SetOption
  | OpenOptionsPage
  | OpenDonatePage
  | OpenFeedbackPage
  | GetImportCss
  | GetCompiledStyles
  | GetGoogleWebFontExists
  | GetGoogleFontFile
  | GetRecentColors
  | AddRecentColor
  | OpenEditorWindow
  | ToggleEditorWindow
  | CloseEditorWindow
  | GetIsEditorWindowOpen
  | GetSupportsEditorWindow
  | RestoreTab
  | OpenGalleryDraft
  | GetGalleryDraft
  | GalleryStyleDeleted
  | GetPublishedGalleryStyle
  | GetGallerySuggestions
  | PreviewGalleryStyle
  | GetGalleryPreview
  | EndGalleryPreview
  | GetGalleryInstallStatus
  | PublishGalleryProfile
  | UpdateGalleryInstall
  ;

export default BackgroundPageMessage;
