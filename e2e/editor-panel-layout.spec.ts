import { test, expect } from './fixtures';
import { openEditor } from './helpers';

const PAGE_HTML = '<!doctype html><html><body><h1>Test page</h1></body></html>';

test('corner resize persists on both docked sides', async ({
  context,
  extension,
  openPopup,
}) => {
  await context.route('http://localhost/**', route =>
    route.fulfill({ contentType: 'text/html', body: PAGE_HTML })
  );

  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost/');

  let editorRoot = await openEditor(page, openPopup);
  let panel = editorRoot.locator('.stylebot-docked');

  // The editor host overlays the page, so send the shortcut without clicking
  // through that overlay first.
  await page.keyboard.press('l');
  await expect(panel).toHaveClass(/left/);

  // On the left dock, the top-right corner follows horizontal and vertical
  // movement together. Its opposite bottom-left corner remains stationary.
  const before = (await panel.boundingBox())!;
  expect(before.x).toBeCloseTo(0, 0);
  const handle = panel.locator('.corner-handle.top-right');
  const handleBox = (await handle.boundingBox())!;
  await page.mouse.move(
    handleBox.x + handleBox.width / 2,
    handleBox.y + handleBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    handleBox.x + handleBox.width / 2 + 70,
    handleBox.y + handleBox.height / 2 + 40
  );
  await page.mouse.up();

  const resized = (await panel.boundingBox())!;
  expect(resized.width).toBeGreaterThan(before.width + 40);
  expect(resized.height).toBeLessThan(before.height - 20);
  expect(resized.y).toBeGreaterThan(before.y + 20);
  expect(resized.x).toBeCloseTo(before.x, 0);
  expect(resized.y + resized.height).toBeCloseTo(before.y + before.height, 0);

  await page.keyboard.press('c');
  await expect(panel).toBeVisible();
  await page.keyboard.press('b');
  await expect(panel).toBeVisible();

  const beforeReload = (await panel.boundingBox())!;
  await expect
    .poll(async () =>
      extension.evaluate(async () => {
        const { options } = await chrome.storage.local.get('options');
        return options.layout;
      })
    )
    .toMatchObject({
      dockLocation: 'left',
      width: Math.round(resized.width),
      height: Math.round(resized.height),
      top: Math.round(resized.y),
    });

  await page.reload();
  editorRoot = await openEditor(page, openPopup);
  panel = editorRoot.locator('.stylebot-docked');
  await expect(panel).toHaveClass(/left/);
  const afterReload = (await panel.boundingBox())!;

  expect(afterReload.x).toBeCloseTo(beforeReload.x, 0);
  expect(afterReload.y).toBeCloseTo(beforeReload.y, 0);
  expect(afterReload.width).toBeCloseTo(beforeReload.width, 0);
  expect(afterReload.height).toBeCloseTo(beforeReload.height, 0);

  // The right dock mirrors the same behavior using its top-left corner.
  await page.keyboard.press('r');
  await expect(panel).toHaveClass(/right/);
  const rightBefore = (await panel.boundingBox())!;
  expect(rightBefore.x + rightBefore.width).toBeCloseTo(
    page.viewportSize()!.width,
    0
  );
  const leftHandle = panel.locator('.corner-handle.top-left');
  const leftHandleBox = (await leftHandle.boundingBox())!;

  await page.mouse.move(
    leftHandleBox.x + leftHandleBox.width / 2,
    leftHandleBox.y + leftHandleBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    leftHandleBox.x + leftHandleBox.width / 2 - 50,
    leftHandleBox.y + leftHandleBox.height / 2 + 30
  );
  await page.mouse.up();

  const rightResized = (await panel.boundingBox())!;
  expect(rightResized.width).toBeGreaterThan(rightBefore.width + 30);
  expect(rightResized.height).toBeLessThan(rightBefore.height - 20);
  expect(rightResized.y).toBeGreaterThan(rightBefore.y + 20);
  expect(rightResized.x + rightResized.width).toBeCloseTo(
    rightBefore.x + rightBefore.width,
    0
  );
  expect(rightResized.y + rightResized.height).toBeCloseTo(
    rightBefore.y + rightBefore.height,
    0
  );
});
