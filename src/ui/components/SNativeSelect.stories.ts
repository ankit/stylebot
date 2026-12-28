import type { Meta } from '@storybook/vue';

import SNativeSelect from './SNativeSelect.vue';
import { playground } from '@stylebot/storybook/story-helpers';

const meta: Meta = {
  title: 'Primitives/Inputs/SNativeSelect',
  component: SNativeSelect,
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
  },
  args: {
    value: 'light',
    label: 'Mode',
  },
};

export default meta;

export const Playground = playground(
  { SNativeSelect },
  '<s-native-select v-model="value" :label="label" :choices="choices" />',
  () => ({
    choices: [
      { value: 'system', label: 'System' },
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' },
    ],
  })
);
