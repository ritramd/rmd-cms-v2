<script setup lang="ts">
// Voucher uses at the machines (v1 pages/sales-voucher-usages): code, transaction, machine, amounts and status.
// Below lg (phones, tablets) one card per use, with the amounts side by side.
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { VoucherUsage } from '@/types/salesVoucher'
import { formatRupiah, formatWibDateTime } from '@/utils/format'

defineProps<{
  rows: VoucherUsage[]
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
const money = (value: number | string | null) => formatRupiah(Number(value ?? 0))

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 align-top 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
/** "20 Nov 2026, 16.00 WIB" → ["20 Nov 2026,", "16.00 WIB"], so the column stays narrow. */
function timeLines(value: string | null): string[] {
  const text = formatWibDateTime(value)
  const cut = text.indexOf(', ')
  return cut < 0 ? [text] : [text.slice(0, cut + 1), text.slice(cut + 2)]
}

const columnCount = 8
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="rows"
    :item-key="(row) => row.id"
    label="Penggunaan voucher"
    :total="total"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: row }">
      <div class="flex flex-col gap-3 p-4 text-sm">
        <div class="flex items-center gap-2">
          <span class="min-w-0 truncate rounded-lg border border-selected-text/20 bg-selected-bg px-2.5 py-0.5 font-mono text-xs font-bold text-action-hover">
            {{ row.voucher_code }}
          </span>
          <span :class="[pillClass, row.status === 'applied' ? 'bg-online-bg text-online-text' : 'bg-offline-bg text-offline-text']">
            {{ row.status === 'applied' ? 'Terpakai' : 'Dibatalkan' }}
          </span>
        </div>
        <div class="min-w-0">
          <p class="font-bold break-words text-ink-black">
            {{ row.machine_code_snapshot ?? '-' }}<template v-if="row.machine_name_snapshot"> · {{ row.machine_name_snapshot }}</template>
          </p>
          <p v-if="row.machine_location_snapshot" class="mt-0.5 text-xs break-words text-ink">{{ row.machine_location_snapshot }}</p>
          <p class="mt-0.5 font-mono text-xs break-all text-ink">{{ row.transaction_id ?? '-' }}</p>
        </div>
        <dl class="grid grid-cols-3 gap-2 rounded-xl bg-surface-muted p-3">
          <div class="min-w-0">
            <dt class="text-xs text-ink">Harga</dt>
            <dd class="text-ink line-through">{{ money(row.original_amount) }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-ink">Diskon</dt>
            <dd class="font-semibold text-ink-black">-{{ money(row.discount_amount) }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-ink">Dibayar</dt>
            <dd class="font-bold text-ink-black">{{ money(row.final_amount) }}</dd>
          </div>
        </dl>
        <p class="text-xs text-ink">
          {{ formatWibDateTime(row.created_at) }}<template v-if="row.owner_name"> · {{ row.owner_name }}</template>
        </p>
      </div>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[960px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">Kode Voucher</th>
            <th scope="col" :class="thClass">Transaction ID</th>
            <th scope="col" :class="thClass">Mesin</th>
            <th scope="col" :class="thClass" class="text-right">Nominal Asli</th>
            <th scope="col" :class="thClass" class="text-right">Diskon</th>
            <th scope="col" :class="thClass" class="text-right">Dibayar</th>
            <th scope="col" :class="thClass">Status</th>
            <th scope="col" :class="thClass">Waktu</th>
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
            v-for="row in rows"
            v-else
            :key="row.id"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="whitespace-nowrap">
              <span class="font-mono font-bold text-action-hover">{{ row.voucher_code }}</span>
              <span v-if="row.owner_name" class="block text-xs text-ink">{{ row.owner_name }}</span>
            </td>
            <td :class="tdClass" class="font-mono text-xs break-all">{{ row.transaction_id ?? '-' }}</td>
            <td :class="tdClass" class="min-w-44">
              <span class="font-semibold text-ink-black">{{ row.machine_code_snapshot ?? '-' }}</span>
              <span v-if="row.machine_name_snapshot" class="block text-xs text-ink">{{ row.machine_name_snapshot }}</span>
              <span v-if="row.machine_location_snapshot" class="block text-xs text-ink">{{ row.machine_location_snapshot }}</span>
            </td>
            <td :class="tdClass" class="text-right whitespace-nowrap">{{ money(row.original_amount) }}</td>
            <td :class="tdClass" class="text-right font-semibold whitespace-nowrap text-ink-black">
              -{{ money(row.discount_amount) }}
            </td>
            <td :class="tdClass" class="text-right font-bold whitespace-nowrap">{{ money(row.final_amount) }}</td>
            <td :class="tdClass">
              <span
                :class="[pillClass, row.status === 'applied' ? 'bg-online-bg text-online-text' : 'bg-offline-bg text-offline-text']"
              >
                {{ row.status === 'applied' ? 'Terpakai' : 'Dibatalkan' }}
              </span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">
              <span v-for="line in timeLines(row.created_at)" :key="line" class="block">{{ line }}</span>
            </td>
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
