<script setup lang="ts">
// Loading and failed states shared by the recap tabs; the tab's content goes in the slot.
import StatePanel from '@/components/ui/StatePanel.vue'

defineProps<{
  loading: boolean
  error: string | null
  errorTitle: string
}>()

defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="loading" class="flex flex-col gap-4" role="status" aria-label="Memuat rekap">
    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div v-for="i in 4" :key="i" class="h-28 animate-pulse rounded-2xl bg-surface shadow-card" />
    </div>
    <div class="h-72 animate-pulse rounded-2xl bg-surface shadow-card" />
  </div>
  <StatePanel v-else-if="error" variant="error" :title="errorTitle" :description="error" @retry="$emit('retry')" />
  <div v-else class="flex flex-col gap-4">
    <slot />
  </div>
</template>
