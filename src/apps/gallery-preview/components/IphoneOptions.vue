<template>
  <div>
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
  color: inherit;

  @include focus-ring;
}
</style>
