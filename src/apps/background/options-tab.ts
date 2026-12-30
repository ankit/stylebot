/**
 * Shows Options at the given route, reusing its existing tab when possible.
 */
export const openOptionsTab = async (route?: string): Promise<void> => {
  const base = chrome.runtime.getURL('options.html');
  const url = route ? `${base}#${route}` : base;

  const tabs = await chrome.tabs.query({});
  const existing = tabs.find(tab => tab.url?.startsWith(base));

  if (existing?.id !== undefined) {
    await chrome.tabs.update(existing.id, {
      active: true,
      ...(route ? { url } : {}),
    });

    return;
  }

  await chrome.tabs.create({ url, active: true });
};
