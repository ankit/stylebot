/**
 * Runs a content script's setup unless it has already run in this document,
 * as when the browser and the background both put the script into a tab. An
 * updated or reloaded Stylebot gets its own globals, so it still runs.
 */
export const runOncePerDocument = (script: string, run: () => void): void => {
  const key = `stylebot-started-${script}`;
  const globals = globalThis as unknown as Record<string, unknown>;

  // Compared with the document, since a page's element ids are globals too.
  if (globals[key] === document) {
    return;
  }

  globals[key] = document;
  run();
};
