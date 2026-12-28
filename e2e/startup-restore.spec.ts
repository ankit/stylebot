import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Extension } from './fixtures';
import { test, expect } from './fixtures';
import { seedStyles, startTestServer } from './helpers';

const DIST_PATH = path.resolve(__dirname, '..', 'dist');
const PAGE_HTML = `<!doctype html><html><body><h1>Test page</h1></body></html>`;
const GREEN = 'rgb(0, 128, 0)';

test('a browser startup puts Stylebot into tabs that loaded without it, without reloading them', async ({
  engine,
}, testInfo) => {
  test.skip(
    process.env.STYLEBOT_BROWSER === 'firefox',
    'Fires onStartup through the event dispatch of Chrome and Edge'
  );
  test.setTimeout(120_000);

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stylebot-startup-'));
  const server = await startTestServer({
    '/': PAGE_HTML,
    '/background': PAGE_HTML,
  });
  const context = await engine.launch(path.join(root, 'profile'), {
    headless: testInfo.project.use.headless ?? true,
    viewport: null,
    colorScheme: null,
  });

  /**
   * The id of the tab showing `url`.
   */
  const tabId = (extension: Extension, url: string) =>
    extension.evaluate(async url => {
      const tabs = await chrome.tabs.query({});
      return tabs.find(tab => tab.url === url)!.id!;
    }, url);

  /**
   * Whether the page at `url` answers Stylebot.
   */
  const answers = (extension: Extension, url: string) =>
    tabId(extension, url).then(id =>
      extension.evaluate(
        id =>
          chrome.tabs
            .sendMessage(id, { name: 'GetCanStylePage' })
            .then(canStyle => canStyle === true)
            .catch(() => false),
        id
      )
    );

  const activate = (extension: Extension, url: string) =>
    tabId(extension, url).then(id =>
      extension.evaluate(id => chrome.tabs.update(id, { active: true }), id)
    );

  try {
    await context.route('https://stylebot.dev/**', route =>
      route.fulfill({ contentType: 'text/html', body: '' })
    );

    const activeUrl = `${server.baseUrl}/`;
    const backgroundUrl = `${server.baseUrl}/background`;

    // Opened before the extension loads, so neither gets its content scripts.
    const background = await context.newPage();
    await background.goto(backgroundUrl);
    const page = await context.newPage();
    await page.goto(activeUrl);

    const extension = await engine.loadExtension(context, DIST_PATH);

    await test.step('the tabs are open without Stylebot', async () => {
      // Installing opens the welcome tab, under a locale path in some
      // languages, which takes the focus.
      await expect
        .poll(() =>
          extension.evaluate(async () => {
            const tabs = await chrome.tabs.query({});
            return tabs.filter(tab =>
              /stylebot\.dev\/(.+\/)?welcome/.test(tab.url ?? '')
            ).length;
          })
        )
        .toBe(1);
      await seedStyles(extension, {
        localhost: { css: `h1 { color: ${GREEN}; }`, enabled: true },
      });
      await activate(extension, activeUrl);

      expect(await answers(extension, activeUrl)).toBe(false);
      expect(await answers(extension, backgroundUrl)).toBe(false);
      await expect(page.locator('h1')).not.toHaveCSS('color', GREEN);
      await page.evaluate(() => {
        (window as unknown as { marker: boolean }).marker = true;
      });
    });

    await test.step('the browser starts up', async () => {
      await extension.evaluate(() => {
        // Chrome's events expose the dispatch its own bindings call.
        const event = chrome.runtime.onStartup as unknown as {
          dispatch: () => void;
        };
        event.dispatch();
      });
    });

    await test.step('the active tab answers after dispatch, without a reload', async () => {
      await expect.poll(() => answers(extension, activeUrl)).toBe(true);
      await expect(page.locator('h1')).toHaveCSS('color', GREEN);
      expect(
        await page.evaluate(
          () => (window as unknown as { marker?: boolean }).marker
        )
      ).toBe(true);
    });

    await test.step('a background tab is left alone until it is shown', async () => {
      expect(await answers(extension, backgroundUrl)).toBe(false);

      await activate(extension, backgroundUrl);
      await expect.poll(() => answers(extension, backgroundUrl)).toBe(true);
      await expect(background.locator('h1')).toHaveCSS('color', GREEN);
    });

    await test.step('a reloaded Stylebot runs again where its last copy ran', async () => {
      await extension.evaluate(() => {
        (globalThis as unknown as { isOld: boolean }).isOld = true;
      });
      const reloaded = await engine.loadExtension(context, DIST_PATH);
      expect(reloaded.id).toBe(extension.id);
      await expect
        .poll(() =>
          reloaded.evaluate(() => !('isOld' in globalThis)).catch(() => false)
        )
        .toBe(true);

      await expect.poll(() => answers(reloaded, backgroundUrl)).toBe(true);
      await activate(reloaded, activeUrl);
      await expect.poll(() => answers(reloaded, activeUrl)).toBe(true);
    });
  } finally {
    await context.close().catch(() => {});
    await server.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
