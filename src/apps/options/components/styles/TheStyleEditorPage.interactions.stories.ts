import type { Meta, StoryObj } from '@storybook/vue';
import { expect, waitFor, within } from '@storybook/test';

import type Vue from 'vue';
import type { Store } from 'vuex';
import type { OptionsState } from '@stylebot/storybook/fixtures/options-store';
import {
  optionsPage,
  seededStyles,
} from '@stylebot/storybook/fixtures/options';
import { user } from '@stylebot/storybook/story-helpers';

import TheStyleEditorPage from './TheStyleEditorPage.vue';

const meta: Meta = {
  title: 'Tests/Options/Style editor',
  tags: ['test'],
  component: TheStyleEditorPage,
  parameters: { padded: false },
};

export default meta;

const URL = 'reader.example.org';

const optionsStore = (root: HTMLElement) =>
  (root.querySelector('.editor-page') as unknown as { __vue__: Vue }).__vue__
    .$store as Store<OptionsState>;

const openStyleEditor = async (root: HTMLElement) => {
  const row = Array.from(root.querySelectorAll<HTMLElement>('.list-item')).find(
    el => el.textContent?.includes(URL)
  ) as HTMLElement;

  await user.click(row.querySelector('.title') as HTMLElement);
  await waitFor(() => expect(root.querySelector('.editor-page')).toBeVisible());
};

const styleEditor = optionsPage(
  'Styles',
  { styles: seededStyles },
  openStyleEditor
);

const editCss = async (css: string) => {
  window.postMessage({ type: 'stylebotMonacoIframeCssUpdated', css }, '*');
  await new Promise(resolve => setTimeout(resolve, 50));
};

export const SaveShortcut: StoryObj = {
  ...styleEditor,
  name: 'Ctrl+S saves like the Save button, from the page or the code editor',
  play: async context => {
    await styleEditor.play?.(context);
    const { canvasElement, step } = context;

    const canvas = within(canvasElement);
    const store = optionsStore(canvasElement);

    await step('Ctrl+S in the URL field saves the edit', async () => {
      await editCss('body { max-width: 640px; }');
      await user.click(canvas.getByPlaceholderText('example.com'));
      await user.keyboard('{Control>}s{/Control}');

      await waitFor(() =>
        expect(store.state.styles[URL].css).toBe('body { max-width: 640px; }')
      );
    });

    await step('Ctrl+S in the code editor saves the edit', async () => {
      await editCss('body { max-width: 600px; }');
      window.postMessage({ type: 'stylebotSavePressed' }, '*');

      await waitFor(() =>
        expect(store.state.styles[URL].css).toBe('body { max-width: 600px; }')
      );
    });
  },
};
