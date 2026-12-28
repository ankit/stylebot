<template>
  <div
    class="suggestion"
    :class="{ previewing, installable, checked: installable && previewing }"
  >
    <s-tooltip
      grow
      :text="previewing ? t('stop_preview') : details"
      :disabled="disabled"
    >
      <button
        type="button"
        class="pick"
        :disabled="disabled"
        :aria-pressed="previewing ? 'true' : 'false'"
        @click="$emit('preview')"
      >
        <span v-if="installable" class="check-slot" aria-hidden="true" />
        <s-text as="span" size="large" class="name">
          {{ styleData.name }}
        </s-text>
        <span v-if="previewing && !installable" class="stop">
          {{ t('stop') }}
        </span>
        <s-text
          v-else-if="!previewing && styleData.installs"
          as="span"
          size="caption"
          variant="muted"
          class="installs"
        >
          <download-icon :size="11" />
          {{ installsCount }}
        </s-text>
      </button>
    </s-tooltip>

    <button
      v-if="installable && previewing"
      type="button"
      class="install"
      :disabled="busy"
      @click="$emit('install')"
    >
      {{ t('install') }}
    </button>
  </div>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';
import { SText, STooltip } from '@stylebot/components';
import { DownloadIcon } from '@stylebot/icons';
import { getGalleryByline } from '@stylebot/gallery';
import type { GalleryStyle } from '@stylebot/types';

/**
 * A suggested gallery style, with its installs, as a button that emits
 * `preview`, on a click either to start or stop one, showing Stop while it
 * previews. Its tooltip has the author and exact installs until then. Where
 * it's `installable`, a check marks the preview, beside a button to install.
 */
export default Vue.extend({
  name: 'GallerySuggestion',

  components: {
    DownloadIcon,
    SText,
    STooltip,
  },

  props: {
    styleData: {
      type: Object as PropType<GalleryStyle>,
      required: true,
    },

    disabled: {
      type: Boolean,
      default: false,
    },

    previewing: {
      type: Boolean,
      default: false,
    },

    // Installs from the row, as iPhone's sheet covers the page's own card.
    installable: Boolean,

    // The preview is still loading, or installing.
    busy: Boolean,
  },

  computed: {
    // Short, as in 1.2K; the title has the whole number.
    installsCount(): string {
      return new Intl.NumberFormat(undefined, { notation: 'compact' }).format(
        this.styleData.installs
      );
    },

    details(): string {
      return getGalleryByline(this.styleData);
    },
  },
});
</script>

<style lang="scss" scoped>
.name {
  @include truncate;

  flex: 1;
  min-width: 0;

  .previewing & {
    font-weight: 500;
  }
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

.install {
  @include button-reset;

  flex: none;
  cursor: pointer;

  @include focus-ring;
}

.installs {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.suggestion {
  display: flex;
  align-items: center;
  border-radius: 8px;

  &.previewing {
    background: var(--hover-tint);
  }

  @include hover-capable {
    &:hover {
      background: var(--hover-tint);
    }
  }
}

.pick {
  @include button-reset;

  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: var(--popup-row-height, 36px);
  padding: 8px 10px;
  border-radius: 8px;
  color: inherit;
  text-align: start;
  cursor: pointer;

  &:disabled {
    cursor: default;
  }

  @include focus-ring;
}
</style>
