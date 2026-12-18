<script setup lang="ts">
// Slot stock synced from one machine (v1 pages/refill-history/[machine].vue), in the v2 table style.
// Below lg (phones, tablets) one card per slot.
import { computed } from 'vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { RefillRecord } from '@/types/refillHistory'

defineProps<{
  rows: RefillRecord[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{ retry: [] }>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const { isDesktop } = useBreakpoint()
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

/** Shown as stored (v1: no Date conversion, which would shift it by the browser's offset). */
function formatSyncTime(value: string | null): string {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})/)
  if (!match) return value ?? '-'
  const [, year, month, day, hours, minutes, seconds] = match
  return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`
}

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
const columnCount = 6
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="rows"
    :item-key="(row) => row.id"
    label="Riwayat stok"
    :total="total"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: row }">
      <div class="flex items-center gap-3 p-4">
        <span class="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-selected-bg text-selected-text">
          <span class="text-[10px] leading-none font-semibold uppercase">Slot</span>
          <span class="text-base leading-tight font-bold">{{ row.slot ?? '-' }}</span>
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold break-words text-ink-black">{{ row.product_name ?? '-' }}</p>
          <p class="mt-0.5 text-xs break-all text-ink">{{ row.product_sku ?? '-' }}</p>
          <p class="mt-0.5 text-xs text-ink">Sync {{ formatSyncTime(row.SyncTime) }}</p>
        </div>
        <span class="shrink-0 text-right">
          <span class="block text-base font-bold text-ink-black">{{ row.stock ?? '-' }}</span>
          <span class="block text-xs text-ink">stok</span>
        </span>
      </div>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[760px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Produk</th>
            <th scope="col" :class="thClass">SKU</th>
            <th scope="col" :class="thClass" class="text-center">Stok</th>
            <th scope="col" :class="thClass" class="text-center">Slot</th>
            <th scope="col" :class="thClass">Waktu Sync</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <TableSkeletonRows v-if="loading" :columns="columnCount" />
          <tr v-else-if="error">
            <td :colspan="columnCount" class="py-16 text-center text-ink">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="(row, i) in rows"
            v-else
            :key="row.id"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="text-ink">{{ firstIndex + i }}</td>
            <td :class="tdClass" class="min-w-48 font-semibold text-ink-black">{{ row.product_name ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ row.product_sku ?? '-' }}</td>
            <td :class="tdClass" class="text-center">{{ row.stock ?? '-' }}</td>
            <td :class="tdClass" class="text-center">{{ row.slot ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatSyncTime(row.SyncTime) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="rows.length"
      :total="total"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
