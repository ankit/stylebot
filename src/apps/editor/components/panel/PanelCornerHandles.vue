<template>
  <div class="corner-handles">
    <div
      v-for="corner in corners"
      :key="corner"
      class="corner-handle"
      :class="corner"
      role="separator"
      tabindex="0"
      :aria-label="t('resize_the_panel')"
      @pointerdown.stop="onDown($event, corner)"
      @pointermove.stop="onMove"
      @pointerup.stop="onUp"
      @pointercancel.stop="onUp"
      @lostpointercapture.stop="onUp"
      @keydown="onKey($event, corner)"
    ></div>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import type { PropType } from 'vue';

const MARGIN = 12;
const STEP = 16;

type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
type Geometry = { width: number; height: number; top: number };
type Drag = {
  id: number;
  x: number;
  y: number;
  start: Geometry;
  corner: Corner;
  moved: boolean;
};

export default Vue.extend({
  name: 'PanelCornerHandles',

  props: {
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    top: { type: Number, required: true },
    minWidth: { type: Number, required: true },
    maxWidth: { type: Number, required: true },
    minHeight: { type: Number, required: true },
    maxHeight: { type: Number, required: true },
    side: {
      type: String as PropType<'left' | 'right'>,
      required: true,
    },
  },

  data(): { drag: Drag | null; latest: Geometry } {
    return {
      drag: null,
      latest: { width: this.width, height: this.height, top: this.top },
    };
  },

  computed: {
    corners(): Array<Corner> {
      return this.side === 'left'
        ? ['top-right', 'bottom-right']
        : ['top-left', 'bottom-left'];
    },
  },

  methods: {
    onDown(event: PointerEvent, corner: Corner): void {
      if (event.button !== 0) {
        return;
      }

      event.preventDefault();
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      const start = {
        width: this.width,
        height: this.height,
        top: this.top,
      };
      this.drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start,
        corner,
        moved: false,
      };
      this.latest = start;
    },

    onMove(event: PointerEvent): void {
      const drag = this.drag;

      if (drag?.id !== event.pointerId) {
        return;
      }

      if (!(event.buttons & 1)) {
        this.onUp();
        return;
      }

      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;

      if (!drag.moved) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) {
          return;
        }

        drag.moved = true;
        this.$emit('start');
      }

      // Horizontal movement changes width while the dock edge stays anchored.
      const width = Math.min(
        this.maxWidth,
        Math.max(
          this.minWidth,
          Math.round(drag.start.width + (this.side === 'left' ? dx : -dx))
        )
      );

      // Vertical movement moves the grabbed corner; the opposite stays fixed.
      const isTop = drag.corner.startsWith('top-');
      const startBottom = drag.start.top + drag.start.height;
      let height: number;
      let top: number;

      if (isTop) {
        // Keep the opposite bottom corner fixed, stopping at viewport bounds.
        top = Math.min(
          Math.max(
            Math.max(MARGIN, startBottom - this.maxHeight),
            drag.start.top + dy
          ),
          startBottom - this.minHeight
        );
        height = startBottom - top;
      } else {
        // Keep the opposite top corner fixed, stopping at viewport bounds.
        top = drag.start.top;
        const bottom = Math.min(
          Math.max(top + this.minHeight, startBottom + dy),
          window.innerHeight - MARGIN,
          top + this.maxHeight
        );
        height = bottom - top;
      }

      this.latest = { width, height, top };
      this.$emit('preview', this.latest);
    },

    onUp(): void {
      const drag = this.drag;

      if (!drag) {
        return;
      }

      this.drag = null;

      if (drag.moved) {
        this.$emit('change', this.latest);
      }
    },

    onKey(event: KeyboardEvent, corner: Corner): void {
      if (
        !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const step = event.shiftKey ? STEP * 4 : STEP;
      const next: Geometry = {
        width: this.width,
        height: this.height,
        top: this.top,
      };

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const grow = (event.key === 'ArrowRight') === (this.side === 'left');
        next.width = Math.min(
          this.maxWidth,
          Math.max(this.minWidth, next.width + (grow ? step : -step))
        );
      } else {
        const isTop = corner.startsWith('top-');
        const delta = event.key === 'ArrowDown' ? step : -step;
        const height = Math.min(
          this.maxHeight,
          Math.max(this.minHeight, next.height + (isTop ? -delta : delta))
        );

        if (isTop) {
          next.top += next.height - height;
        }

        next.height = height;
      }

      next.top = Math.min(
        Math.max(MARGIN, next.top),
        Math.max(MARGIN, window.innerHeight - next.height - MARGIN)
      );
      this.$emit('change', next);
    },
  },
});
</script>

<style lang="scss" scoped>
.corner-handle {
  position: absolute;
  width: 24px;
  height: 24px;
  z-index: 3;
  touch-action: none;
  outline: none;

  &::after {
    position: absolute;
    width: 7px;
    height: 7px;
    border: 2px solid var(--accent);
    border-radius: 2px;
    opacity: 0;
    content: '';
  }

  &:focus-visible::after {
    opacity: 1;
  }

  &.top-left {
    top: -1px;
    left: -1px;
    cursor: nwse-resize;

    &::after {
      top: 5px;
      left: 5px;
    }
  }

  &.top-right {
    top: -1px;
    right: -1px;
    cursor: nesw-resize;

    &::after {
      top: 5px;
      right: 5px;
    }
  }

  &.bottom-left {
    bottom: -1px;
    left: -1px;
    cursor: nesw-resize;

    &::after {
      bottom: 5px;
      left: 5px;
    }
  }

  &.bottom-right {
    right: -1px;
    bottom: -1px;
    cursor: nwse-resize;

    &::after {
      right: 5px;
      bottom: 5px;
    }
  }
}
</style>
