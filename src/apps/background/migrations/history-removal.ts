/**
 * Deletes the version history data from earlier Stylebot versions.
 */
const historyRemoval = async (): Promise<void> => {
  await chrome.storage.local.remove([
    'version-history',
    'version-history-session',
  ]);
};

export default historyRemoval;
