import CloudSyncRemoval from './cloud-sync-removal';

describe('CloudSyncRemoval', () => {
  it('removes old Drive credentials and metadata without touching local styles', async () => {
    const remove = jest.fn().mockResolvedValue(undefined);
    global.chrome = {
      storage: { local: { remove } },
    } as unknown as typeof chrome;

    await CloudSyncRemoval();

    expect(remove).toHaveBeenCalledWith([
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
  });
});
