import type { Meta, StoryObj } from '@storybook/vue';
import { expect, waitFor, within } from '@storybook/test';

import TheWindowActions from './TheWindowActions.vue';
import { editor, WITH_RULE } from '@stylebot/storybook/fixtures/editor';
import {
  openEditorMenu,
  pressKey,
  storeOf,
  user,
} from '@stylebot/storybook/story-helpers';

const meta: Meta = {
  title: 'Tests/Editor/Window actions',
  tags: ['test'],
  component: TheWindowActions,
  parameters: { padded: false },
};

export default meta;

const panel = (root: HTMLElement) => root.querySelector('.stylebot');
const content = (root: HTMLElement) => root.querySelector('.stylebot-content');
const shortcutsView = (root: HTMLElement) =>
  root.querySelector('.keyboard-shortcuts-view');

export const DockInPageFromOptionsMenu: StoryObj = {
  ...editor(WITH_RULE),
  name: 'docks the panel left or right in the page from the More actions menu',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const store = storeOf(canvasElement);

    await expect(panel(canvasElement)).toHaveClass('right');

    const menu = await openEditorMenu(canvas, 'More actions');
    await user.click(
      within(menu).getByRole('button', { name: 'Dock left in page' })
    );

    await expect(store.state.options.layout.dockLocation).toBe('left');
    await waitFor(() => expect(panel(canvasElement)).toHaveClass('left'));
    await expect(canvas.queryByRole('menu')).toBeNull();

    await openEditorMenu(canvas, 'More actions');
    await user.click(
      canvas.getByRole('button', { name: 'Dock right in page' })
    );
    await expect(store.state.options.layout.dockLocation).toBe('right');
    await waitFor(() => expect(panel(canvasElement)).toHaveClass('right'));
  },
};

export const DockShortcuts: StoryObj = {
  ...editor(WITH_RULE),
  name: 'l and r dock the panel left and right in the page',
  play: async ({ canvasElement }) => {
    const store = storeOf(canvasElement);

    await pressKey('l');
    await expect(store.state.options.layout.dockLocation).toBe('left');
    await waitFor(() => expect(panel(canvasElement)).toHaveClass('left'));

    await pressKey('r');
    await expect(store.state.options.layout.dockLocation).toBe('right');
    await waitFor(() => expect(panel(canvasElement)).toHaveClass('right'));
  },
};

export const AdjustPageLayout: StoryObj = {
  ...editor(WITH_RULE),
  name: 'a pushes the page aside, reserving room in the body, and toggles it back',
  play: async ({ canvasElement }) => {
    const store = storeOf(canvasElement);

    await pressKey('a');
    await expect(store.state.options.layout.adjustPageLayout).toBe(true);
    await waitFor(() =>
      expect(document.body.style.width).toMatch(/^calc\(100% - \d+px\)$/)
    );

    await pressKey('a');
    await expect(store.state.options.layout.adjustPageLayout).toBe(false);
    await waitFor(() => expect(document.body.style.width).toBe(''));
  },
};

export const CloseButton: StoryObj = {
  ...editor(WITH_RULE),
  name: 'the close button closes the editor',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const store = storeOf(canvasElement);

    await user.click(canvas.getByRole('button', { name: 'Close' }));

    await expect(store.state.visible).toBe(false);
    await waitFor(() => expect(content(canvasElement)).toBeNull());
  },
};

export const EscapeClosesEditor: StoryObj = {
  ...editor(WITH_RULE),
  name: 'Escape closes the editor',
  play: async ({ canvasElement }) => {
    await pressKey('Escape');
    await waitFor(() => expect(content(canvasElement)).toBeNull());
  },
};

export const EscapeClosesMenuBeforeEditor: StoryObj = {
  ...editor(WITH_RULE),
  name: 'Escape closes an open header menu before the editor',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await openEditorMenu(canvas, 'More actions');

    await pressKey('Escape');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await expect(content(canvasElement)).toBeInTheDocument();

    await pressKey('Escape');
    await waitFor(() => expect(content(canvasElement)).toBeNull());
  },
};

export const ShortcutsViewViaShortcut: StoryObj = {
  ...editor(WITH_RULE),
  name: '? opens the shortcuts view and stops inspecting; Escape closes only the view',
  play: async ({ canvasElement }) => {
    const store = storeOf(canvasElement);

    await pressKey('i');
    await expect(store.state.inspecting).toBe(true);

    await pressKey('?');
    await waitFor(() => expect(shortcutsView(canvasElement)).toBeVisible());
    await expect(store.state.inspecting).toBe(false);

    await pressKey('Escape');
    await waitFor(() => expect(shortcutsView(canvasElement)).toBeNull());
    await expect(content(canvasElement)).toBeInTheDocument();
  },
};

export const ShortcutsViewViaMenu: StoryObj = {
  ...editor(WITH_RULE),
  name: 'the More actions menu opens the shortcuts view and its back button dismisses it',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const menu = await openEditorMenu(canvas, 'More actions');
    await user.click(
      within(menu).getByRole('menuitem', { name: /Keyboard shortcuts/ })
    );
    await waitFor(() => expect(shortcutsView(canvasElement)).toBeVisible());

    await user.click(
      within(shortcutsView(canvasElement) as HTMLElement).getByRole('button', {
        name: 'Back',
      })
    );
    await waitFor(() => expect(shortcutsView(canvasElement)).toBeNull());
  },
};
