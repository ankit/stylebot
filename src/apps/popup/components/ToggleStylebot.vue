<template>
  <s-pill-button :title="label" @click="toggle">
    {{ label }}
  </s-pill-button>
</template>

<script lang="ts">
import Vue from 'vue';
import { toggleStylebot } from '../utils';
import { SPillButton } from '@stylebot/components';

export default Vue.extend({
  name: 'ToggleStylebot',

  components: {
    SPillButton,
  },

  props: {
    tab: {
      type: Object,
      required: true,
    },

    isOpen: Boolean,
    hasStyle: Boolean,
  },

  computed: {
    label(): string {
      if (this.isOpen) {
        return this.t('close_stylebot');
      }

      return this.hasStyle ? this.t('edit_style') : this.t('style_this_page');
    },
  },

  methods: {
    toggle(): void {
      toggleStylebot(this.tab);
    },
  },
});
</script>

<style lang="scss" scoped>
.pill-btn {
  --pill-current: var(--pill-surface);

  position: relative;

  @include hover-capable {
    &:hover {
      --pill-current: var(--pill-hover);
    }
  }
}

</style>
