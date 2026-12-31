<template>
  <div class="property-row">
    <div class="property-row-main">
      <div class="property-row-heading">
        <other-rule-hint v-if="otherRule" :selector="otherRule.selector" />
        <other-rule-hint
          v-else-if="overridingRule"
          :selector="overridingRule.selector"
          :everywhere="overridingRule.everywhere"
          overrides
        />
        <s-text size="label" variant="muted" class="property-row-label">
          {{ label }}
        </s-text>
      </div>
      <div class="property-row-control"><slot /></div>
    </div>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { SText } from '@stylebot/components';

import type { OtherSelectorValue } from '../../store/getters';
import OtherRuleHint from './OtherRuleHint.vue';

export default Vue.extend({
  name: 'PropertyRow',

  components: {
    OtherRuleHint,
    SText,
  },

  props: {
    label: {
      type: String,
      required: true,
    },

    // The property the control edits, to say when another selector sets it.
    property: {
      type: String,
      default: '',
    },
  },

  computed: {
    overridingRule(): OtherSelectorValue | null {
      return (
        this.$store.getters.overriddenByOtherSelector[this.property] ?? null
      );
    },

    otherRule(): OtherSelectorValue | null {
      return this.$store.getters.setByOtherSelector[this.property] ?? null;
    },
  },
});
</script>

<style lang="scss" scoped>
.property-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 3px 0;
}

.property-row-main {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  min-width: 0;
  gap: 3px;
}

.property-row-heading {
  flex: none;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 3px;
}

.property-row-label {
  @include truncate;

  flex: 1 1 auto;
  min-width: 0;
  font-size: 12px;
  font-weight: 400;
  color: var(--text-body);
}

.property-row-control {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  width: 100%;
  min-width: 0;
}
</style>
