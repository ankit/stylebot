import type { StylebotOptions } from '@stylebot/types';
import { defaultOptions } from '@stylebot/settings';
/**
 * Layers stored options over the defaults so keys added in later releases
 * (e.g. `appearance`) resolve on profiles whose options predate them.
 */
export const getAll = async (): Promise<StylebotOptions> => {
  const items = await chrome.storage.local.get('options');
  const options: StylebotOptions = { ...defaultOptions, ...items['options'] };
  // Older settings may still contain a separate-window position. Strip it
  // while normalizing any retired dock location to the in-page right dock.
  const dockLocation =
    options.layout.dockLocation === 'left' ||
    options.layout.dockLocation === 'floating'
      ? options.layout.dockLocation
      : 'right';
  const layout = Object.fromEntries(
    Object.entries(options.layout).filter(([key]) => key !== 'window')
  ) as StylebotOptions['layout'];

  return {
    ...options,
    layout: { ...layout, dockLocation },
  };
};

export const get = async (
  name: keyof StylebotOptions
): Promise<StylebotOptions[keyof StylebotOptions]> => {
  const options = await getAll();
  return options[name];
};

/**
 * Chains writes so each set() reads options only after the prior one
 * finished, preventing concurrent writes from clobbering each other.
 */
let pendingWrite = Promise.resolve();

/**
 * Resolves once the writes made so far have landed.
 */
export const waitForPendingWrites = (): Promise<void> => pendingWrite;

export const set = (
  name: keyof StylebotOptions,
  value: StylebotOptions[keyof StylebotOptions]
): Promise<void> => {
  pendingWrite = pendingWrite
    .catch(() => undefined)
    .then(async () => {
      const options = {
        ...(await getAll()),
        [name]: value,
      };

      await chrome.storage.local.set({ options });
    });

  return pendingWrite;
};

/**
 * Drops stored keys that are no longer part of StylebotOptions so retired
 * options don't linger in storage.
 */
export const pruneRetired = (): Promise<void> => {
  pendingWrite = pendingWrite
    .catch(() => undefined)
    .then(async () => {
      const items = await chrome.storage.local.get('options');
      const stored = items['options'];
      if (!stored) {
        return;
      }

      const options = Object.fromEntries(
        Object.entries(stored).filter(([name]) => name in defaultOptions)
      );
      const layout = options.layout as Record<string, unknown> | undefined;

      if (layout) {
        options.layout = Object.fromEntries(
          Object.entries(layout).filter(([name]) => name !== 'window')
        );
      }

      if (JSON.stringify(options) !== JSON.stringify(stored)) {
        await chrome.storage.local.set({ options });
      }
    });

  return pendingWrite;
};
