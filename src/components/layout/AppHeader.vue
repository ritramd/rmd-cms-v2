<script setup lang="ts">
// Figma: header.sticky (1097:42276); below lg the mobile page bar (1097:56298).
import NotificationMenu from '@/components/announcement/NotificationMenu.vue'
import MobileTopBar from '@/components/layout/MobileTopBar.vue'
import SearchInput from '@/components/layout/SearchInput.vue'
import SyncCode from '@/components/layout/SyncCode.vue'
import ProfileMenu from '@/components/profile/ProfileMenu.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

defineProps<{
  title: string
  subtitle?: string
  userName: string
  /** The page uses the search. Below lg the field only shows then. */
  searchable?: boolean
}>()

const search = defineModel<string>('search', { default: '' })
const { isDesktop, isMobile } = useBreakpoint()
</script>

<template>
  <header v-if="isDesktop" class="sticky top-0 z-10 bg-canvas/80 px-8 py-6 backdrop-blur-[6px]">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-ink-black">{{ title }}</h1>
        <p v-if="subtitle" class="text-sm text-ink">{{ subtitle }}</p>
      </div>
      <div class="flex items-center gap-4">
        <SearchInput v-model="search" data-tour="page-search" placeholder="Cari nama atau kode mesin..." class="w-80 max-w-[50vw]" />
        <SyncCode />
        <NotificationMenu data-tour="notifications" />
        <!-- User avatar with profile dropdown (Figma 1097:12648) -->
        <ProfileMenu :name="userName" />
      </div>
    </div>
  </header>
  <template v-else>
    <MobileTopBar :title="title" />
    <slot v-if="isMobile" name="strip" />
    <div class="flex flex-col gap-3 px-4 py-4 md:px-8">
      <p v-if="subtitle" class="text-sm text-ink">{{ subtitle }}</p>
      <SearchInput v-if="searchable" v-model="search" data-tour="page-search" placeholder="Cari..." class="w-full" />
    </div>
  </template>
</template>
