<template>
  <s-icon-button :size="24" :tooltip="t('close')" @click="onClick">
    <x-icon :size="14" />
  </s-icon-button>
</template>

<script lang="ts">
import Vue from 'vue';
import { SIconButton } from '@stylebot/components';
import { XIcon } from '@stylebot/icons';

export default Vue.extend({
  name: 'TheCloseAction',

  components: {
    SIconButton,
    XIcon,
  },

  methods: {
    onClick(): void {
      this.$store.dispatch('closeStylebot');
    },
  },
});
</script>
