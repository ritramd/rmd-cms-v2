<script setup lang="ts">
// Figma: 5.7-D-UI Material (1097:16416, 1097:16514) Table
import { computed } from 'vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import { useReadOnly } from '@/composables/useReadOnly'
import UiMaterialRow from './UiMaterialRow.vue'
import type { Advertisement } from '@/types/advertisement'

const props = defineProps<{
  items: Advertisement[]
  selectedIds: number[]
  /** Every item, over all pages: "select all" picks these, and `items` is only the page. */
  totalItems: number
  loading?: boolean
  /** Load failure, shown in place of the rows with a retry. */
  error?: string | null
  /** A date range is applied, so "no rows" means no match rather than no content yet. */
  filtered?: boolean
  /** Row number of the first item (the page's offset + 1). */
  startIndex?: number
}>()

const emit = defineEmits<{
  toggleSelectAll: []
  toggleSelect: [id: number]
  previewMedia: [ad: Advertisement]
  apply: [ad: Advertisement]
  delete: [ad: Advertisement]
  retry: []
}>()

const readOnly = useReadOnly()
const allSelected = computed(() => props.totalItems > 0 && props.selectedIds.length === props.totalItems)
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left font-inter border-collapse min-w-[1000px]">
      <thead class="border-b border-line">
        <tr class="text-[12px] font-semibold uppercase tracking-[0.6px] text-ink">
          <th scope="col" class="w-[64px] px-[24px] py-[16px] text-center">
            <AppCheckbox
              :model-value="allSelected"
              :indeterminate="selectedIds.length > 0 && !allSelected"
              label="Pilih semua konten"
              :disabled="loading || !!error || items.length === 0"
              @update:model-value="emit('toggleSelectAll')"
            />
          </th>
          <th scope="col" class="w-[84px] px-[24px] py-[16px] text-left">No</th>
          <th scope="col" class="min-w-[160px] px-[24px] py-[16px] text-left">Advertiser</th>
          <th scope="col" class="min-w-[160px] px-[24px] py-[16px] text-left">Deskripsi</th>
          <th scope="col" class="min-w-[140px] px-[24px] py-[16px] text-left">POSISI</th>
          <th scope="col" class="w-[200px] px-[24px] py-[16px] text-center">PRATINJAU</th>
          <th scope="col" class="min-w-[140px] px-[24px] py-[16px] text-right">Dibuat Pada</th>
          <th scope="col" class="min-w-[140px] px-[24px] py-[16px] text-center">Daftar VM</th>
          <th scope="col" class="min-w-[120px] px-[24px] py-[16px] text-right">Jadwal</th>
          <th v-if="!readOnly" scope="col" class="w-[140px] px-[24px] py-[16px] text-right">Action</th>
        </tr>
      </thead>

      <!-- Loading: skeleton rows shaped like the columns -->
      <tbody v-if="loading" class="divide-y divide-line" aria-busy="true">
        <tr v-for="i in 5" :key="i" class="animate-pulse">
          <td class="px-[24px] py-[16px]"><div class="mx-auto size-4 rounded bg-canvas" /></td>
          <td class="px-[24px] py-[16px]"><div class="h-4 w-5 rounded bg-canvas" /></td>
          <td class="px-[24px] py-[16px]"><div class="h-4 w-28 rounded bg-canvas" /></td>
          <td class="px-[24px] py-[16px]"><div class="h-4 w-24 rounded bg-canvas" /></td>
          <td class="px-[24px] py-[16px]"><div class="h-4 w-16 rounded bg-canvas" /></td>
          <td class="py-[16px]"><div class="mx-auto h-[60px] w-[100px] rounded-lg bg-canvas" /></td>
          <td class="px-[24px] py-[16px]"><div class="ml-auto h-4 w-24 rounded bg-canvas" /></td>
          <td class="px-[24px] py-[16px]"><div class="mx-auto h-6 w-20 rounded-full bg-canvas" /></td>
          <td class="px-[24px] py-[16px]"><div class="ml-auto h-4 w-16 rounded bg-canvas" /></td>
          <td v-if="!readOnly" class="px-[24px] py-[16px]"><div class="ml-auto h-8 w-20 rounded-lg bg-canvas" /></td>
        </tr>
      </tbody>

      <tbody v-else-if="error">
        <tr>
          <td colspan="10" class="py-16 px-4 text-center" role="alert">
            <p class="text-base font-semibold text-offline-text">Data UI Material gagal dimuat</p>
            <p class="mt-1 text-sm text-ink">
              {{ error }}
              <button class="ml-2 font-medium text-action-hover hover:underline" @click="emit('retry')">Coba lagi</button>
            </p>
          </td>
        </tr>
      </tbody>

      <tbody v-else-if="items.length === 0">
        <tr>
          <td colspan="10" class="py-16 px-4 text-center">
            <template v-if="filtered">
              <p class="text-base font-semibold text-ink-black">Tidak ada konten di rentang tanggal ini</p>
              <p class="mt-1 text-sm text-ink">Coba ubah atau reset filter tanggal.</p>
            </template>
            <template v-else>
              <p class="text-base font-semibold text-ink-black">Belum ada konten UI Material</p>
              <p v-if="!readOnly" class="mt-1 text-sm text-ink">Klik Tambah Konten untuk mengunggah gambar atau video iklan pertama.</p>
            </template>
          </td>
        </tr>
      </tbody>

      <tbody v-else class="divide-y divide-line">
        <UiMaterialRow
          v-for="(item, idx) in items"
          :key="item.id"
          :ad="item"
          :index="(startIndex ?? 1) + idx"
          :selected="selectedIds.includes(item.id)"
          @toggle-select="emit('toggleSelect', $event)"
          @preview-media="emit('previewMedia', $event)"
          @apply="emit('apply', $event)"
          @delete="emit('delete', $event)"
        />
      </tbody>
    </table>
  </div>
</template>
