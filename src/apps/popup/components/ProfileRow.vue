<template>
  <div
    class="profile-row"
    :class="{ checked, disabled, 'menu-open': menuOpen }"
  >
    <div v-if="renaming" class="profile-option">
      <profile-name-input
        :value="value"
        :error="error"
        @input="$emit('input', $event)"
        @submit="$emit('submit')"
        @cancel="$emit('cancel')"
      />
      <span class="check-slot" aria-hidden="true">
        <check-icon v-if="checked" :size="16" />
      </span>
    </div>

    <button
      v-else
      type="button"
      role="radio"
      class="profile-option"
      :aria-checked="checked ? 'true' : 'false'"
      :disabled="disabled"
      @click="$emit('pick')"
    >
      <s-text as="span" size="large" class="profile-name">{{ name }}</s-text>
      <span class="check-slot" aria-hidden="true">
        <check-icon v-if="checked" :size="16" />
      </span>
    </button>

    <template v-if="actions">
      <button
        ref="more"
        type="button"
        class="row-more"
        :aria-label="t('profile_actions')"
        aria-haspopup="menu"
        :aria-expanded="menuOpen ? 'true' : 'false'"
        @click="$emit('more')"
      >
        <more-icon :size="16" />
      </button>

      <profile-menu
        v-if="menuOpen"
        :editing-enabled="editingEnabled"
        :publish-item="publishItem"
        @edit="$emit('edit')"
        @publish="$emit('publish')"
        @rename="$emit('rename')"
        @delete="$emit('delete')"
        @close="closeMenu"
      />
    </template>
  </div>
</template>

<script lang="ts">
import type { PropType } from 'vue';
import Vue from 'vue';
import { SText } from '@stylebot/components';
import { CheckIcon, MoreIcon } from '@stylebot/icons';

import ProfileMenu from './ProfileMenu.vue';
import ProfileNameInput from './ProfileNameInput.vue';
import type { GalleryMenuItem } from '@stylebot/gallery';

/**
 * One row of the popup's profile list: No style, or a profile with a •••
 * for its own actions, whose name turns into a field while it's renamed.
 */
export default Vue.extend({
  name: 'ProfileRow',

  components: {
    SText,
    CheckIcon,
    MoreIcon,
    ProfileMenu,
    ProfileNameInput,
  },

  props: {
    name: {
      type: String,
      required: true,
    },

    checked: Boolean,
    disabled: Boolean,
    menuOpen: Boolean,
    renaming: Boolean,

    // Whether the row has a ••• for its own actions.
    actions: {
      type: Boolean,
      default: true,
    },

    // Whether the popup can open the editor, which iPhone doesn't offer.
    editingEnabled: {
      type: Boolean,
      default: true,
    },

    // The name being typed while renaming.
    value: {
      type: String,
      default: '',
    },

    error: {
      type: String,
      default: '',
    },

    publishItem: {
      type: Object as PropType<GalleryMenuItem | null>,
      default: null,
    },
  },

  methods: {
    /**
     * Closes the menu and hands focus back to the ••• that opened it.
     */
    closeMenu(): void {
      this.$emit('close-menu');
      (this.$refs.more as HTMLElement | undefined)?.focus();
    },
  },
});
</script>

<style lang="scss" scoped>
.profile-row {
  position: relative;
  display: flex;
  align-items: center;
  height: var(--popup-row-height, 34px);
  border-radius: 7px;
  --row-check-opacity: 1;
  --row-more-opacity: var(--popup-row-actions-shown, 0);

  &:hover,
  &:has(:focus-visible),
  &.menu-open {
    --row-check-opacity: var(--popup-row-actions-shown, 0);
    --row-more-opacity: 1;
  }

  &:has(:focus-visible),
  &.menu-open {
    background: var(--hover-tint);
  }

  @include hover-capable {
    &:hover:not(.disabled) {
      background: var(--hover-tint);
    }
  }
}

.profile-option {
  @include button-reset;

  display: flex;
  flex: 1;
  align-items: center;
  gap: 12px;
  min-width: 0;
  height: 100%;
  padding: 0 10px;
  border-radius: 7px;
  cursor: pointer;

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }

  @include focus-ring;
}

.check-slot {
  display: flex;
  justify-content: center;
  flex: none;
  width: 16px;
  color: var(--accent-text);
  opacity: var(--row-check-opacity);

  .previewing & {
    color: var(--text-muted);
  }

  .profile-row:has(.row-more) & {
    margin-right: calc(
      var(--popup-row-actions-shown, 0) * var(--popup-menu-button-size, 26px)
    );
  }

  .profile-row:not(:has(.row-more)) & {
    opacity: 1;
  }
}

.profile-name {
  @include truncate;

  flex: 1;
  min-width: 0;

  .checked & {
    font-weight: 600;
  }
}

.row-more {
  @include button-reset;

  position: absolute;
  top: calc(
    (var(--popup-row-height, 34px) - var(--popup-menu-button-size, 26px)) / 2
  );
  right: 5px;
  display: flex;
  width: var(--popup-menu-button-size, 26px);
  height: var(--popup-menu-button-size, 26px);
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  color: var(--text-muted);
  opacity: var(--row-more-opacity);
  cursor: pointer;

  .menu-open & {
    color: var(--text-primary);
  }

  @include hover-capable {
    &:hover {
      color: var(--text-primary);
    }
  }

  @include focus-ring;
}

@include iphone-popup {
  .profile-row {
    @include iphone-row;
  }

  .profile-option {
    @include iphone-row-button;
  }

  .profile-name {
    font-weight: 400;
  }

  .check-slot {
    @include iphone-check-slot;
  }

  .checked .check-slot::before {
    @include iphone-check;
  }

  .row-more {
    position: relative;
    top: auto;
    right: auto;
    align-self: center;
    margin-inline-end: 4px;
    opacity: 1;
  }

  .row-more svg {
    width: 1.3rem;
    height: 1.3rem;
  }
}
</style>
