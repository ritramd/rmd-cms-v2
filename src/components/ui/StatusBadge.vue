<script setup lang="ts">
// Figma: status pill inside Component 9 (e.g. 11:1001, 11:1062, 11:1182)
import type { VendingStatus } from '@/types/vending'

defineProps<{
  status: VendingStatus
}>()

const styles: Record<VendingStatus, { label: string; pill: string; dot: string }> = {
  online: { label: 'Online', pill: 'bg-online-bg text-online-text', dot: 'mark-online' },
  offline: { label: 'Offline', pill: 'bg-offline-bg text-offline-text', dot: 'mark-offline' },
  maintenance: { label: 'Maintenance', pill: 'bg-warning-bg text-warning-text', dot: 'mark-warning' },
}
</script>

<template>
  <span class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold" :class="styles[status].pill">
    <span class="size-2 shrink-0 rounded-full" :class="styles[status].dot" />
    {{ styles[status].label }}
  </span>
</template>
