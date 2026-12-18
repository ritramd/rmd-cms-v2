<script setup lang="ts">
// Member-card sales of one machine (v1 pages/vending-sales-membership/[machine].vue), in the MachineSalesTable style.
// Below lg (phones, tablets) cards like the Vending Sales detail transactions (1097:61085).
import { computed } from 'vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { MemberSale } from '@/types/membership'
import { formatRupiah } from '@/utils/format'

defineProps<{
  sales: MemberSale[]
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

const money = (value: number | string | null) =>
  value === null || value === '' || Number.isNaN(Number(value)) ? '-' : formatRupiah(Number(value))

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 pt-4 pb-[17px] 2xl:px-6'
const columnCount = 9
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="sales"
    :item-key="(sale) => sale.id"
    label="Daftar transaksi"
    :total="total"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: sale }">
      <div class="flex items-start gap-3 p-4">
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold break-words text-ink-black">{{ sale.product || '-' }}</p>
          <p class="mt-1 text-xs break-all text-ink">ID: {{ sale.transaction_id || '-' }}</p>
          <p class="mt-1 text-xs break-all text-ink">Member: <span class="font-mono">{{ sale.nomor_nfc || '-' }}</span></p>
          <p class="mt-1 text-xs text-ink">
            Slot {{ sale.slot ?? '-' }} · {{ sale.actions?.quantity ?? 1 }}x · {{ sale.transaction_time || '-' }}
          </p>
        </div>
        <div class="flex max-w-[45%] shrink-0 flex-col items-end gap-1 text-right">
          <span class="text-sm font-bold text-ink-black">{{ money(sale.price) }}</span>
          <span class="rounded-full bg-selected-bg px-2.5 py-0.5 text-xs font-medium break-words text-selected-text">
            {{ sale.payment_type || '-' }}
          </span>
        </div>
      </div>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[960px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">ID Transaksi</th>
            <th scope="col" :class="thClass">Produk</th>
            <th scope="col" :class="thClass">Member ID</th>
            <th scope="col" :class="thClass" class="text-center">Slot</th>
            <th scope="col" :class="thClass" class="text-center">Jumlah</th>
            <th scope="col" :class="thClass">Harga SKU</th>
            <th scope="col" :class="thClass">Metode Bayar</th>
            <th scope="col" :class="thClass">Waktu Transaksi</th>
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
          <tr v-else-if="!sales.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr v-for="(sale, i) in sales" v-else :key="sale.id" class="text-ink transition-colors hover:bg-canvas">
            <td :class="tdClass" class="text-ink">{{ firstIndex + i }}</td>
            <td :class="tdClass" class="min-w-40 font-semibold break-all text-ink-black">{{ sale.transaction_id || '-' }}</td>
            <td :class="tdClass" class="min-w-40">{{ sale.product || '-' }}</td>
            <td :class="tdClass" class="font-mono whitespace-nowrap">{{ sale.nomor_nfc || '-' }}</td>
            <td :class="tdClass" class="text-center">{{ sale.slot ?? '-' }}</td>
            <td :class="tdClass" class="text-center">{{ sale.actions?.quantity ?? 1 }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ money(sale.price) }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ sale.payment_type || '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ sale.transaction_time || '-' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="sales.length"
      :total="total"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
