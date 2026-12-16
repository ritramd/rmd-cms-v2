<script setup lang="ts">
// Figma: machine table on Penjualan (1097:20291) — "Show N entries", selectable rows, entries summary and pagination.
// The log pages reuse it without the selection and download columns. On phones it's a list of cards.
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import SalesMachineCards from '@/components/sales/SalesMachineCards.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { MachineSalesSummary, SalesMachine } from '@/types/sales'
import { formatRupiah } from '@/utils/format'
import { formatCount } from '@/utils/salesRecap'

const props = withDefaults(
  defineProps<{
    machines: SalesMachine[]
    total: number
    totalPages: number
    /** Where "Lihat Detail" goes for a machine code. */
    detailPath: (code: string) => string
    /** Adds the period's transactions and sales to each machine. */
    salesSummary?: MachineSalesSummary
    /** Machine id whose single download is running. */
    downloadingId?: number | null
    loading?: boolean
    error?: string | null
    /** Checkbox column for picking machines to download together. */
    selectable?: boolean
    /** Phones: rows show checkboxes; there the page turns picking on and off. */
    selecting?: boolean
    /** Per-machine "Download" column. */
    downloadable?: boolean
    /** Shown when there are no rows. */
    emptyText?: string
  }>(),
  { selectable: true, downloadable: true },
)

defineEmits<{
  retry: []
  download: [machine: SalesMachine]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })
/** Selected machines; kept across pages so a download can span several. */
const selected = defineModel<SalesMachine[]>('selected', { default: () => [] })

const { isMobile } = useBreakpoint()
const columnCount = computed(() => 4 + Number(props.selectable) + Number(props.downloadable) + (props.salesSummary ? 2 : 0))

const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

const selectedIds = computed(() => new Set(selected.value.map((m) => m.id)))
const selectedOnPage = computed(() => props.machines.filter((m) => selectedIds.value.has(m.id)).length)
const allOnPage = computed(() => props.machines.length > 0 && selectedOnPage.value === props.machines.length)

function toggle(machine: SalesMachine, on: boolean) {
  selected.value = on ? [...selected.value, machine] : selected.value.filter((m) => m.id !== machine.id)
}
function toggleAll(on: boolean) {
  const pageIds = new Set(props.machines.map((m) => m.id))
  const others = selected.value.filter((m) => !pageIds.has(m.id))
  selected.value = on ? [...others, ...props.machines] : others
}

function soldIn(summary: MachineSalesSummary, id: number) {
  return summary.byMachine ? (summary.byMachine.get(id) ?? { transactions: 0, gross: 0 }) : null
}

const thClass = 'px-(--cell-x) py-4 text-xs font-semibold tracking-[0.6px] text-ink uppercase'
const linkClass =
  'text-sm font-medium text-action-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-60'
</script>

<template>
  <SalesMachineCards
    v-if="isMobile"
    v-model:page="page"
    v-model:page-size="pageSize"
    :machines="machines"
    :total="total"
    :total-pages="totalPages"
    :detail-path="detailPath"
    :sales-summary="salesSummary"
    :downloading-id="downloadingId"
    :loading="loading"
    :error="error"
    :downloadable="downloadable"
    :selecting="selecting"
    :selected-ids="selectedIds"
    :empty-text="emptyText"
    @retry="$emit('retry')"
    @download="$emit('download', $event)"
    @toggle="toggle"
  />
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full table-fixed text-left" :class="salesSummary ? 'min-w-[900px] [--cell-x:--spacing(4)]' : 'min-w-[878px] [--cell-x:--spacing(6)]'">
        <!-- With the period's sales there are two more columns: tighter cells, so "Lihat Detail" stays in view. -->
        <colgroup v-if="salesSummary">
          <col v-if="selectable" class="w-12" />
          <col class="w-14" />
          <col class="w-[18%]" />
          <col />
          <col class="w-[116px]" />
          <col class="w-[15%]" />
          <col v-if="downloadable" class="w-[116px]" />
          <col class="w-[116px]" />
        </colgroup>
        <colgroup v-else>
          <col v-if="selectable" class="w-16" />
          <col class="w-[8.5%]" />
          <col class="w-[18.5%]" />
          <col />
          <col v-if="downloadable" class="w-[14.5%]" />
          <col class="w-[14.5%]" />
        </colgroup>
        <thead>
          <tr class="border-b border-line">
            <th v-if="selectable" scope="col" :class="thClass">
              <AppCheckbox
                :model-value="allOnPage"
                :indeterminate="selectedOnPage > 0 && !allOnPage"
                label="Pilih semua mesin di halaman ini"
                class="align-middle"
                @update:model-value="toggleAll"
              />
            </th>
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Vending Code</th>
            <th scope="col" :class="thClass">Location</th>
            <template v-if="salesSummary">
              <th scope="col" :class="thClass" class="text-right">Transaksi</th>
              <th scope="col" :class="thClass" class="text-right">Penjualan</th>
            </template>
            <th v-if="downloadable" scope="col" :class="thClass" class="text-right">Download</th>
            <th scope="col" :class="thClass" class="text-right">Action</th>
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
          <tr v-else-if="!machines.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText ?? 'Tidak ada mesin yang cocok.' }}</td>
          </tr>
          <tr
            v-for="(machine, i) in machines"
            v-else
            :key="machine.id"
            class="border-t border-line transition-colors first:border-t-0 hover:bg-canvas"
            :class="selectedIds.has(machine.id) && 'row-selected'"
          >
            <td v-if="selectable" class="px-(--cell-x) py-4 align-top">
              <AppCheckbox
                :model-value="selectedIds.has(machine.id)"
                :label="`Pilih ${machine.code}`"
                class="align-middle"
                @update:model-value="toggle(machine, $event)"
              />
            </td>
            <td class="px-(--cell-x) py-4 text-ink">{{ firstIndex + i }}</td>
            <td class="truncate px-(--cell-x) py-4 font-semibold text-ink-black">{{ machine.code }}</td>
            <td class="truncate px-(--cell-x) py-4 text-ink" :title="machine.name ?? undefined">{{ machine.name || '-' }}</td>
            <template v-if="salesSummary">
              <template v-if="salesSummary.loading">
                <td v-for="n in 2" :key="n" class="px-(--cell-x) py-4"><div class="ml-auto h-4 w-2/3 animate-pulse rounded bg-surface-muted" /></td>
              </template>
              <template v-else>
                <td class="px-(--cell-x) py-4 text-right text-ink tabular-nums">
                  {{ soldIn(salesSummary, machine.id) ? formatCount(soldIn(salesSummary, machine.id)!.transactions) : '-' }}
                </td>
                <td class="px-(--cell-x) py-4 text-right font-semibold text-ink-black tabular-nums">
                  {{ soldIn(salesSummary, machine.id) ? formatRupiah(soldIn(salesSummary, machine.id)!.gross) : '-' }}
                </td>
              </template>
            </template>
            <td v-if="downloadable" class="px-(--cell-x) py-4 text-right">
              <button
                type="button"
                :class="linkClass"
                :disabled="downloadingId === machine.id"
                @click="$emit('download', machine)"
              >
                {{ downloadingId === machine.id ? 'Mengunduh…' : 'Download' }}
              </button>
            </td>
            <td class="px-(--cell-x) py-4 text-right">
              <RouterLink :to="detailPath(machine.code)" :class="linkClass">Lihat Detail</RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="machines.length"
      :total="total"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
