import type { NotificationId } from './notification';

export const getExtensionVersion = (): string =>
  chrome.runtime.getManifest().version;

export const getReleaseNotificationId = (): NotificationId => {
  const version = getExtensionVersion().split('.').slice(0, 2).join('.');
  return `release/${version}`;
};

const getMajorVersion = (version?: string): number | undefined => {
  const match = /^(\d+)(\.\d+)*$/.exec(version?.trim() ?? '');
  return match ? Number(match[1]) : undefined;
};

export const isMajorUpdate = (
  previousVersion: string | undefined,
  currentVersion: string
): boolean => {
  const previous = getMajorVersion(previousVersion);
  const current = getMajorVersion(currentVersion);
  return previous !== undefined && current !== undefined && current > previous;
};
