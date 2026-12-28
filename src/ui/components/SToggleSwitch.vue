<template>
  <label
    class="switch"
    :class="[
      `switch--${size}`,
      {
        disabled,
        'switch--track-end': trackEnd,
        'switch--native': drawnNatively,
      },
    ]"
  >
    <input
      :id="inputId"
      ref="input"
      type="checkbox"
      :switch="drawnNatively ? '' : undefined"
      :checked="value"
      :disabled="disabled"
      @change="onChange"
    />
    <span v-if="!drawnNatively" class="track"><span class="thumb" /></span>
    <span class="label"><slot /></span>
    <slot name="trailing" />
  </label>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';

type Size = 'sm' | 'lg';

export default Vue.extend({
  name: 'SToggleSwitch',

  model: {
    prop: 'value',
    event: 'change',
  },

  props: {
    value: Boolean,
    disabled: Boolean,
    // Puts the switch after the label and trailing content, at the row's end.
    trackEnd: Boolean,
    // Has Safari draw the system's own switch, where it can.
    native: Boolean,
    // For a label elsewhere in the row, such as its heading, to point at.
    inputId: {
      type: String,
      default: undefined,
    },
    size: {
      type: String as PropType<Size>,
      default: 'sm',
    },
  },

  computed: {
    drawnNatively(): boolean {
      return this.native && 'switch' in HTMLInputElement.prototype;
    },
  },

  methods: {
    focusInput(): void {
      (this.$refs.input as HTMLInputElement)?.focus();
    },

    /**
     * Flips the switch as a click on it would, so a row around it can
     * forward its own clicks.
     */
    toggle(): void {
      (this.$refs.input as HTMLInputElement)?.click();
    },

    onChange(event: Event): void {
      this.$emit('change', (event.target as HTMLInputElement).checked);
    },
  },
});
</script>

<style lang="scss" scoped>
.switch {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  cursor: pointer;

  --track-off: #d3d6dd;
  --thumb-on: #fff;
  --thumb-off: #fff;
  --track-disabled: #f0f1f3;
  --track-disabled-border: #e3e5ea;
  --thumb-disabled: #c7cad0;

  &.disabled {
    cursor: default;
  }

  @include touch-target;

  @include dark-mode {
    --track-off: #3d4048;
    --thumb-on: #fff;
    --thumb-off: #9aa1ae;
    --track-disabled: #24262b;
    --track-disabled-border: #34363d;
    --thumb-disabled: #4a4d55;
  }
}

input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.track {
  box-sizing: border-box;
  flex-shrink: 0;
  position: relative;
  background: var(--track-off);
  transition: background 0.15s ease;
}

.thumb {
  display: block;
  position: absolute;
  border-radius: 50%;
  background: var(--thumb-off);
  transition: transform 0.15s ease;
}

input:checked:not(:disabled) ~ .track {
  background: var(--switch-on, var(--accent));
}

input:checked:not(:disabled) ~ .track .thumb {
  background: var(--thumb-on);
}

.switch--sm .track {
  width: 28px;
  height: 16px;
  border-radius: 8px;
}

.switch--sm .thumb {
  width: 12px;
  height: 12px;
  top: 2px;
  left: 2px;
}

.switch--sm input:checked ~ .track .thumb {
  transform: translateX(12px);
}

.switch--lg .track {
  width: 36px;
  height: 20px;
  border-radius: 10px;
}

.switch--lg .thumb {
  width: 16px;
  height: 16px;
  top: 2px;
  left: 2px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

.switch--lg input:checked ~ .track .thumb {
  transform: translateX(16px);
  box-shadow: none;
}

.disabled .track {
  background: var(--track-disabled);
  border: 1px solid var(--track-disabled-border);
}

.disabled .thumb {
  background: var(--thumb-disabled);
  top: 1px;
  left: 1px;
}

input {
  @include focus-ring(2px, ' ~ .track');
}

.label {
  min-width: 0;
  flex: 1;
}

.switch--native input {
  position: static;
  flex: none;
  width: auto;
  height: auto;
  margin: 0;
  overflow: visible;
  clip: auto;
}

.switch--track-end.switch--native input,
.switch--track-end .track {
  order: 1;
}
</style>
