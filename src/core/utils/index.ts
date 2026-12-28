export { debounce } from './debounce';
export { runOncePerDocument } from './run-once-per-document';
export type { Debounced } from './debounce';
export { throttle } from './throttle';
export { splitCommaList } from './split-comma-list';
export { splitAround } from './split-around';
export type { TextPart } from './split-around';
export { isMac } from './is-mac';
export { isSaveShortcut } from './save-shortcut';
export { isSafari } from './is-safari';
export { isIPhone } from './is-iphone';
export { supportsEditorWindow } from './editor-window-support';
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
  getFeedbackUrl,
  getGoodbyeUrl,
  getReleaseVersion,
  getReleaseNotificationId,
  getReleaseUrl,
  hasReleasePage,
  isMajorUpdate,
} from './release';
export { getSiteUrl } from './site-url';
export {
  openOptionsPage,
  openShortcutsPage,
  openFeedbackPage,
  openDonatePage,
} from './open-page';
export { tryPermissionsCall } from './permissions';
export {
  CHROMIUM_VARIANT_KEY,
  doesSidePanelWorkInChromiumVariant,
  doShortcutsWorkInChromiumVariant,
  getChromiumVariant,
  rememberChromiumVariant,
  detectChromiumVariantSync,
  detectChromiumVariant,
} from './chromium-variants';
export type { ChromiumVariant } from './chromium-variants';
export { fromBrowserShortcut, toBrowserShortcut } from './browser-shortcut';
export {
  COMMAND_NAMES,
  getBrowserCommands,
  canSetBrowserCommands,
  setBrowserCommand,
} from './browser-commands';
export { injectFontFaces } from './inject-font-faces';
export { showAsManualPopover } from './popover';
