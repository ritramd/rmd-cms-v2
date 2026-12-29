<script setup lang="ts">
// Figma: compact page header on Atur Produk (1097:22028) — title, bordered search, round bell and avatar.
// Penjualan (1097:20239) adds a filter row below it through the default slot.
// Below lg: the mobile page bar, then an optional strip, the search field and the filters (1097:60219).
import NotificationMenu from '@/components/announcement/NotificationMenu.vue'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import MobileTopBar from '@/components/layout/MobileTopBar.vue'
import SyncCode from '@/components/layout/SyncCode.vue'
import ProfileMenu from '@/components/profile/ProfileMenu.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { getSession } from '@/services/auth'

withDefaults(
  defineProps<{
    title: string
    /** Wide screens: one line under the title. */
    subtitle?: string
    /** Phones: shorter title for the page bar. */
    mobileTitle?: string
    searchPlaceholder?: string
  }>(),
  {
    subtitle: undefined,
    mobileTitle: undefined,
    searchPlaceholder: '',
  },
)

defineEmits<{
  /** Enter in the search field. */
  submit: [query: string]
}>()

defineSlots<{
  /** Filter row below the title. */
  default?: () => unknown
  /** Phones: replaces the filter row. */
  mobile?: () => unknown
  /** Phones: buttons in the page bar, before the bell. */
  actions?: () => unknown
  /** Phones: full-width band under the page bar (active filter, machine name). */
  strip?: () => unknown
}>()

const search = defineModel<string>('search', { default: '' })
const userName = getSession()?.name ?? 'Admin'
const { isMobile, isDesktop } = useBreakpoint()
</script>

<template>
  <header v-if="isDesktop" class="flex flex-col gap-6 px-8" :class="$slots.default ? 'pt-6 pb-[25px]' : 'pt-10 pb-10'">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold text-ink-black">{{ title }}</h1>
        <p v-if="subtitle" class="mt-1 text-sm text-ink">{{ subtitle }}</p>
      </div>
      <div class="flex items-center gap-4">
        <HeaderSearchField
          v-if="searchPlaceholder"
          v-model="search"
          data-tour="page-search"
          :placeholder="searchPlaceholder"
          class="w-64 max-w-[50vw]"
          @submit="$emit('submit', $event)"
        />
        <SyncCode />
        <NotificationMenu trigger="round" data-tour="notifications" />
        <!-- User avatar with profile dropdown (Figma 1097:12648) -->
        <ProfileMenu :name="userName" shape="round" />
      </div>
    </div>
    <!-- Same spacing as before; the wrapper only marks the filter row for the page tours. -->
    <div v-if="$slots.default" data-tour="page-filters" class="flex flex-col gap-6">
      <slot />
    </div>
  </header>
  <!-- The bar is a sibling of the rest: inside a short header it couldn't stay on screen while the page scrolls. -->
  <template v-else>
    <MobileTopBar :title="isMobile && mobileTitle ? mobileTitle : title">
      <template v-if="isMobile && $slots.actions" #actions><slot name="actions" /></template>
    </MobileTopBar>
    <slot v-if="isMobile" name="strip" />
    <div class="flex flex-col gap-3 px-4 py-4 md:px-8">
      <HeaderSearchField
        v-if="searchPlaceholder"
        v-model="search"
        data-tour="page-search"
        :placeholder="searchPlaceholder"
        @submit="$emit('submit', $event)"
      />
      <slot v-if="isMobile && $slots.mobile" name="mobile" />
      <div v-else-if="$slots.default" data-tour="page-filters" class="flex flex-col gap-4">
        <slot />
      </div>
    </div>
  </template>
</template>
