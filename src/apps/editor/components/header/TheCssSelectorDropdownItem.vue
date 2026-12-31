<template>
  <s-menu-item
    class="css-selector-dropdown-item"
    :class="{ current }"
    :selected="current"
    :check="false"
    @click="click"
    @mouseenter.native="preview"
    @mouseleave.native="clearPreview"
    @focus.native="preview"
    @blur.native="clearPreview"
  >
    <span class="item-row">
      <s-tooltip
        :text="selector"
        :disabled="!truncated"
        grow
        @mouseenter.native="measureTruncation"
      >
        <template #text>
          <span class="selector-tooltip">{{ selector }}</span>
        </template>
        <s-inline-list mono :parts="parts" class="item-text" />
      </s-tooltip>
    </span>
  </s-menu-item>
</template>

<script lang="ts">
import Vue from 'vue';
import { SInlineList, SMenuItem, STooltip } from '@stylebot/components';
import { splitSelectorList } from '@stylebot/css';

import { getPageBridge } from '@stylebot/page-bridge';

export default Vue.extend({
  name: 'TheCssSelectorDropdownItem',

  components: {
    SInlineList,
    SMenuItem,
    STooltip,
  },

  props: {
    selector: {
      type: String,
      required: true,
    },

    current: {
      type: Boolean,
      default: false,
    },
  },

  data(): { truncated: boolean; previewing: boolean } {
    return { truncated: false, previewing: false };
  },

  computed: {
    parts(): Array<string> {
      return splitSelectorList(this.selector);
    },
  },

  beforeDestroy() {
    // The menu unmounts on select/close, so the pointer/focus leave events
    // may never fire to clear a preview highlight — clear it here.
    this.clearPreview();
  },

  methods: {
    /**
     * Notes whether the selector is cut short, so its tooltip only shows
     * when there's more to read.
     */
    measureTruncation(): void {
      const text = this.$el.querySelector('.item-text');

      this.truncated = !!text && text.scrollWidth > text.clientWidth;
    },

    click(): void {
      this.$emit('select');
    },

    preview(): void {
      this.previewing = true;
      getPageBridge().highlight(this.selector);
    },

    // Hands the page's single highlight back to the dropdown's own preview;
    // only the item showing one does, or closing a long menu redraws per item.
    clearPreview(): void {
      if (!this.previewing) {
        return;
      }

      this.previewing = false;
      getPageBridge().unhighlight();
      this.$emit('preview-end');
    },
  },
});
</script>

<style lang="scss" scoped>
.css-selector-dropdown-item {
  margin: 0;
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 16px;

  &:hover,
  &:focus-visible,
  .keyboard-nav &:focus,
  &.current {
    background: var(--menu-item-hover);
    box-shadow: none;
  }
}

.item-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.item-text {
  @include truncate;

  display: block;
  contain: inline-size;
  color: #fff;
}

.selector-tooltip {
  font-family: var(--font-mono);
}
</style>
