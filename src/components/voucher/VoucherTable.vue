<script setup lang="ts">
// Machine promo vouchers (v1 pages/sales-voucher list): code, owner, discount, uses, end date, status, and
// detail / activate-deactivate / delete.
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import type { SalesVoucher } from '@/types/salesVoucher'
import { isVoucherActive, voucherDiscountText, voucherUntilText } from '@/utils/salesVoucher'

defineProps<{
  rows: SalesVoucher[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{
  retry: []
  detail: [voucher: SalesVoucher]
  toggle: [voucher: SalesVoucher]
  remove: [voucher: SalesVoucher]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const usedUp = (v: SalesVoucher) => Number(v.used_count) >= Number(v.max_uses)

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink-placeholder uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const actionClass = 'text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-primary'
const columnCount = 7
</script>

<template>
  <section class="rounded-2xl border border-line-faint/50 bg-surface px-8 pt-[29px] pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[960px] text-left">
        <thead>
          <tr class="border-b border-line-faint">
            <th scope="col" :class="thClass">Kode Voucher</th>
            <th scope="col" :class="thClass">Owner</th>
            <th scope="col" :class="thClass">Diskon</th>
            <th scope="col" :class="thClass" class="text-center">Pemakaian</th>
            <th scope="col" :class="thClass">Berlaku Hingga</th>
            <th scope="col" :class="thClass">Status</th>
            <th scope="col" :class="thClass" class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <tr v-if="loading">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">Memuat voucher…</td>
          </tr>
          <tr v-else-if="error">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-link hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row.id"
            class="border-t border-row-line text-ink transition-colors first:border-t-0 hover:bg-row-line"
          >
            <td :class="tdClass" class="font-mono font-bold whitespace-nowrap text-primary">{{ row.code }}</td>
            <td :class="tdClass">{{ row.owner_name ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ voucherDiscountText(row) }}</td>
            <td :class="[tdClass, usedUp(row) && 'font-bold text-danger-strong']" class="text-center">
              {{ row.used_count }} / {{ row.max_uses }}
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ voucherUntilText(row.valid_until) }}</td>
            <td :class="tdClass">
              <span
                :class="[pillClass, isVoucherActive(row) ? 'bg-success-soft text-success-strong' : 'bg-danger-soft text-danger-strong']"
              >
                {{ isVoucherActive(row) ? 'Aktif' : 'Nonaktif' }}
              </span>
            </td>
            <td :class="tdClass">
              <span class="flex justify-end gap-4 whitespace-nowrap">
                <button type="button" :class="actionClass" class="text-link" @click="$emit('detail', row)">Detail</button>
                <button type="button" :class="actionClass" class="text-warning-strong" @click="$emit('toggle', row)">
                  {{ isVoucherActive(row) ? 'Nonaktifkan' : 'Aktifkan' }}
                </button>
                <button type="button" :class="actionClass" class="text-danger-strong" @click="$emit('remove', row)">Hapus</button>
              </span>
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
