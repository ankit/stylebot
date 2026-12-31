<template>
  <property-row :label="t('font_family')" property="font-family">
    <s-text-input
      v-model="draft"
      class="font-family-input"
      :disabled="disabled"
      :placeholder="placeholder"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      @change="apply"
      @keyup.enter.native="apply(draft)"
    />
  </property-row>
</template>

<script lang="ts">
import Vue from 'vue';

import { STextInput } from '@stylebot/components';
import {
  getDeclarationValue,
  getPrimaryFontFamily,
  unquoteFamily,
} from '@stylebot/css';

import PropertyRow from '../basic/PropertyRow.vue';
import { computedFontPlaceholder } from '../../utils/computed-placeholder';

export default Vue.extend({
  name: 'FontFamily',

  components: {
    PropertyRow,
    STextInput,
  },

  data(): { draft: string } {
    return { draft: '' };
  },

  computed: {
    value(): string {
      return getDeclarationValue(this.$store.getters.activeRule, 'font-family');
    },

    disabled(): boolean {
      return !this.$store.state.activeSelector;
    },

    otherRule(): { selector: string; value: string } | null {
      return this.$store.getters.setByOtherSelector['font-family'] ?? null;
    },

    placeholder(): string {
      const family = this.otherRule
        ? unquoteFamily(getPrimaryFontFamily(this.otherRule.value))
        : computedFontPlaceholder(this.$store.state.computedStyles);

      return family || this.t('default');
    },
  },

  watch: {
    value: {
      immediate: true,
      handler(value: string): void {
        this.draft = value;
      },
    },
  },

  methods: {
    apply(value: string): void {
      const next = value.trim();

      if (next !== this.value) {
        this.$store.dispatch('applyFontFamily', { value: next });
      }
    },
  },
});
</script>

<style lang="scss" scoped>
.font-family-input {
  min-width: 0;
}
</style>
