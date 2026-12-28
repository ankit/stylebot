<template>
  <div class="preview-controls">
    <div class="header">
      <preview-summary
        :title="styleData.name"
        :href="styleUrl"
        :status="byline"
        :dimmed="original"
      />
      <s-icon-button
        class="action"
        :size="32"
        :tooltip="t('stop_preview')"
        tooltip-shortcut="esc"
        :aria-label="t('stop_preview')"
        :disabled="installing"
        @click="$emit('cancel')"
      >
        <x-icon :size="14" />
      </s-icon-button>
    </div>

    <div
      v-if="styleOptions.length"
      class="options"
      :class="{ dimmed: original || switching }"
    >
      <component
        :is="iphone ? 'iphone-options' : 's-style-options'"
        :options="styleOptions"
        @option="(option, value) => $emit('option', option, value)"
      />
    </div>

    <div class="footer">
      <preview-compare
        :original="original"
        :disabled="installing"
        @change="compare"
      />
      <install-button
        class="install-button"
        :class="{ dimmed: original }"
        :installing="installing"
        :disabled="switching"
        @install="install"
        @filled="$emit('filled')"
      />
    </div>
  </div>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';
import { SIconButton, SStyleOptions } from '@stylebot/components';
import { XIcon } from '@stylebot/icons';
import { getGalleryByline, getGalleryStyleUrl } from '@stylebot/gallery';
import type {
  GalleryStyle,
  StyleOption,
  StyleOptionDeclarations,
  StyleOptionValues,
} from '@stylebot/types';

import InstallButton from './InstallButton.vue';
import IphoneOptions from './IphoneOptions.vue';
import PreviewCompare from './PreviewCompare.vue';
import PreviewSummary from './PreviewSummary.vue';

/**
 * The card while it previews a style: its name, the options it declares,
 * compare, Install, and cancel.
 * Emits `option`, `compare`, `install`, `filled` and `cancel`.
 */
export default Vue.extend({
  name: 'PreviewControls',

  components: {
    InstallButton,
    IphoneOptions,
    PreviewCompare,
    PreviewSummary,
    SIconButton,
    SStyleOptions,
    XIcon,
  },

  props: {
    styleData: {
      type: Object as PropType<GalleryStyle>,
      required: true,
    },

    installing: {
      type: Boolean,
      default: false,
    },

    // Waiting for another of the site's styles to replace this one.
    switching: {
      type: Boolean,
      default: false,
    },

    // The options the style declares, if any, and the values shown.
    options: {
      type: Object as PropType<StyleOptionDeclarations | undefined>,
      default: undefined,
    },

    values: {
      type: Object as PropType<StyleOptionValues>,
      default: () => ({}),
    },

    iphone: Boolean,
  },

  data() {
    return {
      original: false,
    };
  },

  computed: {
    styleOptions(): Array<StyleOption> {
      return Object.entries(this.options ?? {}).map(([name, declaration]) => ({
        name,
        declaration,
        value: this.values[name],
      }));
    },

    styleUrl(): string {
      return getGalleryStyleUrl(this.styleData);
    },

    byline(): string {
      return getGalleryByline(this.styleData);
    },
  },

  watch: {
    'styleData.id'(): void {
      this.original = false;
    },
  },

  methods: {
    compare(original: boolean): void {
      this.original = original;
      this.$emit('compare', original);
    },

    install(event: MouseEvent): void {
      if (this.original) {
        this.compare(false);
      }

      this.$emit('install', event);
    },
  },
});
</script>

<style lang="scss" scoped>
.header {
  display: flex;
  align-items: flex-start;
  gap: 2px;
  padding: 14px 4px 12px 16px;
}

.action {
  flex: none;
  margin-top: -6px;
  color: var(--icon-color);
}

.options {
  padding: 6px;
  border-top: 1px solid var(--panel-border);
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--panel-border);
}

.dimmed {
  opacity: 0.35;
  transition: opacity 0.14s ease;
}

@include iphone {
  .preview-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px;

    ::v-deep {
      .summary {
        flex: 1 0 100%;
        box-sizing: border-box;
        justify-content: center;
        min-height: 44px;
        padding: 0 48px;
        text-align: center;
      }

      .details {
        align-items: center;
      }

      .name {
        align-self: center;
      }
    }
  }

  .header,
  .footer {
    display: contents;
  }

  .options {
    flex: 1 0 calc(100% - 16px);
    order: 1;
    box-sizing: border-box;
    min-width: 0;
    margin: 0 8px;
    padding: 0;
    border-top-width: 0.5px;
  }

  .action {
    display: flex;
    margin: 0;
    order: 2;
  }

  .footer > .s-tooltip {
    display: flex;
    order: 3;
  }

  .install-button {
    flex: 1 0 auto;
    order: 4;
  }
}
</style>
