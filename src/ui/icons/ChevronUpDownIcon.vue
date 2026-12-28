<template>
  <svg
    viewBox="0 0 12 12"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M3.5 4.5 6 2 8.5 4.5M3.5 7.5 6 10 8.5 7.5" />
  </svg>
</template>

<script lang="ts">
import Vue from 'vue';

export default Vue.extend({
  name: 'ChevronUpDownIcon',

  props: {
    size: {
      type: Number,
      default: 12,
    },
  },
});
</script>
