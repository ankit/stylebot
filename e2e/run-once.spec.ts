import type { Extension } from './fixtures';
import { test, expect } from './fixtures';
import { PAGE_URL, servePage } from './helpers';

const SITE_URL = 'https://stylebot.dev/run-once';

test.skip(
  process.env.STYLEBOT_BROWSER === 'firefox',
  'Only Chrome and Edge put the content scripts into open tabs'
);

/**
 * Runs a content script in the tab showing `url`, where the browser has
 * already run it.
 */
const runAgain = (extension: Extension, url: string, file: string) =>
  extension.evaluate(
    async ([url, file]) => {
      const tabs = await chrome.tabs.query({});
      const tab = tabs.find(tab => tab.url === url);
      await chrome.scripting.executeScript({
        target: { tabId: tab!.id! },
        files: [file],
      });
    },
    [url, file] as const
  );

const toggleEditor = (extension: Extension) =>
  extension.evaluate(async url => {
    const tabs = await chrome.tabs.query({});
    const tab = tabs.find(tab => tab.url === url);
    await chrome.tabs.sendMessage(tab!.id!, { name: 'ToggleStylebot' });
  }, PAGE_URL);

test('content scripts put into a page twice open and keep one editor', async ({
  context,
  extension,
}) => {
  await servePage(context, '<html><body><h1>Test page</h1></body></html>');
  const page = await context.newPage();
  await page.goto(PAGE_URL);
  const panel = page.locator('#stylebot .stylebot-content');

  await runAgain(extension, PAGE_URL, 'editor/index.js');
  await runAgain(extension, PAGE_URL, 'inject-css/index.js');

  await toggleEditor(extension);
  await expect(panel).toBeVisible();

  await runAgain(extension, PAGE_URL, 'editor/index.js');
  await expect(panel).toBeVisible();
  await expect(page.locator('#stylebot')).toHaveCount(1);

  await toggleEditor(extension);
  await expect(panel).toBeHidden();
});

test('a site bridge put into a page twice answers once', async ({
  context,
  extension,
}) => {
  await context.route('https://stylebot.dev/**', route =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Site</h1>' })
  );
  const page = await context.newPage();
  await page.goto(SITE_URL);
  await expect(page.locator('html')).toHaveAttribute('data-stylebot-bridge');

  await runAgain(extension, SITE_URL, 'site-bridge/index.js');

  const replies = await page.evaluate(async () => {
    let pongs = 0;
    window.addEventListener('message', ({ data }) => {
      if (data.type === 'stylebot:pong') {
        pongs++;
      }
    });
    window.postMessage({ type: 'stylebot:ping' }, window.location.origin);
    await new Promise(resolve => setTimeout(resolve, 500));

    return pongs;
  });
  expect(replies).toBe(1);
});
