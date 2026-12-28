<template>
  <div>
    <site-profiles
      v-if="listsProfiles"
      active-actions-only
      :url="site.url"
      :profiles="profiles"
      :active-profile="activeProfile"
      :enabled="enabled"
      :publish-items="publishItems"
      :editing-enabled="false"
      @pick="$emit('pick', $event)"
      @publish="$emit('publish', $event)"
      @rename="(id, name) => $emit('rename', id, name)"
      @delete="$emit('delete', $event)"
    >
      <gallery-link
        v-if="galleryCount"
        :count="galleryCount"
        @click="$emit('browse')"
      >
        {{ t('styles_in_gallery') }}
      </gallery-link>
    </site-profiles>

    <template v-else>
      <div class="popup-header">
        <div class="popup-header-title">
          <s-heading as="h1" size="md" class="popup-header-domain">
            {{ site ? site.url : domain }}
          </s-heading>
        </div>
      </div>

      <div v-if="site" class="popup-menu">
        <style-component
          v-if="styles.length === 1"
          site
          native
          :url="site.url"
          :name="profiles[0].name"
          :disable-toggle="readerShown"
          :initial-enabled="site.enabled"
          :publish-item="publishItems[profiles[0].id] || null"
          :editing-enabled="false"
          @rename="$emit('rename', profiles[0].id, $event)"
          @publish="$emit('publish', profiles[0].id)"
          @delete="$emit('delete-style')"
          @toggle="$emit('toggle', $event)"
        />
        <template v-else>
          <style-component
            v-for="style in styles"
            :key="style.url"
            native
            :url="style.url"
            :disable-toggle="readerShown"
            :initial-enabled="style.enabled"
            :profiles="profilesOf(style)"
            :editable="style.url !== site.url"
          />
        </template>

        <gallery-link
          v-if="galleryCount"
          :count="galleryCount"
          @click="$emit('browse')"
        >
          {{ t('styles_in_gallery') }}
        </gallery-link>
      </div>
    </template>

    <!-- With one style, its options need no name beyond the row above. -->
    <section v-if="options.length" :aria-label="optionsTitle">
      <s-text v-if="listsProfiles" as="h2" class="popup-caption">
        {{ optionsTitle }}
      </s-text>
      <s-style-options
        native
        class="popup-menu"
        :options="options"
        @option="(name, value) => $emit('option', name, value)"
      />
    </section>

    <div v-if="readable || readability" class="popup-menu">
      <readability
        native
        :tab="tab"
        :initial-readability="readability"
        @change="$emit('readability', $event)"
      />
    </div>
  </div>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';
import { SHeading, SStyleOptions, SText } from '@stylebot/components';
import { listProfiles } from '@stylebot/saved-styles';
import type { ProfileSummary } from '@stylebot/saved-styles';
import type { GalleryMenuItem } from '@stylebot/gallery';
import type { Style, StyleOption } from '@stylebot/types';

import GalleryLink from './GalleryLink.vue';
import Readability from './Readability.vue';
import SiteProfiles from './SiteProfiles.vue';
import StyleComponent from './Style.vue';

/**
 * The popup's menu on iPhone, as the cards of an iOS settings sheet: the
 * page's styles and the way to more, then the applied style's options, then
 * Readability. iPhone has no editor, so nothing here opens it.
 */
export default Vue.extend({
  name: 'IphoneMenu',

  components: {
    GalleryLink,
    Readability,
    SHeading,
    SiteProfiles,
    SStyleOptions,
    SText,
    StyleComponent,
  },

  props: {
    tab: {
      type: Object as PropType<chrome.tabs.Tab>,
      required: true,
    },

    // Names the page while it has no style.
    domain: {
      type: String,
      required: true,
    },

    // Every style matching the page, its own first.
    styles: {
      type: Array as PropType<Array<Style>>,
      required: true,
    },

    // The profiles of the page's own style.
    profiles: {
      type: Array as PropType<Array<ProfileSummary>>,
      required: true,
    },

    activeProfile: {
      type: String,
      required: true,
    },

    enabled: Boolean,

    options: {
      type: Array as PropType<Array<StyleOption>>,
      required: true,
    },

    publishItems: {
      type: Object as PropType<Record<string, GalleryMenuItem | null>>,
      required: true,
    },

    // How many gallery styles there are to try on the site.
    galleryCount: {
      type: Number,
      required: true,
    },

    // Whether the page can be shown in the reader, and whether it is.
    readable: Boolean,
    readability: Boolean,
  },

  computed: {
    site(): Style | null {
      return this.styles[0] ?? null;
    },

    listsProfiles(): boolean {
      return this.styles.length === 1 && this.profiles.length > 1;
    },

    readerShown(): boolean {
      return this.readable && this.readability;
    },

    optionsTitle(): string {
      const active = this.profiles.find(({ id }) => id === this.activeProfile);

      if (active?.name) {
        return active.name;
      }

      return this.t(this.listsProfiles ? 'profile_default_name' : 'style');
    },
  },

  methods: {
    profilesOf(style: Style): Array<ProfileSummary> {
      return listProfiles(style);
    },
  },
});
</script>

<style lang="scss" scoped>
@include iphone {
  .popup-header {
    padding: 10px 16px;
    padding-inline-start: 32px;
  }

  .popup-caption {
    @include iphone-caption;
  }

  .popup-menu ::v-deep .style-option {
    @include iphone-row;

    padding: 0 16px;
  }
}
</style>
