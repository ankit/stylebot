import type { StylebotOptions } from '@stylebot/types';
import { defaultOptions } from '@stylebot/settings';
/**
 * Layers stored options over the defaults so keys added in later releases
 * (e.g. appearance) resolve on profiles whose options predate them.
 */
export const getAll = async (): Promise<StylebotOptions> => {
  const items = await chrome.storage.local.get('options');
  const options: StylebotOptions = { ...defaultOptions, ...items['options'] };
  // Older installs may have used floating or separate-window layouts. Keep
  // their saved width and dock side, but normalize the panel to a hard dock.
  const dockLocation =
    options.layout.dockLocation === 'left' ? 'left' : 'right';
  const legacyFloating = (
    options.layout as StylebotOptions['layout'] & {
      floating?: { width?: number; height?: number; top?: number };
    }
  ).floating;
  const layout = Object.fromEntries(
    Object.entries(options.layout).filter(
      ([key]) => key !== 'window' && key !== 'floating'
    )
  ) as StylebotOptions['layout'];
  const legacyWidth =
    typeof legacyFloating?.width === 'number'
      ? legacyFloating.width
      : undefined;
  const legacyHeight =
    typeof legacyFloating?.height === 'number'
      ? legacyFloating.height
      : undefined;
  const legacyTop =
    typeof legacyFloating?.top === 'number' ? legacyFloating.top : undefined;

  return {
    ...options,
    layout: {
      ...layout,
      ...(legacyWidth !== undefined ? { width: legacyWidth } : {}),
      ...(layout.height === undefined && legacyHeight !== undefined
        ? { height: legacyHeight }
        : {}),
      ...(layout.top === undefined && legacyTop !== undefined
        ? { top: legacyTop }
        : {}),
      dockLocation,
    },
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
        const floating = layout.floating as
          | { width?: unknown; height?: unknown; top?: unknown }
          | undefined;
        const normalized = Object.fromEntries(
          Object.entries(layout).filter(
            ([name]) => name !== 'window' && name !== 'floating'
          )
        );
        if (typeof floating?.width === 'number') {
          normalized.width = floating.width;
        }
        if (
          typeof normalized.height !== 'number' &&
          typeof floating?.height === 'number'
        ) {
          normalized.height = floating.height;
        }
        if (
          typeof normalized.top !== 'number' &&
          typeof floating?.top === 'number'
        ) {
          normalized.top = floating.top;
        }
        normalized.dockLocation =
          normalized.dockLocation === 'left' ? 'left' : 'right';
        options.layout = normalized;
      }

      if (JSON.stringify(options) !== JSON.stringify(stored)) {
        await chrome.storage.local.set({ options });
      }
    });

  return pendingWrite;
};
