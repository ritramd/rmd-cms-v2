<script setup lang="ts">
// Riwayat Perpanjangan list. No Figma frame; table style of the log pages (ErrorLogTable). Columns
// follow v1 dashboard/billing-history.vue, minus the internal ones (email, flow, PPh flag). Below lg (phones, tablets) one card per payment.
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { BillingHistoryRecord, BillingPaymentStatus } from '@/types/billing'
import type { Pagination } from '@/types/product'
import { formatRupiah, formatWibDateTime } from '@/utils/format'

const props = defineProps<{
  rows: BillingHistoryRecord[]
  pagination: Pagination | null
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{ retry: [] }>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const { isDesktop } = useBreakpoint()
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

const STATUS: Record<BillingPaymentStatus, { label: string; pill: string }> = {
  SUCCESS: { label: 'Berhasil', pill: 'bg-online-bg text-online-text' },
  'IN PROGRESS': { label: 'Diproses', pill: 'bg-info-bg text-info-text' },
  FAILED: { label: 'Gagal', pill: 'bg-offline-bg text-offline-text' },
}

/**
 * "starter" → "Starter"; v1 packages are starter / pro / priority. Legacy voucher rows keep the
 * month count in the same column ("3"); their period already shows it, so no package name there.
 */
const packageLabel = (value: string | null) =>
  value && !/^\d+$/.test(value) ? value.charAt(0).toUpperCase() + value.slice(1) : '-'

function periodLabel(row: BillingHistoryRecord): string {
  const months = row.billing_period_months ?? 0
  const outstanding = row.outstanding_months ?? 0
  const parts = [months ? `${months} bulan` : null, outstanding ? `+ ${outstanding} bln tertunggak` : null]
  return parts.filter(Boolean).join(' ') || '-'
}

function machineCount(row: BillingHistoryRecord): number {
  return row.machine_count ?? row.machine_list.length
}

/** Hover text listing the machines; long lists are cut so the tooltip stays readable. */
function machineTitle(row: BillingHistoryRecord): string {
  const names = row.machine_list.map((m) => `${m.code} · ${m.name}`)
  return names.length > 15 ? [...names.slice(0, 15), `… dan ${names.length - 15} mesin lainnya`].join('\n') : names.join('\n')
}

/** Only a settled payment actually extended the subscription. */
function activeUntil(row: BillingHistoryRecord): string {
  if (row.payment_status !== 'SUCCESS' || !row.subscription_end_date) return '-'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(`${row.subscription_end_date.slice(0, 10)}T00:00:00`),
  )
}

const thClass = 'px-5 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase'
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="rows"
    :item-key="(row) => row.id"
    label="Riwayat perpanjangan"
    :total="pagination?.totalItem"
    :total-pages="pagination?.totalPage"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: row }">
      <div class="flex flex-col gap-3 p-4 text-sm">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="font-bold text-ink-black">
              {{ [packageLabel(row.subscription_package), periodLabel(row)].filter((part) => part !== '-').join(' · ') || '-' }}
            </p>
            <p class="mt-0.5 font-mono text-xs break-all text-ink">{{ row.order_id }}</p>
            <p v-if="row.voucherCode" class="mt-0.5 text-xs text-ink">Voucher {{ row.voucherCode }}</p>
          </div>
          <span
            class="inline-flex shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold"
            :class="STATUS[row.payment_status]?.pill ?? 'bg-surface-muted text-ink'"
          >
            {{ STATUS[row.payment_status]?.label ?? row.payment_status }}
          </span>
        </div>
        <dl class="grid grid-cols-2 gap-3 rounded-xl bg-surface-muted p-3">
          <div class="min-w-0">
            <dt class="text-xs text-ink">Total</dt>
            <dd class="font-bold text-ink-black">{{ formatRupiah(row.gross_amount) }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-ink">Aktif s/d</dt>
            <dd class="font-semibold text-ink-black">{{ activeUntil(row) }}</dd>
          </div>
          <div class="col-span-2 min-w-0">
            <dt class="text-xs text-ink">Tanggal</dt>
            <dd class="font-semibold text-ink-black">{{ formatWibDateTime(row.payment_date ?? row.created_at) }}</dd>
          </div>
        </dl>
        <details v-if="machineCount(row)" class="group">
          <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-bold text-action-hover">
            {{ machineCount(row) }} mesin
            <AppIcon name="line-chevron-down" class="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <ul class="mt-1 flex flex-col gap-1 text-xs text-ink">
            <li v-for="machine in row.machine_list" :key="machine.code" class="break-words">
              <span class="font-semibold text-ink-black">{{ machine.code }}</span> · {{ machine.name }}
            </li>
          </ul>
        </details>
      </div>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[1040px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Tanggal</th>
            <th scope="col" :class="thClass">Order ID</th>
            <th scope="col" :class="thClass">Paket</th>
            <th scope="col" :class="thClass">Periode</th>
            <th scope="col" :class="thClass">Mesin</th>
            <th scope="col" :class="[thClass, 'text-right']">Total</th>
            <th scope="col" :class="thClass">Aktif s/d</th>
            <th scope="col" :class="thClass">Status</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <TableSkeletonRows v-if="loading" :columns="9" />
          <tr v-else-if="error">
            <td colspan="9" class="py-16 text-center text-ink">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td colspan="9" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="(row, i) in rows"
            v-else
            :key="row.id"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td class="px-5 py-4 text-ink">{{ firstIndex + i }}</td>
            <td class="px-5 py-4 whitespace-nowrap">{{ formatWibDateTime(row.payment_date ?? row.created_at) }}</td>
            <td class="px-5 py-4 font-mono text-xs whitespace-nowrap">
              {{ row.order_id }}
              <span v-if="row.voucherCode" class="mt-0.5 block font-inter text-ink">Voucher {{ row.voucherCode }}</span>
            </td>
            <td class="px-5 py-4 whitespace-nowrap">{{ packageLabel(row.subscription_package) }}</td>
            <td class="px-5 py-4 whitespace-nowrap">{{ periodLabel(row) }}</td>
            <td class="px-5 py-4 whitespace-nowrap">
              <span v-if="machineCount(row)" class="cursor-help underline decoration-dotted underline-offset-4" :title="machineTitle(row)">
                {{ machineCount(row) }} mesin
              </span>
              <span v-else>-</span>
            </td>
            <td class="px-5 py-4 text-right font-semibold whitespace-nowrap text-ink-black">{{ formatRupiah(row.gross_amount) }}</td>
            <td class="px-5 py-4 whitespace-nowrap">{{ activeUntil(row) }}</td>
            <td class="px-5 py-4">
              <span
                class="inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap"
                :class="STATUS[row.payment_status]?.pill ?? 'bg-surface-muted text-ink'"
              >
                {{ STATUS[row.payment_status]?.label ?? row.payment_status }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-if="pagination"
      v-model:page="page"
      :page-size="pageSize"
      :count="rows.length"
      :total="pagination.totalItem"
      :total-pages="pagination.totalPage"
      :hidden="loading || !!error"
    />
  </section>
</template>
