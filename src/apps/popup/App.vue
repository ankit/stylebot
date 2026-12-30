<template>
  <s-theme-provider class="popup" :mode="appearance">
    <div
      v-if="tab && pageSupport && pageSupport !== 'supported'"
      class="popup-unsupported"
    >
      <unsupported-page :url="tab.url || ''" :support="pageSupport" />
    </div>

    <div v-else-if="tab && pageSupport === 'supported'" class="popup-main">
      <header class="popup-header">
        <div class="popup-header-title">
          <s-heading as="h1" size="md" class="popup-header-domain">
            {{ domain }}
          </s-heading>
          <s-button size="small" variant="ghost" @click="openOptions">
            Options
          </s-button>
        </div>
      </header>

      <section class="popup-styles">
        <s-text v-if="!styles.length" variant="muted">
          No saved styles for this page.
        </s-text>

        <label
          v-for="style in styles"
          :key="style.url"
          class="style-row"
        >
          <span class="style-url">{{ style.url }}</span>
          <input
            type="checkbox"
            :checked="style.enabled"
            @change="toggleStyle(style)"
          />
        </label>
      </section>

      <footer class="popup-footer">
        <toggle-stylebot
          :is-open="isOpen"
          :tab="tab"
          :shortcut="styleShortcut"
          :has-style="styles.length > 0"
        />
      </footer>
    </div>
  </s-theme-provider>
</template>

<script lang="ts">
import Vue from 'vue';
import { SButton, SHeading, SText, SThemeProvider } from '@stylebot/components';
import type {
  Style,
  StylebotAppearance,
  StylebotCommands,
} from '@stylebot/types';
import { hasAnyCss, getNewStyleUrl } from '@stylebot/saved-styles';
import { isWebPageUrl } from '@stylebot/utils';
import type { PageSupport } from '@stylebot/utils';

import ToggleStylebot from './components/ToggleStylebot.vue';
import UnsupportedPage from './components/UnsupportedPage.vue';
import {
  disableStyle,
  enableStyle,
  getCommands,
  getCurrentTab,
  getIsStylebotOpen,
  getOption,
  getRestoredPageSupport,
  getStyles,
  openOptions,
} from './utils';

export default Vue.extend({
  name: 'App',

  components: {
    SButton,
    SHeading,
    SText,
    SThemeProvider,
    ToggleStylebot,
    UnsupportedPage,
  },

  data(): {
    tab?: chrome.tabs.Tab;
    pageSupport: PageSupport | null;
    styles: Array<Style>;
    isOpen: boolean;
    appearance: StylebotAppearance;
    commands?: StylebotCommands;
  } {
    return {
      tab: undefined,
      pageSupport: null,
      styles: [],
      isOpen: false,
      appearance: 'system',
      commands: undefined,
    };
  },

  computed: {
    domain(): string {
      return getNewStyleUrl(this.tab?.url ?? '');
    },

    styleShortcut(): string {
      return this.commands?.stylebot ?? '';
    },
  },

  created(): void {
    getOption('appearance', appearance => {
      this.appearance = (appearance as StylebotAppearance) ?? 'system';
    });

    getCommands(commands => {
      this.commands = commands;
    });

    getCurrentTab(tab => {
      this.tab = tab;
      this.loadPageSupport(tab);
    });
  },

  methods: {
    async loadPageSupport(tab: chrome.tabs.Tab): Promise<void> {
      const support = await getRestoredPageSupport(tab);
      this.pageSupport = support;

      if (support !== 'supported') {
        return;
      }

      if (tab.id !== undefined) {
        getIsStylebotOpen(tab, isOpen => {
          this.isOpen = isOpen;
        });
      }

      this.loadStyles();
    },

    loadStyles(): void {
      if (!this.tab) {
        return;
      }

      getStyles(this.tab, ({ styles }) => {
        this.styles = styles.filter(hasAnyCss);
      });
    },

    toggleStyle(style: Style): void {
      const enabled = !style.enabled;

      if (enabled) {
        enableStyle(style.url);
      } else {
        disableStyle(style.url);
      }

      this.styles = this.styles.map(item =>
        item.url === style.url ? { ...item, enabled } : item
      );
    },

    openOptions(): void {
      openOptions();
    },
  },
});
</script>

<style lang="scss">
html,
body,
#app {
  width: 100%;
  min-width: 100vw;
  height: 100%;
  min-height: 100dvh;
}

html,
body {
  height: 100dvh;
  color-scheme: light dark;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: var(--font-ui, 'Geist', system-ui, sans-serif);
  font-size: 14px;
}

.popup {
  width: 100vw;
  max-width: 100vw;
  height: 100dvh;
  min-height: 100dvh;
  max-height: 100dvh;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.popup-header {
  padding: 14px 16px;
  border-bottom: 1px solid var(--panel-border);
}

.popup-header-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.popup-header-domain {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.popup-styles {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 12px;
}

.style-row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 8px 4px;
  border-bottom: 1px solid var(--panel-border);
}

.style-url {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.style-row input {
  width: 20px;
  height: 20px;
  flex: none;
}

.popup-footer {
  display: flex;
  justify-content: stretch;
  padding: 12px 16px;
  border-top: 1px solid var(--panel-border);
}

.popup-footer .pill-btn {
  width: 100%;
}
</style>
