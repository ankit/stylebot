import type {
  SetStyle,
  SetActiveProfile,
  CreateProfile,
  CreateProfileResponse,
  RenameProfile,
  DeleteProfile,
  SetOption,
  GetAllOptions,
  EnableStyle,
  GetStylesForPage,
  GetAllOptionsResponse,
  GetStylesForPageResponse,
  StylebotOptions,
  SetOptionResponse,
  GetRecentColors,
  AddRecentColor,
  GetRecentColorsResponse,
  AddRecentColorResponse,
} from '@stylebot/types';

export const getAllOptions = (): Promise<StylebotOptions> => {
  const message: GetAllOptions = {
    name: 'GetAllOptions',
  };

  return chrome.runtime.sendMessage<GetAllOptions, GetAllOptionsResponse>(
    message
  );
};

export const setOption = (
  name: keyof StylebotOptions,
  value: StylebotOptions[keyof StylebotOptions]
): Promise<SetOptionResponse> => {
  const message: SetOption = {
    name: 'SetOption',
    option: {
      name,
      value,
    },
  };

  return chrome.runtime.sendMessage<SetOption, SetOptionResponse>(message);
};

export const setStyle = (
  url: string,
  css: string,
  profileId?: string
): void => {
  const message: SetStyle = {
    name: 'SetStyle',
    url,
    css,
    profileId,
  };

  chrome.runtime.sendMessage(message);
};

export const setActiveProfile = (url: string, profileId: string): void => {
  const message: SetActiveProfile = {
    name: 'SetActiveProfile',
    url,
    profileId,
  };

  chrome.runtime.sendMessage(message);
};

export const createProfile = (
  url: string,
  profileName: string,
  sourceProfileId?: string
): Promise<CreateProfileResponse> => {
  const message: CreateProfile = {
    name: 'CreateProfile',
    url,
    profileName,
    sourceProfileId,
    activate: true,
  };

  return chrome.runtime.sendMessage<CreateProfile, CreateProfileResponse>(
    message
  );
};

export const renameProfile = (
  url: string,
  profileId: string,
  profileName: string
): void => {
  const message: RenameProfile = {
    name: 'RenameProfile',
    url,
    profileId,
    profileName,
  };

  chrome.runtime.sendMessage(message);
};

export const deleteProfile = (url: string, profileId: string): void => {
  const message: DeleteProfile = { name: 'DeleteProfile', url, profileId };

  chrome.runtime.sendMessage(message);
};

export const getStylesForPage = (): Promise<GetStylesForPageResponse> => {
  const message: GetStylesForPage = {
    name: 'GetStylesForPage',
  };

  return chrome.runtime.sendMessage<GetStylesForPage, GetStylesForPageResponse>(
    message
  );
};

export const enableStyle = (url: string): void => {
  const message: EnableStyle = {
    name: 'EnableStyle',
    url,
  };

  chrome.runtime.sendMessage(message);
};

export const getRecentColors = async (): Promise<GetRecentColorsResponse> => {
  const message: GetRecentColors = {
    name: 'GetRecentColors',
  };

  return new Promise(resolve => {
    chrome.runtime.sendMessage(message, (response: GetRecentColorsResponse) => {
      resolve(response);
    });
  });
};

export const addRecentColor = async (
  color: string
): Promise<AddRecentColorResponse> => {
  const message: AddRecentColor = {
    name: 'AddRecentColor',
    color,
  };

  return new Promise(resolve => {
    chrome.runtime.sendMessage(message, (response: AddRecentColorResponse) => {
      resolve(response);
    });
  });
};
