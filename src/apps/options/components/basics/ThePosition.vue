<template>
  <s-list-item padded>
    <template #title>
      <h3 class="heading">{{ t('editor_position') }}</h3>
    </template>
    <template #meta>
      <s-text variant="muted" size="large" as="span">
        {{ t('position_description') }}
      </s-text>
    </template>

    <template #trailing>
      <s-segmented-control
        fit
        size="large"
        :value="dockLocation"
        :options="dockOptions"
        @change="dockLocation = $event"
      >
        <template #option="{ option }">
          <span class="option">
            <component :is="option.icon" :size="14" />
            {{ option.label }}
          </span>
        </template>
      </s-segmented-control>
    </template>
  </s-list-item>
</template>

<script lang="ts">
import Vue from 'vue';

import { SListItem, SSegmentedControl, SText } from '@stylebot/components';
import { DockLeftIcon, DockRightIcon } from '@stylebot/icons';
import type { StylebotDockLocation, StylebotLayout } from '@stylebot/types';

type DockOption = {
  value: StylebotDockLocation;
  icon: string;
  label: string;
};

export default Vue.extend({
  name: 'ThePosition',

  components: {
    SListItem,
    SSegmentedControl,
    SText,
    DockLeftIcon,
    DockRightIcon,
  },

  computed: {
    layout(): StylebotLayout {
      return this.$store.state.options.layout;
    },

    dockLocation: {
      get(): StylebotDockLocation {
        return this.layout.dockLocation === 'left' ? 'left' : 'right';
      },

      set(dockLocation: StylebotDockLocation): void {
        this.$store.dispatch('setOption', {
          name: 'layout',
          value: { ...this.layout, dockLocation },
        });
      },
    },

    dockOptions(): Array<DockOption> {
      return [
        { value: 'left', icon: 'dock-left-icon', label: this.t('left') },
        { value: 'right', icon: 'dock-right-icon', label: this.t('right') },
      ];
    },
  },
});
</script>

<style lang="scss" scoped>
.heading {
  margin: 0;
  font: inherit;
}

.option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
@include phone {
  ::v-deep .list-item {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  ::v-deep .trailing {
    justify-content: flex-start;
  }
}

</style>
