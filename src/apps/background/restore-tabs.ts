import { getPageSupport, getRestorePendingKey } from '@stylebot/utils';

type ContentScript = NonNullable<
  chrome.runtime.Manifest['content_scripts']
>[number];

// A tab and its content scripts, by their index in the manifest.
type TabEntry = { tab: chrome.tabs.Tab; scripts: Array<number> };

type TabScripts = Map<number, TabEntry>;

const getContentScripts = (): Array<ContentScript> =>
  chrome.runtime.getManifest().content_scripts ?? [];

/**
 * Whether a page has the in-page editor showing. The panel host remains
 * readable across extension updates, including from the previous release.
 */
const isPanelShowing = (): boolean =>
  !!document.getElementById('stylebot')?.shadowRoot?.querySelector('.stylebot');

/**
 * Tab IDs whose in-page editor was open before an update or reload.
 */
export type OpenEditors = Array<number>;

/**
 * Finds the tabs that had the in-page editor open before an update or reload.
 */
export const findOpenEditors = async (): Promise<OpenEditors> => {
  const tabs = await chrome.tabs.query({});
  const open = await Promise.all(
    tabs.map(async ({ id }) => {
      if (id === undefined) {
        return undefined;
      }

      try {
        const [result] = await chrome.scripting.executeScript({
          target: { tabId: id },
          func: isPanelShowing,
        });

        return result?.result ? id : undefined;
      } catch {
        return undefined;
      }
    })
  );

  return open.filter((id): id is number => id !== undefined);
};

/**
 * Reopens the in-page editor after its old content script has been replaced.
 */
const reopenEditor = (tabId: number): Promise<void> =>
  new Promise(resolve => {
    chrome.tabs.sendMessage(tabId, { name: 'OpenStylebot' }, () => {
      // Read lastError to consume a closed tab or an unavailable page.
      void chrome.runtime.lastError;
      resolve();
    });
  });

/**
 * Runs the scripts in a tab, unless its page already answers this copy of
 * Stylebot, as one loaded since the reload or update does.
 */
const inject = async (
  tab: chrome.tabs.Tab,
  scripts: Array<number>
): Promise<void> => {
  if (tab.id === undefined) {
    return;
  }

  const support = await getPageSupport(tab);
  if (support !== 'unreachable') {
    return;
  }

  const tabId = tab.id;
  const contentScripts = getContentScripts();

  await Promise.all(
    scripts.map(i =>
      chrome.scripting
        .executeScript({
          target: { tabId, allFrames: !!contentScripts[i]?.all_frames },
          files: contentScripts[i]?.js ?? [],
        })
        // A page the extension can't script, or one closed meanwhile.
        .catch(() => undefined)
    )
  );
};

/**
 * Finds the tabs each content script matches, leaving out discarded ones,
 * which get the scripts when they load again.
 */
const findTabScripts = async (): Promise<TabScripts> => {
  const matches = await Promise.all(
    getContentScripts().map(script =>
      chrome.tabs.query({ url: script.matches, discarded: false })
    )
  );
  const tabScripts: TabScripts = new Map();

  matches.forEach((tabs, i) =>
    tabs.forEach(tab => {
      if (tab.id !== undefined) {
        const found = tabScripts.get(tab.id)?.scripts ?? [];
        tabScripts.set(tab.id, { tab, scripts: [...found, i] });
      }
    })
  );

  return tabScripts;
};

/**
 * Saves the tabs to restore once they're first shown.
 */
const savePendingTabs = async (pendingTabs: TabScripts): Promise<void> => {
  if (!pendingTabs.size) {
    return;
  }

  const pending: Record<string, Array<number>> = {};

  pendingTabs.forEach(({ scripts }, tabId) => {
    pending[getRestorePendingKey(tabId)] = scripts;
  });

  await chrome.storage.session.set(pending);
};

/**
 * Restores the tabs left for later that were shown before they were saved,
 * so their activation found nothing to restore.
 */
