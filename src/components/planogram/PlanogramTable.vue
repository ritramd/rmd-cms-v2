<script setup lang="ts">
// Figma: 6.1 Planogram table card (1097:24685) with EntriesSelect, 11-column table, and EntriesFooter.
// Below 2xl the SKU moves under the product name, so every column fits without scrolling.
// On phones the same rows as cards (1097:58953).
import { computed } from 'vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import type { PlanogramItem } from '@/types/planogram'
import PlanogramTableRow from './PlanogramTableRow.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import PlanogramCards from './PlanogramCards.vue'

const props = withDefaults(
  defineProps<{
    items: PlanogramItem[]
    total: number
    totalPages: number
    loading?: boolean
    error?: string | null
    emptyText: string
    editable?: boolean
  }>(),
  {
    loading: false,
    error: null,
    editable: true,
  },
)

defineEmits<{
  retry: []
  detail: [item: PlanogramItem]
  edit: [item: PlanogramItem]
  delete: [item: PlanogramItem]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const { isMobile } = useBreakpoint()
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase'
</script>

<template>
  <PlanogramCards
    v-if="isMobile"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="items"
    :total="total"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    :editable="editable"
    @retry="$emit('retry')"
    @detail="$emit('detail', $event)"
    @edit="$emit('edit', $event)"
    @delete="$emit('delete', $event)"
  />
  <section v-else class="rounded-2xl border border-line/80 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-7 md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[980px] 2xl:min-w-[1120px] table-fixed text-left">
        <colgroup>
          <col class="w-12" />
          <col class="w-[76px]" />
          <col />
          <col class="hidden w-[132px] 2xl:table-column" />
          <col class="w-[72px]" />
          <col class="w-[60px]" />
          <col class="w-[100px]" />
          <col class="w-[102px]" />
          <col class="w-[102px]" />
          <col class="w-[136px]" />
          <col class="w-[148px]" />
        </colgroup>
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass" class="text-center">Foto</th>
            <th scope="col" :class="thClass">Nama Produk</th>
            <th scope="col" :class="thClass" class="max-2xl:hidden">No SKU</th>
            <th scope="col" :class="thClass" class="text-center">Stok</th>
            <th scope="col" :class="thClass" class="text-center">Slot</th>
            <th scope="col" :class="thClass" class="text-center">Kapasitas</th>
            <th scope="col" :class="thClass">Harga</th>
            <th scope="col" :class="thClass">Promo</th>
            <th scope="col" :class="thClass" title="Promo bila ada, selain itu harga produk">Harga di mesin</th>
            <th scope="col" :class="thClass" class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading">
          <TableSkeletonRows v-if="loading" :columns="11" />
          <tr v-else-if="error">
            <td colspan="11" class="py-16 text-center text-sm text-ink">
              {{ error }}
              <button
                type="button"
                class="ml-2 font-medium text-action-hover hover:underline"
                @click="$emit('retry')"
              >
                Coba lagi
              </button>
            </td>
          </tr>
          <tr v-else-if="!items.length">
            <td colspan="11" class="py-16 text-center text-sm text-ink">{{ emptyText }}</td>
          </tr>
          <PlanogramTableRow
            v-for="(item, i) in items"
            v-else
            :key="item.id"
            :index="firstIndex + i"
            :item="item"
            :editable="editable"
            @detail="$emit('detail', $event)"
            @edit="$emit('edit', $event)"
            @delete="$emit('delete', $event)"
          />
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="items.length"
      :total="total"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
