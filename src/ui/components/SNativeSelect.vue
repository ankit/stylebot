<template>
  <span class="native-select">
    <span class="native-select-value" aria-hidden="true">{{ text }}</span>
    <chevron-up-down-icon class="native-select-chevron" :size="14" />

    <select
      class="native-select-control"
      :aria-label="label"
      :value="value"
      @change="$emit('change', $event.target.value)"
    >
      <option
        v-for="choice in choices"
        :key="choice.value"
        :value="choice.value"
        :selected="choice.value === value"
      >
        {{ choice.label }}
      </option>
    </select>
  </span>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';

import { ChevronUpDownIcon } from '@stylebot/icons';

type Choice = { value: string; label: string };

/**
 * A dropdown whose list the system draws, such as the iPhone's own menu. It
 * looks like an iOS settings value: muted text beside a double chevron.
 */
export default Vue.extend({
  name: 'SNativeSelect',

  components: {
    ChevronUpDownIcon,
  },

  model: {
    prop: 'value',
    event: 'change',
  },

  props: {
    value: {
      type: String,
      required: true,
    },

    label: {
      type: String,
      required: true,
    },

    choices: {
      type: Array as PropType<Array<Choice>>,
      required: true,
    },
  },

  computed: {
    text(): string {
      const current = this.choices.find(({ value }) => value === this.value);

      return current?.label ?? this.value;
    },
  },
});
</script>

<style lang="scss" scoped>
.native-select {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  min-height: 44px;
  color: var(--text-muted);

  &:focus-within:has(:focus-visible) {
    border-radius: 6px;
    outline: 2px solid var(--accent);
  }
}

.native-select-value {
  @include truncate;

  min-width: 0;
}

.native-select-chevron {
  flex: none;
}

.native-select-control {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  font-size: 16px;
  opacity: 0;
  cursor: pointer;
}
</style>
