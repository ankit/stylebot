import type { Meta, StoryObj } from '@storybook/vue';
import { expect, spyOn, waitFor, within } from '@storybook/test';

import {
  gallerySuggestions,
  optionsStyle,
  popup,
  profiledStyle,
  style,
} from '@stylebot/storybook/fixtures/popup';
import { findOpenMenu, user } from '@stylebot/storybook/story-helpers';

const meta: Meta = {
  title: 'Tests/Browser Action/Touch',
  tags: ['test'],
  parameters: { padded: false, touchscreen: true },
};

export default meta;

const twoProfiles = popup({
  styles: [profiledStyle('example.com')],
  defaultStyle: profiledStyle('example.com'),
});

const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1';

/**
 * A popup as wide as the screen gives it, without the story's own frame.
 */
const unframed = (story: StoryObj): StoryObj => ({
  ...story,
  render: () => ({
    ...(story.render as () => Record<string, unknown>)(),
    template: '<app />',
  }),
});

const phonePopup = unframed(twoProfiles);

const onIPhone = (story: StoryObj): StoryObj => ({
  ...unframed(story),
  // Before render, since the popup reads it once as it starts.
  loaders: [
    () => {
      spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_USER_AGENT);
      spyOn(window, 'close').mockImplementation(() => undefined);
    },
  ],
});

const iPhonePopup = onIPhone(twoProfiles);

const iPhoneOptions = onIPhone(
  popup({
    styles: [optionsStyle('example.com')],
    defaultStyle: optionsStyle('example.com'),
    gallery: { suggestions: gallerySuggestions },
  })
);

const iPhoneGallery = onIPhone(
  popup({
    styles: [profiledStyle('example.com')],
    defaultStyle: profiledStyle('example.com'),
    gallery: { suggestions: gallerySuggestions },
  })
);

export const FillsPhone: StoryObj = {
  ...iPhonePopup,
  name: 'on iPhone the popup fills the sheet and shows only the applied profile’s actions, without hover',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const popupRoot = canvasElement.querySelector('.popup') as HTMLElement;

    await canvas.findByRole('radio', { name: 'Default' });

    await expect(popupRoot.getBoundingClientRect().width).toBeGreaterThan(
      window.innerWidth - 2
    );

    const actions = canvas.getAllByRole('button', { name: 'Profile actions' });

    await expect(actions).toHaveLength(1);

    for (const button of actions) {
      await expect(getComputedStyle(button).opacity).toBe('1');
      await expect(
        button.getBoundingClientRect().height
      ).toBeGreaterThanOrEqual(32);
    }

    const row = canvas.getByRole('radio', { name: 'Dark' });

    await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  },
};

export const KeepsWidthOnIPad: StoryObj = {
  ...phonePopup,
  name: 'on iPad the popup keeps its width in a narrow popover rather than shrinking to its content',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const popupRoot = canvasElement.querySelector('.popup') as HTMLElement;

    await canvas.findByRole('radio', { name: 'Default' });

    await expect(popupRoot.getBoundingClientRect().width).toBe(320);
  },
};

export const NoEditorOnIPhone: StoryObj = {
  ...iPhonePopup,
  name: 'on iPhone the popup offers no way into the editor: no Edit button, Edit item or Create profile',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await canvas.findByRole('radio', { name: 'Default' });

    await expect(
      canvas.queryByRole('button', { name: /^Edit Default/ })
    ).toBeNull();
    await expect(
      canvas.queryByRole('button', { name: 'Create profile' })
    ).toBeNull();

    const row = canvas.getByRole('radio', { name: 'Default' }).parentElement!;

    await user.click(
      within(row).getByRole('button', { name: 'Profile actions' })
    );

    const menu = await findOpenMenu(within(row));

    await expect(
      within(menu).getByRole('menuitem', { name: 'Rename' })
    ).toBeInTheDocument();
    await expect(
      within(menu).queryByRole('menuitem', { name: 'Edit' })
    ).toBeNull();
  },
};

