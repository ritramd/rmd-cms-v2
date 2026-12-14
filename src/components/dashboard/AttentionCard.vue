<script setup lang="ts">
// Figma: Perlu Perhatian card (1097:42336); on phones one tinted card per entry (1097:56298)
import type { IconName } from '@/assets/icons'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { AttentionItem } from '@/types/dashboard'

defineProps<{
  items: AttentionItem[]
  loading?: boolean
  error?: string | null
}>()

defineEmits<{
  retry: []
  selectItem: [item: AttentionItem]
}>()

const { isMobile } = useBreakpoint()

const kinds: Record<AttentionItem['kind'], { icon: IconName; tile: string; highlight: string; card: string }> = {
  'low-stock': {
    icon: 'restock',
    tile: 'bg-warning-soft',
    highlight: 'text-warning',
    card: 'border-warning-light bg-warning-soft/50',
  },
  disconnected: {
    icon: 'power-off',
    tile: 'bg-danger-soft',
    highlight: 'text-danger',
    card: 'border-danger/60 bg-danger-soft/50',
  },
}
</script>

<template>
  <section v-if="isMobile" class="flex scroll-mt-20 flex-col gap-3" :aria-busy="loading">
    <h2 class="text-lg font-bold text-ink-strong">Perlu Perhatian</h2>
    <template v-if="loading">
      <div v-for="i in 2" :key="i" class="h-16 animate-pulse rounded-2xl bg-surface" />
    </template>
    <div v-else-if="error" class="flex flex-col items-start gap-2 rounded-2xl bg-surface p-4 shadow-card">
      <p class="text-sm text-ink-muted">{{ error }}</p>
      <button type="button" class="min-h-11 text-sm font-bold text-primary hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <template v-else>
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="flex w-full items-center gap-3 rounded-2xl border p-3 text-left focus-visible:outline-2 focus-visible:outline-primary"
        :class="kinds[item.kind].card"
        @click="$emit('selectItem', item)"
      >
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl" :class="kinds[item.kind].tile">
          <AppIcon :name="kinds[item.kind].icon" class="size-5" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm font-bold text-ink-strong">{{ item.title }}</span>
          <span class="flex gap-1 text-xs text-ink">
            <span class="truncate">{{ item.machine }}</span>
            <span class="shrink-0">· {{ item.detail }}</span>
          </span>
        </span>
        <AppIcon name="line-chevron-right" class="size-5 shrink-0" />
      </button>
      <p v-if="!items.length" class="rounded-2xl bg-surface p-4 text-sm text-ink-muted shadow-card">
        Semua mesin dalam kondisi baik.
      </p>
    </template>
  </section>

  <section
    v-else
    class="flex h-[230px] flex-col justify-between rounded-[32px] border border-white bg-surface p-6 shadow-card"
    :aria-busy="loading"
  >
    <h2 class="text-sm font-medium text-ink-muted">Perlu Perhatian</h2>
    <div v-if="loading" class="flex flex-1 flex-col justify-center gap-3">
      <div v-for="i in 2" :key="i" class="h-11 animate-pulse rounded-xl bg-surface-muted" />
    </div>
    <div v-else-if="error" class="flex flex-1 flex-col items-start justify-center gap-2">
      <p class="text-sm text-ink-muted">{{ error }}</p>
      <button type="button" class="text-sm font-bold text-primary hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <ul v-else-if="items.length" class="flex flex-1 flex-col justify-center divide-y divide-line-soft">
      <li
        v-for="item in items"
        :key="item.id"
        class="group flex items-center gap-3 py-2.5 cursor-pointer rounded-xl transition-colors hover:bg-surface-muted/60 px-2 -mx-2"
        :title="`Filter mesin untuk ${item.title}`"
        @click="$emit('selectItem', item)"
      >
        <span class="shrink-0 rounded-lg px-2 pt-[9px] pb-[11px]" :class="kinds[item.kind].tile">
          <AppIcon :name="kinds[item.kind].icon" class="my-[3px]" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold text-ink-strong truncate">{{ item.title }}</p>
          <p class="text-xs text-ink-muted truncate" :title="`${item.machine} - ${item.detail}`">
            {{ item.machine }} -
            <span class="font-medium" :class="kinds[item.kind].highlight">{{ item.detail }}</span>
          </p>
        </div>
      </li>
    </ul>
    <p v-else class="flex flex-1 items-center text-sm text-ink-muted">Semua mesin dalam kondisi baik.</p>
  </section>
</template>
