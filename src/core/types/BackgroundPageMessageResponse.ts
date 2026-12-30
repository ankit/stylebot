import type { CompiledStyles, Style, StyleMap } from './styles';
import type { StylebotOptions } from './options';

export type GetAllOptionsResponse = StylebotOptions;
export type GetOptionResponse = StylebotOptions[keyof StylebotOptions];

export type GetAllStylesResponse = StyleMap;

export type SetAllStylesResponse = { ok: boolean };
export type SetOptionResponse = { ok: boolean };

export type CreateProfileResponse = {
  profileId: string;
};

// Left out when the install was refused.
export type GetStylesForPageResponse = {
  styles: Array<Style>;
  defaultStyle?: Style;
};

export type GetImportCssResponse = string;
export type GetCompiledStylesResponse = CompiledStyles;
export type GetGoogleWebFontExistsResponse = boolean;
// The font file as base64, or empty when it couldn't be fetched.
export type GetGoogleFontFileResponse = string;

export type GetRecentColorsResponse = Array<string>;
export type AddRecentColorResponse = Array<string>;
export type GetIsEditorWindowOpenResponse = boolean;
export type GetSupportsEditorWindowResponse = boolean;
export type RestoreTabResponse = { ok: true };

// The screenshot is a data URL.
type BackgroundPageMessageResponse =
  | GetAllOptionsResponse
  | GetOptionResponse
  | GetAllStylesResponse
  | GetStylesForPageResponse
  | CreateProfileResponse
  | GetImportCssResponse
  | GetCompiledStylesResponse
  | GetGoogleWebFontExistsResponse
  | GetGoogleFontFileResponse
  | SetAllStylesResponse
  | SetOptionResponse
  | GetRecentColorsResponse
  | AddRecentColorResponse
  | GetIsEditorWindowOpenResponse
  | GetSupportsEditorWindowResponse
  | RestoreTabResponse;

export default BackgroundPageMessageResponse;
