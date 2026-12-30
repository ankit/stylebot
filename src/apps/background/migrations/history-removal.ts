/**
 * Deletes the version history data from earlier Stylebot versions.
 */
const historyRemoval = async (): Promise<void> => {
  await chrome.storage.local.remove([
    'version-history',
    'version-history-session',
    'commands',
    'migration_default_shortcut_update',
    'migration_commands_to_browser',
    'readability-settings',
  ]);
};

export default historyRemoval;
