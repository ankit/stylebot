/**
 * Removes credentials and metadata left by the retired Google Drive sync
 * feature. Local styles and their modification metadata are intentionally
 * untouched.
 */
const CloudSyncRemoval = async (): Promise<void> => {
  await chrome.storage.local.remove([
    'google-drive-sync-enabled',
    'google-drive-sync',
    'google-drive-sync-state',
    'google-drive-access-token',
    'google-drive-sync-needs-auth',
    'google-drive-sync-error',
    'google-drive-refresh-token',
    'google-drive-sign-in',
    'migration_sync_storage_update_complete',
  ]);
};

export default CloudSyncRemoval;
