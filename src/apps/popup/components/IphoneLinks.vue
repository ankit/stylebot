<template>
  <div class="popup-menu popup-links">
    <popup-row button @click="openOptions">
      <s-text as="span" size="large">{{ t('view_options') }}</s-text>
    </popup-row>
    <popup-row button @click="openFeedback">
      <s-text as="span" size="large">{{ t('send_feedback') }}</s-text>
    </popup-row>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { SText } from '@stylebot/components';

import { openFeedback, openOptions } from '../utils';
import PopupRow from './PopupRow.vue';

/**
 * What the header's ••• holds elsewhere, as the last card on iPhone: under
 * Safari's own title and Done button, a second round button looks stray.
 * Help is left to the Options page, which links to it.
 */
export default Vue.extend({
  name: 'IphoneLinks',

  components: {
    PopupRow,
    SText,
  },

  methods: {
    openFeedback,
    openOptions,
  },
});
</script>

<style lang="scss" scoped>
@include iphone-popup {
  .popup-row:active {
    background: var(--press);
  }
}
</style>
