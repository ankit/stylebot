import { test, expect, type Extension } from './fixtures';
import { PAGE_URL, seedStyles, servePage } from './helpers';

const PAGE_HTML = `
  <!doctype html>
  <html>
    <body>
      <h1>Test page</h1>
    </body>
  </html>
`;

const STYLE = { css: 'h1 { color: rgb(255, 0, 128); }', enabled: true };

const getBadge = (extension: Extension, url: string) =>
  extension.evaluate(async pageUrl => {
    const tabs = await chrome.tabs.query({});
    const tab = tabs.find(({ url: tabUrl }) => tabUrl === pageUrl);

    return chrome.action.getBadgeText({ tabId: tab?.id });
  }, url);

const setBadgeOption = (extension: Extension, value: boolean) =>
  extension.evaluate(async activeStyleBadge => {
    const { options } = await chrome.storage.local.get('options');

    await chrome.storage.local.set({
      options: { ...options, activeStyleBadge },
    });
  }, value);

test('the toolbar icon counts the styles on a page while the option is on', async ({
  context,
  extension,
}) => {
  await servePage(context, PAGE_HTML);
  await seedStyles(extension, { localhost: STYLE });

  const page = await context.newPage();
  await page.goto(PAGE_URL);
  await expect(page.locator('h1')).toHaveCSS('color', 'rgb(255, 0, 128)');
  await expect.poll(() => getBadge(extension, PAGE_URL)).toBe('');

  await setBadgeOption(extension, true);
  await expect.poll(() => getBadge(extension, PAGE_URL)).toBe('1');

  await page.reload();
  await expect(page.locator('h1')).toHaveCSS('color', 'rgb(255, 0, 128)');
  await expect.poll(() => getBadge(extension, PAGE_URL)).toBe('1');

  await seedStyles(extension, { localhost: { ...STYLE, enabled: false } });
  await expect.poll(() => getBadge(extension, PAGE_URL)).toBe('');

  await seedStyles(extension, { localhost: STYLE });
  await expect.poll(() => getBadge(extension, PAGE_URL)).toBe('1');

  await setBadgeOption(extension, false);
  await expect.poll(() => getBadge(extension, PAGE_URL)).toBe('');
});
