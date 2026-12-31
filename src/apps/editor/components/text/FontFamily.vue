<template>
  <property-row :label="t('font_family')" property="font-family">
    <s-anchored-menu
      class="font-family-menu"
      align="start"
      :retain-focus="true"
      :trigger-field="getInputElement"
    >
      <template #trigger="{ show, hide, open }">
        <s-text-input
          v-model="draft"
          class="font-family-input"
          :disabled="disabled"
          :placeholder="placeholder"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          @focus.native="show()"
          @mousedown.native="recordFocus"
          @click.native="toggleIfEmpty(open, show, hide)"
          @input="updateSuggestions($event, show, hide)"
          @change="apply"
          @keyup.enter.native="apply(draft)"
        />
      </template>

      <template #default="{ close }">
        <s-menu size="small" dense :min-width="0" :max-height="240">
          <s-menu-item
            v-for="family in commonFamilies"
            :key="family"
            :check="false"
            @click="selectFamily(family, close)"
          >
            {{ family }}
          </s-menu-item>
        </s-menu>
      </template>
    </s-anchored-menu>
  </property-row>
</template>

<script lang="ts">
import Vue from 'vue';

import {
  SAnchoredMenu,
  SMenu,
  SMenuItem,
  STextInput,
} from '@stylebot/components';
import {
  getDeclarationValue,
  getPrimaryFontFamily,
  unquoteFamily,
} from '@stylebot/css';

import PropertyRow from '../basic/PropertyRow.vue';
import { computedFontPlaceholder } from '../../utils/computed-placeholder';

const commonFamilies = [
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
];

export default Vue.extend({
  name: 'FontFamily',

  components: {
    PropertyRow,
    SAnchoredMenu,
    SMenu,
    SMenuItem,
    STextInput,
  },

  data(): {
    draft: string;
    commonFamilies: Array<string>;
    wasFocusedBeforePress: boolean;
  } {
    return { draft: '', commonFamilies, wasFocusedBeforePress: false };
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
    getInputElement(): HTMLElement | null {
      return this.$el.querySelector('input');
    },

    recordFocus(): void {
      this.wasFocusedBeforePress = !!this.getInputElement()?.matches(':focus');
    },

    toggleIfEmpty(open: boolean, show: () => void, hide: () => void): void {
      if (this.draft.trim()) {
        hide();
      } else if (this.wasFocusedBeforePress && open) {
        hide();
      } else {
        show();
      }

      this.wasFocusedBeforePress = false;
    },

    updateSuggestions(value: string, show: () => void, hide: () => void): void {
      if (value.trim()) {
        hide();
      } else {
        show();
      }
    },

    apply(value: string): void {
      const next = value.trim();

      if (next !== this.value) {
        this.$store.dispatch('applyFontFamily', { value: next });
      }
    },

    selectFamily(
      family: string,
      close: (options?: { skipRestoreFocus?: boolean }) => void
    ): void {
      this.draft = family;
      this.apply(family);
      // Restoring focus to the input fires its focus handler and reopens the menu.
      close({ skipRestoreFocus: true });
    },
  },
});
</script>

<style lang="scss" scoped>
.font-family-menu {
  width: 100%;
  min-width: 0;

  ::v-deep .anchored-menu {
    display: flex;
    width: 100%;
    min-width: 0;
  }

  ::v-deep .anchored-menu-panel {
    max-width: calc(100vw - 32px);
  }
}

.font-family-input {
  min-width: 0;
  width: 100%;
  padding-top: 6px;
  padding-bottom: 6px;
}
</style>