export const GalleryInStyleList: StoryObj = {
  ...iPhoneGallery,
  name: 'on iPhone the Gallery row ends the list of styles, and opens the site’s styles and back',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = await canvas.findByRole('button', {
      name: /Styles in Gallery/,
    });
    const list = canvasElement.querySelector('.profile-list') as HTMLElement;

    await expect(list.lastElementChild).toBe(row);

    await user.click(row);
    await canvas.findByText('Tokyo Night');
    await expect(canvas.queryByRole('radio')).toBeNull();

    await user.click(canvas.getByRole('button', { name: 'Back' }));
    await canvas.findByRole('radio', { name: 'Default' });
    await expect(canvas.queryByText('Tokyo Night')).toBeNull();
  },
};

export const NativeOptions: StoryObj = {
  ...iPhoneOptions,
  name: 'on iPhone a style’s options sit in their own card, with the system’s own menus',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const accent = (await canvas.findByRole('combobox', {
      name: 'Accent',
    })) as HTMLSelectElement;

    await expect(accent.closest('.profile-options')).toBeNull();
    await expect(accent.value).toBe('mauve');

    await user.selectOptions(accent, 'blue');
    await waitFor(() =>
      expect(accent.parentElement).toHaveTextContent(/^Blue/)
    );
    await expect(accent.value).toBe('blue');

    const rounded = canvas.getByRole('checkbox', { name: 'Rounded corners' });

    await user.click(rounded);
    await waitFor(() => expect(rounded).toBeChecked());
  },
};

export const SeveralStyles: StoryObj = {
  ...onIPhone(
    popup({
      tabUrl: 'https://www.example.com/article',
      styles: [style('www.example.com'), profiledStyle('*.example.com')],
      defaultStyle: style('www.example.com'),
      gallery: { suggestions: gallerySuggestions },
    })
  ),
  name: 'on iPhone each of several matching styles ends in its switch, which a tap on its url flips',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const broader = await canvas.findByRole('checkbox', {
      name: '*.example.com',
    });
    const profile = canvas.getByRole('combobox', { name: '*.example.com' });
    const control = broader.parentElement!.querySelector('.track') ?? broader;

    await expect(control.getBoundingClientRect().left).toBeGreaterThan(
      profile.getBoundingClientRect().right
    );

    await user.click(canvas.getByText('*.example.com'));
    await waitFor(() => expect(broader).not.toBeChecked());
  },
};

export const LinksCard: StoryObj = {
  ...iPhonePopup,
  name: 'on iPhone Options and Send feedback are the last card, with no Help and no menu in the header',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const options = await canvas.findByRole('button', { name: 'Options' });

    await expect(canvas.queryByRole('button', { name: 'Help' })).toBeNull();
    await expect(
      canvas.getByRole('button', { name: 'Send feedback' })
    ).toBeVisible();
    await expect(options.getBoundingClientRect().height).toBeGreaterThanOrEqual(
      44
    );
    await expect(canvas.queryByRole('button', { name: 'More' })).toBeNull();
  },
};

export const InstallsFromGallery: StoryObj = {
  ...iPhoneGallery,
  name: 'on iPhone picking a Gallery style closes the menu to show it, and the menu opened again installs it from its row',
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const pick = (name: RegExp) => canvas.findByRole('button', { name });

    await user.click(await pick(/Styles in Gallery/));

    await step('previews one style at a time', async () => {
      await user.click(await pick(/Tokyo Night/));
      await expect(await pick(/Tokyo Night/)).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      await waitFor(() => expect(window.close).toHaveBeenCalled());

      await user.click(await pick(/Paper/));
      await expect(await pick(/Paper/)).toHaveAttribute('aria-pressed', 'true');
      await expect(await pick(/Tokyo Night/)).toHaveAttribute(
        'aria-pressed',
        'false'
      );
      await expect(
        canvas.getAllByRole('button', { name: 'Install' })
      ).toHaveLength(1);
    });

    await step('installs it', async () => {
      const install = canvas.getByRole('button', { name: 'Install' });

      await waitFor(() => expect(install).toBeEnabled());
      await user.click(install);
      await canvas.findByRole('radio', { name: 'Default' });
      await expect(await pick(/Styles in Gallery/)).toHaveTextContent('1');
    });
  },
};
