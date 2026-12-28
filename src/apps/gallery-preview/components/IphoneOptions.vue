<template>
  <div class="iphone-options">
    <button
      v-if="collapsible"
      type="button"
      class="options-toggle"
      :aria-expanded="open ? 'true' : 'false'"
      @click="open = !open"
    >
      {{ t('view_options') }}
      <chevron-down-icon class="options-chevron" />
    </button>
    <s-style-options
      v-if="!collapsible || open"
      native
      :options="options"
      @option="(option, value) => $emit('option', option, value)"
    />
  </div>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';
import { SStyleOptions } from '@stylebot/components';
import { ChevronDownIcon } from '@stylebot/icons';
import type { StyleOption } from '@stylebot/types';

/**
 * A style's options on iPhone, with the system's own menus and switches.
 * Several fold into one row, as they would cover much of the page.
 * Emits `option`.
 */
export default Vue.extend({
  name: 'IphoneOptions',

  components: {
    ChevronDownIcon,
    SStyleOptions,
  },

  props: {
    options: {
      type: Array as PropType<Array<StyleOption>>,
      required: true,
    },
  },

  data() {
    return {
      open: false,
    };
  },

  computed: {
    collapsible(): boolean {
      return this.options.length > 1;
    },
  },
});
</script>

<style lang="scss" scoped>
.options-toggle {
  @include button-reset;

  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 44px;
  border-bottom: 0.5px solid var(--panel-border);
  color: inherit;
  font-size: 1em;

  &:active {
    opacity: 0.6;
  }

  @include focus-ring;
}

.options-chevron {
  width: 1.1em;
  height: 1.1em;
  color: var(--text-muted);
  transition: transform 0.2s ease;

  .options-toggle[aria-expanded='true'] & {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.iphone-options ::v-deep {
  .style-option {
    height: auto;
    min-height: 44px;
    padding: 0;
    border-bottom: 0.5px solid var(--panel-border);
  }

  .text,
  .native-select {
    font-size: 1em;
  }

  .native-select.native-select:focus-within {
    outline: none;
  }
}
</style>