const restoreShownMeanwhile = async (
  pendingTabs: TabScripts
): Promise<void> => {
  const shown = await chrome.tabs.query({ active: true });

  await Promise.all(
    shown
      .filter(({ id }) => id !== undefined && pendingTabs.has(id))
      .map(({ id }) => restoreTab(id as number))
  );
};

/**
 * Runs the scripts in a tab, if it has any to run.
 */
const restoreNow = async (
  tabId: number,
  entry?: TabEntry,
  editorWasOpen = false
): Promise<void> => {
  if (entry) {
    await inject(entry.tab, entry.scripts);
  }

  if (editorWasOpen) {
    await reopenEditor(tabId);
  }
};

/**
 * Restores active tabs immediately and defers other tabs until first shown,
 * so an update doesn't run the scripts in every tab at once.
 */
const restore = async (
  found: Promise<TabScripts>,
  knownOpenEditors?: OpenEditors
): Promise<void> => {
  const [tabScripts, openEditors] = await Promise.all([
    found,
    knownOpenEditors ?? findOpenEditors(),
  ]);
  const openEditorIds = new Set(openEditors);
  const tabsInView: TabScripts = new Map();
  const pendingTabs: TabScripts = new Map();

  tabScripts.forEach((entry, tabId) => {
    const inView = entry.tab.active || openEditorIds.has(tabId);

    if (inView) {
      tabsInView.set(tabId, entry);
    } else {
      pendingTabs.set(tabId, entry);
    }
  });

  await savePendingTabs(pendingTabs);

  const tabIds = new Set([...tabsInView.keys(), ...openEditorIds]);
  await Promise.all([
    restoreShownMeanwhile(pendingTabs),
    ...Array.from(tabIds, tabId =>
      restoreNow(tabId, tabsInView.get(tabId), openEditorIds.has(tabId))
    ),
  ]);
};

let restoring = Promise.resolve();

/**
 * Restores content scripts after an update, reload or browser startup.
 * Visible tabs and tabs with the editor open are restored now; the rest wait
 * until first shown.
 */
export const restoreOpenTabs = (openEditors?: OpenEditors): Promise<void> => {
  if (!chrome.scripting) {
    return Promise.resolve();
  }

  // Tabs are listed now, since tabs opened later get the scripts from Chrome.
  // Restores run one after another so no tab is injected twice.
  const found = findTabScripts();

  restoring = restoring
    .then(() => restore(found, openEditors))
    .catch(e => console.error('Stylebot: could not restore open tabs', e));
  return restoring;
};

/**
 * Runs the content scripts in the tab if it's on the list of tabs an update
 * left for later, then takes it off the list. A discarded tab stays on it,
 * since reloading gives it the scripts anyway.
 */
const restoreIfPending = async (tabId: number): Promise<void> => {
  const key = getRestorePendingKey(tabId);
  const { [key]: scripts } = await chrome.storage.session.get(key);

  if (!Array.isArray(scripts)) {
    return;
  }

  const tab = await chrome.tabs.get(tabId).catch(() => undefined);

  if (tab?.discarded) {
    return;
  }

  if (tab) {
    await inject(tab, scripts);
  }

  // Removed only now, so a popup opened meanwhile still waits for the inject.
  await chrome.storage.session.remove(key);
};

const restoringTabs = new Map<number, Promise<void>>();

/**
 * Puts Stylebot back into a tab an update or reload left for later, as it's
 * shown or about to be used, and resolves once its page can answer. A tab
 * already being restored isn't injected twice.
 */
export const restoreTab = (tabId: number): Promise<void> => {
  if (!chrome.scripting || !chrome.storage?.session) {
    return Promise.resolve();
  }

  let restoringTab = restoringTabs.get(tabId);

  if (!restoringTab) {
    restoringTab = restoreIfPending(tabId)
      .catch(e => console.error('Stylebot: could not restore tab', e))
      .finally(() => restoringTabs.delete(tabId));
    restoringTabs.set(tabId, restoringTab);
  }

  return restoringTab;
};
