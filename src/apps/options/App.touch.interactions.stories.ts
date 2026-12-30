import type { Meta, StoryObj } from '@storybook/vue';
import { expect, spyOn, within } from '@storybook/test';

import {
  optionsPage,
  seededStyles,
} from '@stylebot/storybook/fixtures/options';
import { hasTouchTarget } from '@stylebot/storybook/story-helpers';

const meta: Meta = {
  title: 'Tests/Options/Touch',
  tags: ['test'],
  parameters: { padded: false, touchscreen: true },
};

export default meta;

const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1';

const onIPhone = [
  (): void => {
    spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_USER_AGENT);
  },
];

export const TabsAcrossTheTop: StoryObj = {
  ...optionsPage('Styles', { styles: seededStyles }, async root => {
    const tabs = Array.from(root.querySelectorAll<HTMLElement>('.nav-item'));
    const tops = new Set(tabs.map(tab => tab.getBoundingClientRect().top));

    await expect(tops.size).toBe(1);

    for (const tab of tabs) {
      await expect(hasTouchTarget(tab)).toBe(true);
    }

    const content = root.querySelector('.content') as HTMLElement;

    await expect(content.getBoundingClientRect().width).toBeGreaterThan(
      window.innerWidth - 2
    );
  }),
  name: 'on a phone the sections become a row of tabs above full-width content, with touch targets',
};

export const NoBasicsOnIPhone: StoryObj = {
  render: optionsPage('Basics').render,
  loaders: onIPhone,
  name: 'on iPhone Options opens on Styles and leaves out the Basics tab',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tabs = Array.from(
      canvasElement.querySelectorAll<HTMLElement>('.nav-item')
    ).map(tab => tab.textContent?.trim());

    await expect(tabs).toEqual(['Styles', 'Version history', 'Backup']);

    const stylesTab = await canvas.findByRole('button', { name: 'Styles' });
    await expect(stylesTab).toHaveClass('active');
  },
};
