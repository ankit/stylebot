import type { Meta, StoryObj } from '@storybook/vue';

import TheStylebotApp from './TheStylebotApp.vue';
import { editor, WITH_RULE } from '@stylebot/storybook/fixtures/editor';
import { collapseAllCards } from '@stylebot/storybook/story-helpers';

const meta: Meta = {
  title: 'Editor/Panel',
  component: TheStylebotApp,
  parameters: { padded: false },
};

export default meta;

export const BasicEmpty = editor();

export const BasicWithRule = editor(WITH_RULE);

/* Sections remember being collapsed, so it happens through the headers,
   as a user would. */
export const BasicSectionsCollapsed: StoryObj = {
  ...editor(WITH_RULE),
  play: ({ canvasElement }) => collapseAllCards(canvasElement),
};

export const Code = editor({ ...WITH_RULE, options: { mode: 'code' } });
