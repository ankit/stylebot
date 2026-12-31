import type { BrowserContext, Locator, Page } from '@playwright/test';
import { test, expect } from './fixtures';
import {
  PAGE_URL,
  openEditor,
  pickElement,
  seedStyles,
  servePage,
} from './helpers';

const PAGE_HTML = `
  <!doctype html>
  <html>
    <body>
      <h1>Test page</h1>
    </body>
  </html>
`;

const GOOGLE_FONTS = [
  'Playfair Display',
  'Lora',
  'Merriweather',
  'Zen Kurenaido',
];

const requestedFamily = (url: string): string =>
  decodeURIComponent(
    new URL(url).searchParams.get('family')?.split(':')[0] ?? ''
  ).replace(/\+/g, ' ');

const fontFaceFor = (family: string): string => `
  @font-face {
    font-family: '${family}';
    font-style: normal;
    font-weight: 400;
    src: url(https://fonts.gstatic.com/s/test.woff2) format('woff2');
  }
`;

const setup = async (
  context: BrowserContext,
  openPopup: Parameters<typeof openEditor>[1]
): Promise<{ page: Page; font: Locator }> => {
  await servePage(context, PAGE_HTML);
  await context.route('https://fonts.googleapis.com/**', route => {
    const family = requestedFamily(route.request().url());

    return GOOGLE_FONTS.includes(family)
      ? route.fulfill({ contentType: 'text/css', body: fontFaceFor(family) })
      : route.fulfill({ status: 400, body: '' });
  });

  const page = await context.newPage();
  await page.goto(PAGE_URL);
  const editorRoot = await openEditor(page, openPopup);
  await pickElement(page, editorRoot, 'h1');

  return { page, font: page.locator('.font-family-input') };
};

const enterFont = async (font: Locator, value: string): Promise<void> => {
  await font.fill(value);
  await font.press('Enter');
};

const savedStylesheet = (page: Page) =>
  page.locator('style[id^="stylebot-css-"]').first();

test('entering a Google Font applies it and imports its font face', async ({
  context,
  openPopup,
}) => {
  const { page, font } = await setup(context, openPopup);

  await enterFont(font, 'Playfair Display');

  await expect(page.locator('h1')).toHaveCSS('font-family', /Playfair Display/);
  await expect
    .poll(() => savedStylesheet(page).textContent())
    .toContain('@font-face');
  await expect
    .poll(() => savedStylesheet(page).textContent())
    .toContain('Playfair');
});

test('a font outside Google Fonts is applied as typed without an import', async ({
  context,
  openPopup,
}) => {
  const { page, font } = await setup(context, openPopup);

  await enterFont(font, 'Nonexistent Font');

  await expect(page.locator('h1')).toHaveCSS('font-family', /Nonexistent Font/);
  await expect
    .poll(() => savedStylesheet(page).textContent())
    .not.toContain('@font-face');
});

test('a font typed in another case is imported under its Google Fonts name', async ({
  context,
  openPopup,
}) => {
  const { page, font } = await setup(context, openPopup);

  await enterFont(font, 'lora');

  await expect(page.locator('h1')).toHaveCSS('font-family', /lora/);
  await expect
    .poll(() => savedStylesheet(page).textContent())
    .toContain('@font-face');
});

test('a comma-separated font stack is applied intact', async ({
  context,
  openPopup,
}) => {
  const { page, font } = await setup(context, openPopup);

  await enterFont(font, 'Lora, Georgia, serif');

  await expect(page.locator('h1')).toHaveCSS(
    'font-family',
    'Lora, Georgia, serif'
  );
});

test('an existing font stack can be edited directly', async ({
  context,
  extension,
  openPopup,
}) => {
  await seedStyles(extension, {
    localhost: {
      css: 'html body h1 { font-family: "Playfair Display", Georgia, serif; }',
      enabled: true,
    },
  });

  const { page, font } = await setup(context, openPopup);

  await expect(font).toHaveValue('"Playfair Display", Georgia, serif');
  await enterFont(font, 'Lora, Georgia, serif');
  await expect(page.locator('h1')).toHaveCSS(
    'font-family',
    'Lora, Georgia, serif'
  );
});

test('font suggestions align with the input and close on typing or selection', async ({
  context,
  openPopup,
}) => {
  const { page, font } = await setup(context, openPopup);
  const panel = page.locator('.anchored-menu-panel');
  const inputLeft = async (): Promise<number> =>
    (await font.boundingBox())?.x ?? Number.NaN;
  const panelLeft = async (): Promise<number> =>
    (await panel.boundingBox())?.x ?? Number.NaN;

  await font.focus();
  await expect(panel).toBeVisible();
  expect(await panelLeft()).toBeCloseTo(await inputLeft(), 0);

  // An already-focused empty input toggles the suggestions on each click.
  await font.click();
  await expect(panel).toBeHidden();
  await font.click();
  await expect(panel).toBeVisible();

  await font.fill('ser');
  await expect(panel).toBeHidden();

  await font.fill('');
  await expect(panel).toBeVisible();

  await page.getByRole('menuitem', { name: 'sans-serif' }).click();
  await expect(panel).toBeHidden();
  await expect(font).toHaveValue('sans-serif');
  await expect(page.locator('h1')).toHaveCSS('font-family', /sans-serif/);
});

test('header close and more actions are white, larger, and do not overlap', async ({
  context,
  openPopup,
}) => {
  const { page } = await setup(context, openPopup);
  const buttons = page.locator('.window-actions .icon-button');

  await expect(buttons).toHaveCount(2);
  const more = await buttons.nth(0).boundingBox();
  const close = await buttons.nth(1).boundingBox();

  expect(more).not.toBeNull();
  expect(close).not.toBeNull();
  expect(more!.width).toBeGreaterThanOrEqual(32);
  expect(more!.height).toBeGreaterThanOrEqual(32);
  expect(close!.width).toBeGreaterThanOrEqual(32);
  expect(close!.height).toBeGreaterThanOrEqual(32);
  expect(more!.x + more!.width).toBeLessThanOrEqual(close!.x);
  expect(
    await buttons.nth(0).evaluate(element => getComputedStyle(element).color)
  ).toBe('rgb(255, 255, 255)');
  expect(
    await buttons.nth(1).evaluate(element => getComputedStyle(element).color)
  ).toBe('rgb(255, 255, 255)');
});
