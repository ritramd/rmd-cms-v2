<script setup lang="ts">
// Figma mobile: switch between two related pages (Flashsale / Almost Expired, 1097:71544).
import { RouterLink, useRoute } from 'vue-router'

defineProps<{
  /** Names the group for screen readers. */
  label: string
  items: { label: string; to: string }[]
}>()

const route = useRoute()
</script>

<template>
  <nav :aria-label="label" class="flex rounded-xl bg-line-soft p-1">
    <RouterLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :aria-current="route.path === item.to ? 'page' : undefined"
      class="flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
      :class="route.path === item.to ? 'bg-surface text-ink-strong shadow-card' : 'text-ink-muted'"
    >
      {{ item.label }}
    </RouterLink>
  </nav>
</template>
