export { debounce } from './debounce';
export { runOncePerDocument } from './run-once-per-document';
export type { Debounced } from './debounce';
export { throttle } from './throttle';
export { splitCommaList } from './split-comma-list';
export { splitAround } from './split-around';
export type { TextPart } from './split-around';
export { isMac } from './is-mac';
export { isSaveShortcut } from './save-shortcut';
export { isIPhone } from './is-iphone';
export {
  getPageSupport,
  getRestorePendingKey,
  isWebPageUrl,
} from './page-support';
export type { PageSupport } from './page-support';
export { resolveAppearance, getSystemPreference } from './resolve-appearance';

export {
  formatClockTime,
  formatDay,
  formatWeekday,
  formatDayTime,
  formatExact,
} from './time-formatter';
export { KEYBOARD_FOCUS, isFieldTarget, consumeFieldEscape } from './focus';

export { getCurrentTimestamp } from './timestamp';

export { getNotification, setNotification } from './notification';
export { INSTALL_TIME_KEY, recordInstallTime } from './install-time';
export {
  getExtensionVersion,
  getReleaseNotificationId,
  isMajorUpdate,
} from './release';
export { openOptionsPage, openFeedbackPage, openDonatePage } from './open-page';
export { tryPermissionsCall } from './permissions';
export { injectFontFaces } from './inject-font-faces';
export { showAsManualPopover } from './popover';
