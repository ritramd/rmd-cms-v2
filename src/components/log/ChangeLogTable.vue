<script setup lang="ts">
// Price, product and planogram changes with who made them (v1 pages/log-perubahan/index.vue), in the v2 table style.
// Below lg (phones, tablets) one card per change.
import { computed } from 'vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { ChangeAction, ChangeEntityType, ChangeLogRecord } from '@/types/logs'

defineProps<{
  rows: ChangeLogRecord[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{ retry: [] }>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const { isMobile } = useBreakpoint()
const firstIndex = computed(() => (page.value - 1) * pageSize.value + 1)

const ENTITY: Record<ChangeEntityType, { label: string; pill: string }> = {
  product: { label: 'Produk', pill: 'bg-selected-bg text-selected-text' },
  planogram: { label: 'Planogram', pill: 'bg-surface-muted text-ink' },
  planogram_template: { label: 'Draft Planogram', pill: 'bg-surface-muted text-ink' },
}
const ACTION: Record<ChangeAction, { label: string; pill: string }> = {
  create: { label: 'Tambah', pill: 'bg-online-bg text-online-text' },
  update: { label: 'Ubah', pill: 'bg-warning-bg text-warning-text' },
  delete: { label: 'Hapus', pill: 'bg-critical-bg text-critical-text' },
}
const PRICE_FIELDS = ['price', 'promo_price']

/** v1: "-" for empty, rupiah for prices. */
function formatValue(field: string, value: string | number | null): string {
  if (value === null || value === undefined || value === '') return '-'
  if (PRICE_FIELDS.includes(field) && !Number.isNaN(Number(value))) return `Rp ${Number(value).toLocaleString('id-ID')}`
  return String(value)
}

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 align-top 2xl:px-6'
const pillClass = 'inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap'
const columnCount = 7
</script>

<template>
  <CardList
    v-if="isMobile"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="rows"
    :item-key="(row) => row.id"
    label="Log perubahan"
    :total="total"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: row }">
      <div class="flex flex-col gap-2 p-4 text-sm">
        <div class="flex flex-wrap items-center gap-1.5">
          <span :class="[pillClass, ENTITY[row.entity_type]?.pill]">{{ ENTITY[row.entity_type]?.label ?? row.entity_type }}</span>
          <span :class="[pillClass, ACTION[row.action]?.pill]">{{ ACTION[row.action]?.label ?? row.action }}</span>
          <span class="ml-auto text-xs text-ink">{{ row.created_at }}</span>
        </div>
        <p class="font-bold break-words text-ink-black">
          {{ row.product_name ?? '-' }}
          <span v-if="row.sku" class="block text-xs font-normal break-all text-ink">{{ row.sku }}</span>
        </p>
        <p class="text-xs text-ink">
          <span class="font-semibold text-ink-black">{{ row.vending_machine_code ?? row.template_name ?? '-' }}</span>
          <template v-if="row.slot"> · Slot {{ row.slot }}</template>
        </p>
        <div v-if="row.changed_fields.length" class="rounded-xl bg-surface-muted p-3 text-xs">
          <p v-for="change in row.changed_fields" :key="change.field" class="leading-5 break-words">
            <span class="font-semibold text-ink-black">{{ change.label }}:&nbsp;</span>
            <span class="text-ink line-through">{{ formatValue(change.field, change.before) }}</span>
            <span class="text-ink" aria-label="menjadi">&nbsp;→&nbsp;</span>
            <span class="text-ink-black">{{ formatValue(change.field, change.after) }}</span>
          </p>
        </div>
        <p v-if="row.user_name || row.user_email" class="text-xs break-all text-ink">
          Oleh {{ [row.user_name, row.user_email].filter(Boolean).join(' · ') }}
        </p>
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
            <th scope="col" :class="thClass">Waktu</th>
            <th scope="col" :class="thClass">Tipe / Aksi</th>
            <th scope="col" :class="thClass">Mesin / Draft</th>
            <th scope="col" :class="thClass">Produk</th>
            <th scope="col" :class="thClass">Perubahan</th>
            <th scope="col" :class="thClass">Diubah Oleh</th>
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
            <td :class="tdClass" class="whitespace-nowrap">{{ row.created_at }}</td>
            <td :class="tdClass">
              <span class="flex flex-col items-start gap-1">
                <span :class="[pillClass, ENTITY[row.entity_type]?.pill]">{{ ENTITY[row.entity_type]?.label ?? row.entity_type }}</span>
                <span :class="[pillClass, ACTION[row.action]?.pill]">{{ ACTION[row.action]?.label ?? row.action }}</span>
              </span>
            </td>
            <td :class="tdClass" class="min-w-32">
              <span class="font-semibold break-words text-ink-black">{{ row.vending_machine_code ?? row.template_name ?? '-' }}</span>
              <span v-if="row.slot" class="block text-xs text-ink">Slot {{ row.slot }}</span>
            </td>
            <td :class="tdClass" class="min-w-40">
              {{ row.product_name ?? '-' }}
              <span v-if="row.sku" class="block text-xs text-ink">{{ row.sku }}</span>
            </td>
            <td :class="tdClass" class="min-w-64">
              <span v-for="change in row.changed_fields" :key="change.field" class="block leading-5">
                <!-- &nbsp;: the template compiler drops the whitespace between these spans. -->
                <span class="font-semibold text-ink-black">{{ change.label }}:&nbsp;</span>
                <span class="text-ink line-through">{{ formatValue(change.field, change.before) }}</span>
                <span class="text-ink" aria-label="menjadi">&nbsp;→&nbsp;</span>
                <span class="text-ink-black">{{ formatValue(change.field, change.after) }}</span>
              </span>
            </td>
            <td :class="tdClass" class="min-w-44">
              {{ row.user_name ?? '-' }}
              <span class="block text-xs text-ink">{{ row.user_email ?? '-' }}</span>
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
