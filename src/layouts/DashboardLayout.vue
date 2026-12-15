<script setup lang="ts">
// Figma: 1.7-D-Final Homepage shell (1097:42241) — sidebar + sticky header; below lg the menu is a drawer
// opened from the page bar (mobile 1097:77447).
import AppHeader from '@/components/layout/AppHeader.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import NavDrawer from '@/components/layout/NavDrawer.vue'
import ReadOnlyBanner from '@/components/layout/ReadOnlyBanner.vue'
import TourHelpButton from '@/components/tour/TourHelpButton.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useNavDrawer } from '@/composables/useNavDrawer'
import { useReadOnly } from '@/composables/useReadOnly'
import { getSession } from '@/services/auth'

withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    noPadding?: boolean
    hideHeader?: boolean
    /** The page uses `v-model:search`; below lg the default header only shows its search field then. */
    searchable?: boolean
    /** Leaves out the app sidebar and help button (Live Preview fullscreen) while the page stays mounted. */
    bare?: boolean
  }>(),
  {
    noPadding: false,
    hideHeader: false,
    searchable: false,
    bare: false,
  },
)

const search = defineModel<string>('search', { default: '' })
const { isDesktop } = useBreakpoint()
const { open: drawerOpen } = useNavDrawer()
const readOnly = useReadOnly()
const userName = getSession()?.name ?? 'Admin'
</script>

<template>
  <div class="flex min-h-screen bg-canvas pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
    <!-- One of the two, never both: each keeps its own copy of the open groups and saves it when it closes. -->
    <template v-if="!bare">
      <AppSidebar v-if="isDesktop" class="sticky top-0 h-screen shrink-0" />
      <NavDrawer v-else-if="drawerOpen" />
    </template>
    <!-- A page without padding (Live Preview) fills the screen that is left under the bars instead of scrolling. -->
    <div class="flex min-w-0 flex-1 flex-col" :class="noPadding && 'h-screen max-lg:h-dvh'">
      <ReadOnlyBanner v-if="readOnly && !bare" />
      <!-- Pages whose design has a different header (e.g. Atur Produk) pass their own. -->
      <slot v-if="!hideHeader" name="header">
        <AppHeader v-model:search="search" :title="title" :subtitle="subtitle" :user-name="userName" :searchable="searchable">
          <!-- Phones: a row right under the page bar. -->
          <template v-if="$slots.strip" #strip><slot name="strip" /></template>
        </AppHeader>
      </slot>
      <main :class="noPadding ? 'flex flex-1 flex-col min-h-0' : 'flex flex-col gap-4 px-4 pb-8 md:gap-8 md:px-8 md:pb-12'">
        <slot />
      </main>
    </div>
    <!-- Replays the product tour (the overlay itself lives in App.vue). -->
    <TourHelpButton v-if="!bare" />
  </div>
</template>
