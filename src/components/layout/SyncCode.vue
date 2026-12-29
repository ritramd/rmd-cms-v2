<script setup lang="ts">
// "Kode Sync" of the day in every page header (UAT 2026-12-29); v1 had it on the dashboard as "Vending sync".
import { onMounted, ref } from 'vue'
import { fetchSyncCode } from '@/services/syncCode'

defineProps<{
  /** Page bar: a shorter label. */
  compact?: boolean
}>()

const code = ref<string | null>(null)

onMounted(async () => {
  try {
    code.value = await fetchSyncCode()
  } catch {
    // Left out of the header; it must not get in the way of the page.
  }
})
</script>

<template>
  <p
    v-if="code"
    class="flex shrink-0 items-center gap-1.5 rounded-full bg-surface text-xs text-ink shadow-hairline"
    :class="compact ? 'px-2.5 py-1.5' : 'h-10 px-4'"
    title="Kode untuk sync mesin vending, berganti setiap hari"
  >
    <span><span :class="compact && 'sr-only'">Kode </span>Sync</span>
    <strong class="font-mono text-sm font-bold text-ink-black">{{ code }}</strong>
  </p>
</template>
