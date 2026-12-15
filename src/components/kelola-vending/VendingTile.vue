<script setup lang="ts">
// Figma mobile: one machine in the two-column grid of Daftar Vending (1097:63416). Renaming is in the sheet it opens.
import AppIcon from '@/components/ui/AppIcon.vue'
import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { formatWibDateTime } from '@/utils/format'
import { machinePhoto } from '@/utils/vending'

defineProps<{
  machine: KelolaVendingMachine
}>()

defineEmits<{
  select: [machine: KelolaVendingMachine]
}>()
</script>

<template>
  <button
    type="button"
    aria-haspopup="dialog"
    class="flex min-w-0 flex-col overflow-clip rounded-2xl bg-surface text-left shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    @click="$emit('select', machine)"
  >
    <span class="relative flex h-[110px] w-full shrink-0 items-center justify-center bg-canvas p-2">
      <img :src="machinePhoto(machine)" alt="" class="h-full max-w-full object-contain mix-blend-multiply" loading="lazy" />
      <span
        class="absolute top-2 right-2 size-2.5 rounded-full ring-2 ring-surface"
        :class="machine.isOnline ? 'bg-success' : 'bg-danger'"
      />
      <span class="sr-only">{{ machine.isOnline ? 'Online' : 'Offline' }}</span>
      <span
        v-if="machine.temperature !== '-'"
        class="absolute bottom-2 left-2 rounded-full bg-ink-strong/70 px-2 py-0.5 text-[11px] font-semibold text-white"
      >
        {{ machine.temperature }}
      </span>
    </span>
    <span class="flex w-full flex-1 flex-col gap-1 p-3">
      <span class="text-sm font-bold break-all text-ink-strong">{{ machine.code }}</span>
      <span class="line-clamp-2 text-xs text-ink-muted">{{ machine.name }}</span>
      <span class="mt-auto flex items-start gap-1 pt-1 text-[11px] text-ink-muted">
        <AppIcon name="clock" class="size-3.5 shrink-0" />
        <span class="sr-only">Terakhir online</span>
        <span>{{ formatWibDateTime(machine.last_online) }}</span>
      </span>
    </span>
  </button>
</template>
