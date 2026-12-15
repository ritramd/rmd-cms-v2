<script setup lang="ts">
// Figma mobile: Pilih Tanggal sheet (1097:61479). Nothing changes until Terapkan Filter or Reset.
import { computed, ref, watch } from 'vue'
import DateField from '@/components/sales/DateField.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'

const props = defineProps<{
  open: boolean
  /** YYYY-MM-DD, or '' when empty. */
  startDate: string
  endDate: string
}>()

const emit = defineEmits<{
  close: []
  apply: [startDate: string, endDate: string]
}>()

const start = ref(props.startDate)
const end = ref(props.endDate)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    start.value = props.startDate
    end.value = props.endDate
  },
)

const rangeError = computed(() =>
  start.value && end.value && end.value < start.value ? 'Tanggal akhir tidak boleh sebelum tanggal awal.' : null,
)

function apply(startDate: string, endDate: string) {
  emit('apply', startDate, endDate)
  emit('close')
}
</script>

<template>
  <AppModal :open="open" title="Pilih Tanggal" width="w-[420px]" @close="$emit('close')">
    <form class="flex flex-col gap-4" @submit.prevent="!rangeError && apply(start, end)">
      <DateField v-model="start" label="Tanggal Mulai" class="sm:w-full sm:flex-none" />
      <DateField v-model="end" label="Tanggal Akhir" class="sm:w-full sm:flex-none" />
      <p v-if="rangeError" role="alert" class="text-sm text-danger-strong">{{ rangeError }}</p>
      <div class="flex gap-3 pt-1">
        <AppButton class="min-h-11 flex-1 justify-center" @click="apply('', '')">Reset</AppButton>
        <AppButton type="submit" variant="primary" class="min-h-11 flex-[2] justify-center" :disabled="rangeError !== null">
          Terapkan Filter
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
