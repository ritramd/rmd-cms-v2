<script setup lang="ts">
// Best sellers first, with each row's part of the total: products (v1 product-tab) and machines (machine-tab).
// A table with sortable columns, or cards with an "Urutkan" field on phones.
import { computed, ref, watch } from 'vue'
import RecapShareBar from '@/components/sales-recap/RecapShareBar.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import SortHeader from '@/components/ui/SortHeader.vue'
import StatePanel from '@/components/ui/StatePanel.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { RecapRankRow, RecapRankSort, RecapRankSortKey } from '@/types/salesRecap'
import { formatRupiah } from '@/utils/format'
import { formatCount, recapPercent } from '@/utils/salesRecap'

const props = defineProps<{
  /** Rows to show, already searched, filtered and sorted by `sort`; `rank` is the place among all rows. */
  rows: RecapRankRow[]
  /** Rows before searching and filtering. */
  totalRows: number
  /** What a row is, lower case: "produk" or "mesin". */
  noun: string
  nameLabel: string
  totalLabel: string
  /**
   * Totals of the rows shown; null where adding rows up would count things twice. With `products`, the table gets
   * a "Jenis Produk" column.
   */
  totals: { transactions: number | null; qty: number; gross: number; products?: number | null }
  /** Sales of the whole report, which each row's part is of. */
  reportGross: number
  /** Label of the row action, e.g. "Lihat produk"; rows with `canOpen` get it. */
  openLabel?: string
}>()

defineEmits<{ open: [row: RecapRankRow] }>()

type SortDirection = 'asc' | 'desc'

const CARDS_STEP = 30

const { isMobile } = useBreakpoint()

const sort = defineModel<RecapRankSort>('sort', { required: true })
const sortKey = computed(() => sort.value.split('-')[0] as RecapRankSortKey)
const sortDir = computed(() => sort.value.split('-')[1] as SortDirection)

const showsProducts = computed(() => props.totals.products !== undefined)
const columns = computed(() => {
  const list: { key: RecapRankSortKey; label: string }[] = [
    { key: 'name', label: props.nameLabel },
    { key: 'transactions', label: 'Transaksi' },
    { key: 'qty', label: 'Qty' },
  ]
  if (showsProducts.value) list.push({ key: 'products', label: 'Jenis Produk' })
  list.push({ key: 'gross', label: 'Total (Gross)' })
  return list
})
const cardSorts = computed<{ value: RecapRankSort; label: string }[]>(() => [
  { value: 'gross-desc', label: 'Penjualan tertinggi' },
  { value: 'gross-asc', label: 'Penjualan terendah' },
  { value: 'qty-desc', label: 'Qty terbanyak' },
  { value: 'transactions-desc', label: 'Transaksi terbanyak' },
  { value: 'name-asc', label: `${props.nameLabel} (A–Z)` },
])

/** Same column flips direction; a new one starts high to low (A–Z for the name). */
function toggleSort(key: RecapRankSortKey) {
  if (sortKey.value === key) sort.value = `${key}-${sortDir.value === 'asc' ? 'desc' : 'asc'}`
  else sort.value = `${key}-${key === 'name' ? 'asc' : 'desc'}`
}
const ariaSort = (key: RecapRankSortKey) =>
  sortKey.value === key ? (sortDir.value === 'asc' ? 'ascending' : 'descending') : 'none'

const cardCount = ref(CARDS_STEP)
watch([() => props.rows, sort], () => (cardCount.value = CARDS_STEP))

const share = (row: RecapRankRow) => recapPercent(row.gross, props.reportGross)
const formatTotal = (total?: number | null) => (total == null ? '-' : formatCount(total))
const isTop = (row: RecapRankRow) => row.rank <= 3 && row.gross > 0

const thClass = 'px-3 py-3 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase'
const tdClass = 'px-3 py-4 whitespace-nowrap'
const openClass =
  'rounded-lg px-2 text-sm font-semibold whitespace-nowrap text-action-hover hover:underline focus-visible:outline-2 focus-visible:outline-action-hover'
</script>

