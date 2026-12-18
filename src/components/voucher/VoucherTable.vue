<script setup lang="ts">
// Machine promo vouchers (v1 pages/sales-voucher list): code, owner, discount, uses, end date, status, and
// icon actions: detail (eye), activate/deactivate (iOS-style switch), delete (trash).
// Below lg (phones, tablets) one card per voucher: the switch stays on the card, detail and delete are behind ⋮.
import { ref } from 'vue'
import DeleteButton from '@/components/products/DeleteButton.vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import IconButton from '@/components/ui/IconButton.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useReadOnly } from '@/composables/useReadOnly'
import type { SalesVoucher } from '@/types/salesVoucher'
import type { SheetAction } from '@/types/ui'
import { isVoucherActive, voucherDiscountText, voucherUntilText } from '@/utils/salesVoucher'

defineProps<{
  rows: SalesVoucher[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

const emit = defineEmits<{
  retry: []
  detail: [voucher: SalesVoucher]
  toggle: [voucher: SalesVoucher]
  remove: [voucher: SalesVoucher]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const readOnly = useReadOnly()
const { isDesktop } = useBreakpoint()
const actionVoucher = ref<SalesVoucher | null>(null)
const sheetActions = (): SheetAction[] => [
  { key: 'detail', label: 'Lihat Detail', icon: 'eye' },
  ...(readOnly.value ? [] : [{ key: 'remove', label: 'Hapus Voucher', icon: 'line-trash', danger: true } satisfies SheetAction]),
]
function runAction(key: string) {
  if (!actionVoucher.value) return
  if (key === 'detail') emit('detail', actionVoucher.value)
  else emit('remove', actionVoucher.value)
}
const usedUp = (v: SalesVoucher) => Number(v.used_count) >= Number(v.max_uses)

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const columnCount = 7
</script>

<template>
  <template v-if="!isDesktop">
    <CardList
      v-model:page="page"
      v-model:page-size="pageSize"
      :items="rows"
      :item-key="(row) => row.id"
      label="Voucher"
      :total="total"
      :total-pages="totalPages"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="$emit('retry')"
    >
      <template #default="{ item: row }">
        <div class="flex flex-col gap-3 p-4 pr-1 text-sm">
          <div class="flex items-center gap-2">
            <span class="min-w-0 truncate rounded-lg border border-selected-text/20 bg-selected-bg px-2.5 py-0.5 font-mono text-xs font-bold text-action-hover">
              {{ row.code }}
            </span>
            <span :class="[pillClass, isVoucherActive(row) ? 'bg-online-bg text-online-text' : 'bg-neutral-bg text-neutral-text']">
              {{ isVoucherActive(row) ? 'Aktif' : 'Nonaktif' }}
            </span>
            <span class="ml-auto flex shrink-0 items-center">
              <AppSwitch
                v-if="!readOnly"
                :model-value="isVoucherActive(row)"
                :label="`${isVoucherActive(row) ? 'Nonaktifkan' : 'Aktifkan'} voucher ${row.code}`"
                @update:model-value="$emit('toggle', row)"
              />
              <IconButton
                :label="`Aksi untuk voucher ${row.code}`"
                aria-haspopup="dialog"
                class="size-11"
                @click="actionVoucher = row"
              />
            </span>
          </div>
          <div class="pr-3">
            <p class="text-base font-bold text-ink-black">{{ voucherDiscountText(row) }}</p>
            <p v-if="row.owner_name" class="mt-0.5 text-xs break-words text-ink">{{ row.owner_name }}</p>
          </div>
          <dl class="mr-3 grid grid-cols-2 gap-3 rounded-xl bg-surface-muted p-3">
            <div>
              <dt class="text-xs text-ink">Pemakaian</dt>
              <dd class="font-semibold" :class="usedUp(row) ? 'text-warning-text' : 'text-ink-black'">
                {{ row.used_count }} / {{ row.max_uses }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-ink">Berlaku Hingga</dt>
              <dd class="font-semibold text-ink-black">{{ voucherUntilText(row.valid_until) }}</dd>
            </div>
          </dl>
        </div>
      </template>
    </CardList>
    <ActionSheet
      :open="actionVoucher !== null"
      :title="actionVoucher?.code ?? ''"
      :subtitle="actionVoucher?.owner_name ?? undefined"
      :actions="sheetActions()"
      @close="actionVoucher = null"
      @select="runAction"
    />
  </template>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[960px] text-left">
        <thead>
          <tr class="border-b border-line">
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
            <td :class="tdClass" class="font-mono font-bold whitespace-nowrap text-action-hover">{{ row.code }}</td>
            <td :class="tdClass">{{ row.owner_name ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ voucherDiscountText(row) }}</td>
            <td :class="[tdClass, usedUp(row) && 'font-bold text-warning-text']" class="text-center">
              {{ row.used_count }} / {{ row.max_uses }}
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ voucherUntilText(row.valid_until) }}</td>
            <td :class="tdClass">
              <span
                :class="[pillClass, isVoucherActive(row) ? 'bg-online-bg text-online-text' : 'bg-neutral-bg text-neutral-text']"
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
                  class="flex size-9 items-center justify-center rounded-xl bg-surface-muted text-ink shadow-hairline transition-colors hover:bg-action-hover/15 hover:text-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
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
