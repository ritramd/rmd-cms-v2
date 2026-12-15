<script setup lang="ts">
// Machine promo vouchers (v1 pages/sales-voucher list): code, owner, discount, uses, end date, status, and
// icon actions: detail (eye), activate/deactivate (iOS-style switch), delete (trash).
import DeleteButton from '@/components/products/DeleteButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useReadOnly } from '@/composables/useReadOnly'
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

const readOnly = useReadOnly()
const usedUp = (v: SalesVoucher) => Number(v.used_count) >= Number(v.max_uses)

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink-placeholder uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const columnCount = 7
</script>

<template>
  <section class="rounded-2xl border border-line-faint/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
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
          <TableSkeletonRows v-if="loading" :columns="columnCount" />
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
              <span class="flex items-center justify-end gap-2 whitespace-nowrap">
                <button
                  type="button"
                  :aria-label="`Detail voucher ${row.code}`"
                  :title="`Detail voucher ${row.code}`"
                  class="flex size-9 items-center justify-center rounded-xl bg-surface-muted text-ink-soft shadow-hairline transition-colors hover:bg-primary/15 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  @click="$emit('detail', row)"
                >
                  <AppIcon name="eye" class="size-4" />
                </button>
                <span v-if="!readOnly" :title="isVoucherActive(row) ? 'Nonaktifkan voucher' : 'Aktifkan voucher'">
                  <AppSwitch
                    :model-value="isVoucherActive(row)"
                    :label="`${isVoucherActive(row) ? 'Nonaktifkan' : 'Aktifkan'} voucher ${row.code}`"
                    @update:model-value="$emit('toggle', row)"
                  />
                </span>
                <DeleteButton v-if="!readOnly" :label="`Hapus voucher ${row.code}`" @click="$emit('remove', row)" />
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
