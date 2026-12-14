<script setup lang="ts">
// Phones: the order of a machine's sales, which the table changes through its column headers.
import { ref, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { SaleSortKey } from '@/types/sales'

type SortDir = 'asc' | 'desc'

const props = defineProps<{
  open: boolean
  sortBy: SaleSortKey
  sortDir: SortDir
}>()

const emit = defineEmits<{
  close: []
  apply: [sortBy: SaleSortKey, sortDir: SortDir]
}>()

const OPTIONS: { label: string; by: SaleSortKey; dir: SortDir }[] = [
  { label: 'Waktu terbaru', by: 'transaction_time', dir: 'desc' },
  { label: 'Waktu terlama', by: 'transaction_time', dir: 'asc' },
  { label: 'Metode bayar A–Z', by: 'payment_type', dir: 'asc' },
  { label: 'Metode bayar Z–A', by: 'payment_type', dir: 'desc' },
]

const currentIndex = () => OPTIONS.findIndex((option) => option.by === props.sortBy && option.dir === props.sortDir)
const chosen = ref(currentIndex())

watch(
  () => props.open,
  (open) => {
    if (open) chosen.value = currentIndex()
  },
)

function apply() {
  const option = OPTIONS[chosen.value]
  if (option) emit('apply', option.by, option.dir)
  emit('close')
}
</script>

<template>
  <AppModal :open="open" title="Urutkan" width="w-[420px]" @close="$emit('close')">
    <form class="flex flex-col gap-4" @submit.prevent="apply">
      <fieldset class="divide-y divide-line-soft">
        <legend class="sr-only">Urutkan transaksi menurut</legend>
        <label
          v-for="(option, i) in OPTIONS"
          :key="option.label"
          class="flex min-h-12 cursor-pointer items-center justify-between gap-3 text-sm font-medium text-ink-strong"
        >
          {{ option.label }}
          <input v-model="chosen" type="radio" name="sales-sort" :value="i" class="size-5 accent-primary-hover" />
        </label>
      </fieldset>
      <AppButton type="submit" variant="primary" class="min-h-11 justify-center">Terapkan</AppButton>
    </form>
  </AppModal>
</template>
