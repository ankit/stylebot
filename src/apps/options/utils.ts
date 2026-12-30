import type {
  GetAllStyles,
  SetAllStyles,
  SetAllStylesResponse,
  SetOption,
  GetAllOptions,
  GetAllStylesResponse,
  GetAllOptionsResponse,
  StylebotOptions,
  StyleMap,
  ReloadForSidePanelGrant,
  GetGalleryStyle,
  PublishProfileToGallery,
  GetGalleryStyleResponse,
} from '@stylebot/types';
import { requestSidePanelPermission } from '@stylebot/side-panel';

export const getAllStyles = (): Promise<GetAllStylesResponse> => {
  const message: GetAllStyles = {
    name: 'GetAllStyles',
  };

  return chrome.runtime.sendMessage<GetAllStyles, GetAllStylesResponse>(
    message
  );
};

export const getAllOptions = (): Promise<StylebotOptions> => {
  const message: GetAllOptions = {
    name: 'GetAllOptions',
  };

  return chrome.runtime.sendMessage<GetAllOptions, GetAllOptionsResponse>(
    message
  );
};

/**
 * Replaces every saved style, resolving with whether the background stored
 * them. A torn-down worker answering with nothing counts as a failure.
 */
export const setAllStyles = async (styles: StyleMap): Promise<boolean> => {
  const message: SetAllStyles = {
    name: 'SetAllStyles',
    styles,
  };

  try {
    const response = await chrome.runtime.sendMessage<
      SetAllStyles,
      SetAllStylesResponse | undefined
    >(message);

    return Boolean(response?.ok);
  } catch {
    return false;
  }
};

export const setOption = (
  name: keyof StylebotOptions,
  value: StylebotOptions[keyof StylebotOptions]
): void => {
  const message: SetOption = {
    name: 'SetOption',
    option: {
      name,
      value,
    },
  };

  chrome.runtime.sendMessage(message);
};

export const grantSidePanel = (): void => {
  requestSidePanelPermission().then(granted => {
    if (granted) {
      const message: ReloadForSidePanelGrant = {
        name: 'ReloadForSidePanelGrant',
      };

      chrome.runtime.sendMessage(message);
    }
  });
};

export const getGalleryStyle = (
  styleId: number
): Promise<GetGalleryStyleResponse> =>
  chrome.runtime.sendMessage<GetGalleryStyle, GetGalleryStyleResponse>({
    name: 'GetGalleryStyle',
    styleId,
  });

/**
 * Opens a draft of a profile on the gallery's publish page, without a
 * screenshot, since there's no page here to capture.
 */
export const publishProfileToGallery = (
  url: string,
  profileId: string
): void => {
  const message: PublishProfileToGallery = {
    name: 'PublishProfileToGallery',
    url,
    profileId,
  };

  chrome.runtime.sendMessage(message);
};