<template>
  <div class="flex flex-col gap-3 font-inter">
    <label v-if="isMobile" class="flex flex-col gap-1.5">
      <span class="text-xs font-medium text-ink">Urutkan</span>
      <AppSelect
        v-model="sort"
        class="h-[45px] w-full rounded-lg border border-control-border bg-surface px-3 text-sm text-ink outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
      >
        <option v-for="option in cardSorts" :key="option.value" :value="option.value">{{ option.label }}</option>
      </AppSelect>
    </label>

    <p class="text-sm text-ink">
      Menampilkan {{ formatCount(rows.length) }} dari {{ formatCount(totalRows) }} {{ noun }}
    </p>

    <StatePanel
      v-if="!rows.length"
      :title="`Tidak ada ${noun} yang cocok`"
      description="Coba kata kunci lain atau matikan filter."
    />

    <template v-else-if="isMobile">
      <ul :aria-label="`Rekap per ${noun}`" class="divide-y divide-line overflow-clip rounded-2xl bg-surface shadow-card">
        <li v-for="row in rows.slice(0, cardCount)" :key="row.id" class="flex flex-col gap-2 px-4 py-3">
          <div class="flex items-start gap-3">
            <span
              class="w-7 shrink-0 text-sm tabular-nums"
              :class="isTop(row) ? 'font-bold text-ink-black' : 'text-ink'"
            >
              {{ row.rank }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-semibold break-words text-ink-black">{{ row.name }}</span>
              <span v-if="row.detail" class="block text-xs text-ink">{{ row.detail }}</span>
            </span>
            <span class="shrink-0 text-right">
              <span class="block text-sm font-bold" :class="row.gross ? 'text-ink-black' : 'text-ink'">
                {{ formatRupiah(row.gross) }}
              </span>
              <span class="block text-xs text-ink">
                {{ formatCount(row.transactions) }} trx · {{ formatCount(row.qty) }} qty
              </span>
            </span>
          </div>
          <div class="flex items-center gap-3 pl-10">
            <RecapShareBar v-if="row.gross" class="flex-1" :percent="share(row)" />
            <span v-else class="flex-1 text-xs text-warning-text">Tidak ada penjualan</span>
            <button
              v-if="openLabel && row.canOpen"
              type="button"
              :aria-label="`${openLabel} ${row.name}`"
              :class="openClass"
              class="-mr-2 min-h-11"
              @click="$emit('open', row)"
            >
              {{ openLabel }}
            </button>
          </div>
        </li>
      </ul>
      <button
        v-if="rows.length > cardCount"
        type="button"
        class="min-h-11 w-full rounded-xl border border-line bg-surface text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover"
        @click="cardCount += CARDS_STEP"
      >
        Tampilkan lebih banyak ({{ formatCount(rows.length - cardCount) }} lagi)
      </button>
    </template>

    <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-6 shadow-card">
      <div class="max-h-[600px] overflow-auto">
        <table class="w-full min-w-[860px] text-left">
          <thead class="sticky top-0 z-10 bg-surface">
            <tr class="border-b border-line">
              <th scope="col" :class="thClass">#</th>
              <th
                v-for="column in columns"
                :key="column.key"
                scope="col"
                :class="[thClass, column.key !== 'name' && 'text-right']"
                :aria-sort="ariaSort(column.key)"
              >
                <SortHeader
                  :label="column.label"
                  :direction="sortKey === column.key ? sortDir : null"
                  @toggle="toggleSort(column.key)"
                />
              </th>
              <th scope="col" :class="thClass">Kontribusi</th>
              <th v-if="openLabel" scope="col"><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody class="text-sm">
            <tr
              v-for="row in rows"
              :key="row.id"
              class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
            >
              <td :class="[tdClass, isTop(row) ? 'font-bold text-ink-black' : 'text-ink']">{{ row.rank }}</td>
              <td class="min-w-44 px-3 py-3">
                <span class="block font-medium text-ink-black">{{ row.name }}</span>
                <span v-if="row.detail" class="block text-xs text-ink">{{ row.detail }}</span>
              </td>
              <td :class="tdClass" class="text-right">{{ formatCount(row.transactions) }}</td>
              <td :class="tdClass" class="text-right">{{ formatCount(row.qty) }}</td>
              <td v-if="showsProducts" :class="tdClass" class="text-right">{{ formatCount(row.products ?? 0) }}</td>
              <td :class="[tdClass, row.gross ? 'font-semibold' : 'text-ink']" class="text-right">
                {{ formatRupiah(row.gross) }}
              </td>
              <td :class="tdClass" class="min-w-40">
                <RecapShareBar v-if="row.gross" :percent="share(row)" />
                <span v-else class="text-xs text-warning-text">Tidak ada penjualan</span>
              </td>
              <td v-if="openLabel" class="px-2 text-right">
                <button
                  v-if="row.canOpen"
                  type="button"
                  :aria-label="`${openLabel} ${row.name}`"
                  :class="openClass"
                  class="min-h-9"
                  @click="$emit('open', row)"
                >
                  {{ openLabel }}
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot class="sticky bottom-0 bg-surface text-sm font-bold text-ink-black">
            <tr class="border-t-2 border-line">
              <td />
              <th scope="row" :class="tdClass" class="text-left">{{ totalLabel }}</th>
              <td :class="tdClass" class="text-right">{{ formatTotal(totals.transactions) }}</td>
              <td :class="tdClass" class="text-right">{{ formatCount(totals.qty) }}</td>
              <td v-if="showsProducts" :class="tdClass" class="text-right">{{ formatTotal(totals.products) }}</td>
              <td :class="tdClass" class="text-right">{{ formatRupiah(totals.gross) }}</td>
              <td :colspan="openLabel ? 2 : 1" />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  </div>
</template>
