<script setup lang="ts">
// v1 kelola-vending "Snapshot": the last screenshot the machine sent of its screen, with its age (UAT 2026-12-30).
import { computed, ref, watch } from 'vue'
import type { KelolaVendingMachine } from '@/types/kelolaVending'
import { machineSnapshotUrl, snapshotTakenAt } from '@/utils/vending'

const props = defineProps<{ machine: KelolaVendingMachine }>()

const DAY_MS = 24 * 60 * 60 * 1000
const failed = ref(false)
const url = computed(() => machineSnapshotUrl(props.machine))
watch(url, () => (failed.value = false))

const takenAt = computed(() => snapshotTakenAt(props.machine.snapshot))
const outdated = computed(() => !!takenAt.value && Date.now() - takenAt.value.getTime() > DAY_MS)
const takenText = computed(
  () =>
    takenAt.value &&
    `${new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }).format(takenAt.value)} WIB`,
)
</script>

<template>
  <figure class="flex min-h-0 flex-col gap-2">
    <p v-if="failed" class="py-6 text-center text-xs text-ink">Snapshot layar belum tersedia</p>
    <template v-else>
      <img
        :src="url"
        :alt="`Snapshot layar ${machine.code}`"
        class="min-h-0 w-full flex-1 rounded-lg object-contain"
        @error="failed = true"
      />
      <figcaption class="shrink-0 text-center text-[11px] text-ink">
        <span class="block">{{ takenText ? `Snapshot ${takenText}` : 'Snapshot terakhir dari mesin' }}</span>
        <span v-if="outdated" class="block font-semibold text-warning-text">
          Kedaluwarsa: lebih dari 24 jam, tampilan mesin bisa sudah berubah
        </span>
      </figcaption>
    </template>
  </figure>
</template>
