<template>
  <div class="header">
    <div class="header-top">
      <div class="style-identity">
        <s-text variant="muted" class="url">{{ url }}</s-text>
      </div>
      <the-window-actions />
    </div>

    <div class="selector-row" @keydown.esc="onSelectorRowEscape">
      <the-inspector ref="inspector" @select="inspect($event)" />
      <the-css-selector-dropdown ref="selectorField" />
    </div>

    <div class="mode-row">
      <the-editor-mode-actions ref="modeActions" class="mode-tabs" />
      <the-selector-scopes class="scopes" />
    </div>
  </div>
</template>

<script lang="ts">
import Vue from 'vue';
import { SText } from '@stylebot/components';

import TheInspector from './header/TheInspector.vue';
import TheWindowActions from './header/TheWindowActions.vue';
import TheCssSelectorDropdown from './header/TheCssSelectorDropdown.vue';
import TheSelectorScopes from './header/TheSelectorScopes.vue';
import TheEditorModeActions from './header/TheEditorModeActions.vue';
import { consumeFieldEscape } from '@stylebot/utils';

type InspectorRef = { focus(): void };
type ModeActionsRef = { focusModeTab(): void };
type SelectorFieldRef = { peekMatches(): void };

export default Vue.extend({
  name: 'TheHeader',

  components: {
    SText,
    TheInspector,
    TheWindowActions,
    TheCssSelectorDropdown,
    TheSelectorScopes,
    TheEditorModeActions,
  },

  computed: {
    url(): string {
      return this.$store.state.url;
    },
  },

  methods: {
    async inspect(selector: string): Promise<void> {
      const picked = await this.$store.dispatch('pickSelector', selector);

      if (picked) {
        (this.$refs.selectorField as unknown as SelectorFieldRef).peekMatches();
      }
    },

    onSelectorRowEscape(event: KeyboardEvent): void {
      if (consumeFieldEscape(event)) {
        (this.$refs.inspector as unknown as InspectorRef).focus();
      }
    },

    focusModeTab(): void {
      (this.$refs.modeActions as unknown as ModeActionsRef).focusModeTab();
    },
  },
});
</script>

<style lang="scss" scoped>
.header {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--panel-surface);
  border-bottom: 1px solid var(--panel-border);
}

.header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-height: 34px;
  padding: 4px calc(var(--panel-gutter) - 5px) 2px var(--panel-gutter);
}

.style-identity {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.url {
  @include truncate;

  flex: 0 1 auto;
  min-width: 0;
  font-size: 11px;
}

.selector-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 3px var(--panel-gutter) 5px;
}

.mode-row {
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 38px;
  padding-right: 4px;
}

.mode-tabs {
  flex: 1;
  min-width: 0;
}

.scopes {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 45%;
  margin: 0 calc(var(--panel-gutter) - 7px) 0 0;
}

.scopes ::v-deep .scope-trigger {
  max-width: 100%;
}

.scopes ::v-deep .scope-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
