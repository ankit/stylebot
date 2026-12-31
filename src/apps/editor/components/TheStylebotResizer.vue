<template>
  <div
    class="stylebot stylebot-docked"
    :class="[
      placement,
      {
        'stylebot-resizing': preview !== null,
        'stylebot-capturing': capturing,
      },
    ]"
    :style="panelStyle"
  >
    <slot></slot>

    <panel-corner-handles
      :width="width"
      :height="height"
      :top="top"
      :min-width="minWidth"
      :max-width="maxWidth"
      :min-height="minHeight"
      :max-height="maxHeight"
      :side="placement"
      @start="onResizeStart"
      @preview="preview = $event"
      @change="saveGeometry"
    />
  </div>
</template>

<script lang="ts">
import Vue from 'vue';

import type { StylebotLayout } from '@stylebot/types';

import PanelCornerHandles from './panel/PanelCornerHandles.vue';
import { reservePageSpace } from './panel/page-layout';

const MARGIN = 12;
const MIN_WIDTH = 360;
const MIN_HEIGHT = 280;
const MAX_WIDTH_RATIO = 0.6;

type Viewport = { width: number; height: number };
type Geometry = { width: number; height: number; top: number };

export default Vue.extend({
  name: 'TheStylebotResizer',

  components: {
    PanelCornerHandles,
  },

  data(): { viewport: Viewport; preview: Geometry | null } {
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      preview: null,
    };
  },

  computed: {
    layout(): StylebotLayout {
      return this.$store.state.options.layout;
    },

    visible(): boolean {
      return this.$store.state.visible;
    },

    capturing(): boolean {
      return this.$store.state.capturing;
    },

    placement(): 'left' | 'right' {
      return this.layout.dockLocation === 'left' ? 'left' : 'right';
    },

    panelStyle(): Record<string, string> {
      return {
        width: this.width + 'px',
        height: this.height + 'px',
        top: this.top + 'px',
      };
    },

    defaultHeight(): number {
      return this.maxHeight;
    },

    minWidth(): number {
      const minimum = this.viewport.width <= 600 ? 240 : MIN_WIDTH;

      return Math.min(minimum, Math.max(1, this.viewport.width - MARGIN * 2));
    },

    maxWidth(): number {
      if (this.viewport.width <= 600) {
        return Math.max(this.minWidth, this.viewport.width - MARGIN * 2);
      }

      return Math.max(
        this.minWidth,
        Math.round(this.viewport.width * MAX_WIDTH_RATIO) - MARGIN * 2
      );
    },

    minHeight(): number {
      return Math.min(MIN_HEIGHT, this.maxHeight);
    },

    maxHeight(): number {
      return Math.max(1, this.viewport.height - MARGIN * 2);
    },

    width(): number {
      return this.clampWidth(this.preview?.width ?? this.layout.width);
    },

    height(): number {
      return this.clampHeight(
        this.preview?.height ?? this.layout.height ?? this.defaultHeight
      );
    },

    top(): number {
      const value = this.preview?.top ?? this.layout.top ?? MARGIN;

      return Math.min(
        Math.max(MARGIN, Math.round(value)),
        Math.max(MARGIN, this.viewport.height - this.height - MARGIN)
      );
    },
  },

  watch: {
    layout() {
      this.adjustPageLayout();
    },

    width() {
      this.adjustPageLayout();
    },

    capturing() {
      this.adjustPageLayout();
    },
  },

  created() {
    this.adjustPageLayout();
    window.addEventListener('resize', this.onWindowResize);
  },

  destroyed() {
    this.adjustPageLayout();
    window.removeEventListener('resize', this.onWindowResize);
  },

  methods: {
    onResizeStart(): void {
      this.$store.commit('setInspecting', false);
    },

    clampWidth(value: number): number {
      return Math.min(
        Math.max(Math.round(value), this.minWidth),
        this.maxWidth
      );
    },

    clampHeight(value: number): number {
      return Math.min(
        Math.max(Math.round(value), this.minHeight),
        this.maxHeight
      );
    },

    saveGeometry(geometry: Geometry): void {
      const height = this.clampHeight(geometry.height);
      const layout = {
        ...this.layout,
        width: this.clampWidth(geometry.width),
        height,
        top: Math.min(
          Math.max(MARGIN, Math.round(geometry.top)),
          Math.max(MARGIN, this.viewport.height - height - MARGIN)
        ),
      };

      this.$store.dispatch('setLayout', layout).finally(() => {
        this.preview = null;
      });
    },

    onWindowResize(): void {
      this.viewport = { width: window.innerWidth, height: window.innerHeight };
      this.adjustPageLayout();
    },

    adjustPageLayout(): void {
      const reserve =
        this.layout.adjustPageLayout && this.visible && !this.capturing;

      reservePageSpace(reserve ? this.placement : null, this.width + MARGIN);
    },
  },
});
</script>

<style lang="scss">
.stylebot {
  &.stylebot-docked {
    position: fixed;
    box-sizing: border-box;
    top: 12px;
    bottom: auto;
    z-index: 100000000;
    border: 1px solid var(--panel-border);
    border-radius: 14px;
    box-shadow: var(--panel-shadow);
    transition: transform 0.22s ease;

    &.left {
      left: 12px;
    }

    &.right {
      right: 12px;
    }
  }

  &.stylebot-capturing {
    &.right {
      transform: translateX(calc(100% + 64px));
    }

    &.left {
      transform: translateX(calc(-100% - 64px));
    }
  }

  &.stylebot-resizing {
    user-select: none;

    .stylebot-content {
      pointer-events: none;
    }
  }
}
</style>
