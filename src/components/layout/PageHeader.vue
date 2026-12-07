<script setup lang="ts">
// Figma: compact page header on Atur Produk (1097:22028) — title, bordered search, round bell and avatar.
// Penjualan (1097:20239) adds a filter row below it through the default slot.
import NotificationMenu from '@/components/announcement/NotificationMenu.vue'
import ProfileMenu from '@/components/profile/ProfileMenu.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { getSession } from '@/services/auth'

withDefaults(
  defineProps<{
    title: string
    searchPlaceholder?: string
  }>(),
  {
    searchPlaceholder: '',
  },
)

defineEmits<{
  /** Enter in the search field. */
  submit: [query: string]
}>()

const search = defineModel<string>('search', { default: '' })
const userName = getSession()?.name ?? 'Admin'
</script>

<template>
  <header class="flex flex-col gap-6 px-8" :class="$slots.default ? 'pt-6 pb-[25px]' : 'pt-10 pb-10'">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-2xl font-bold text-ink-strong">{{ title }}</h1>
      <div class="flex items-center gap-4">
        <label v-if="searchPlaceholder" class="relative block w-64 max-w-[50vw]" data-tour="page-search">
          <span class="sr-only">{{ searchPlaceholder }}</span>
          <AppIcon name="search-sm" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
          <input
            v-model="search"
            type="search"
            :placeholder="searchPlaceholder"
            class="w-full rounded-lg border border-line bg-surface py-[9px] pr-3 pl-9 text-sm text-ink-strong outline-none placeholder:text-ink-subtle focus:border-primary focus:ring-2 focus:ring-primary/20"
            @keydown.enter="$emit('submit', search)"
          />
        </label>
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
</template>
