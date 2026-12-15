<script setup lang="ts">
// Figma mobile: "Filter Konten" (1097:69110, 1097:69343). Filters the ads already loaded.
import { ref, useId, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'

const props = defineProps<{
  open: boolean
  advertiser: string
  spot: string
  advertisers: string[]
  spots: string[]
}>()

const emit = defineEmits<{
  close: []
  /** Empty strings: no filter. */
  apply: [advertiser: string, spot: string]
}>()

const id = useId()
const advertiser = ref('')
const spot = ref('')

watch(
  () => props.open,
  (open) => {
    if (!open) return
    advertiser.value = props.advertiser
    spot.value = props.spot
  },
  { immediate: true },
)

function apply(nextAdvertiser: string, nextSpot: string) {
  emit('apply', nextAdvertiser, nextSpot)
  emit('close')
}
</script>

<template>
  <AppModal :open="open" title="Filter Konten" width="w-[420px]" @close="$emit('close')">
    <form class="flex flex-col gap-4" @submit.prevent="apply(advertiser, spot)">
      <div class="flex flex-col gap-1.5">
        <label :for="`${id}-advertiser`" :class="fieldLabelClass">Pengiklan</label>
        <select :id="`${id}-advertiser`" v-model="advertiser" :class="[fieldClass, fieldStateClass(false)]">
          <option value="">Semua pengiklan</option>
          <option v-for="name in advertisers" :key="name" :value="name">{{ name }}</option>
        </select>
      </div>
      <div class="flex flex-col gap-1.5">
        <label :for="`${id}-spot`" :class="fieldLabelClass">Posisi</label>
        <select :id="`${id}-spot`" v-model="spot" class="capitalize" :class="[fieldClass, fieldStateClass(false)]">
          <option value="">Semua posisi</option>
          <option v-for="name in spots" :key="name" :value="name">{{ name }}</option>
        </select>
      </div>
      <div class="sheet-footer flex justify-end gap-3">
        <AppButton @click="apply('', '')">Reset</AppButton>
        <AppButton type="submit" variant="primary">Terapkan</AppButton>
      </div>
    </form>
  </AppModal>
</template>
