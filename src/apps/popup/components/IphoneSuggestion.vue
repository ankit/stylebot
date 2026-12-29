<template>
  <button
    type="button"
    class="suggestion"
    :aria-pressed="previewing ? 'true' : 'false'"
    @click="$emit('preview')"
  >
    <s-text as="span" size="large" class="name">{{ styleData.name }}</s-text>
    <span v-if="previewing" class="stop">{{ t('stop') }}</span>
    <s-text
      v-else-if="styleData.installs"
      as="span"
      size="caption"
      variant="muted"
      class="installs"
    >
      <download-icon :size="11" />
      {{ formatInstalls(styleData.installs) }}
    </s-text>
  </button>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';
import { SText } from '@stylebot/components';
import { DownloadIcon } from '@stylebot/icons';
import type { GalleryStyle } from '@stylebot/types';

import { formatInstalls } from '../utils';

/**
 * GallerySuggestion as a row of an iPhone card, without the tooltip, as
 * there's no hover to show it.
 */
export default Vue.extend({
  name: 'IphoneSuggestion',

  components: {
    DownloadIcon,
    SText,
  },

  props: {
    styleData: {
      type: Object as PropType<GalleryStyle>,
      required: true,
    },

    previewing: Boolean,
  },

  methods: {
    formatInstalls,
  },
});
</script>

<style lang="scss" scoped>
@include iphone {
  .suggestion {
    @include button-reset;

    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 0 16px;
    color: inherit;
    text-align: start;
    cursor: pointer;

    @include iphone-row;
    @include focus-ring;

    &:active {
      background: var(--press);
    }
  }

  .name {
    @include truncate;

    flex: 1;
    min-width: 0;
  }

  .stop {
    flex: none;
    margin: -4px -4px -4px 0;
    padding: 4px 8px;
    border: 1px solid var(--field-border);
    border-radius: 7px;
    background: var(--panel-surface);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.2;
  }

  .installs {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 0.85rem;
  }
}
</style>
