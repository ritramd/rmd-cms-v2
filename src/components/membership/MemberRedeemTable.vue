<script setup lang="ts">
// Purchases made with one member card (v1 pages/membership-redeem). The endpoint returns every purchase at
// once (often 1000+), so the table pages locally instead of rendering them all.
// Below lg (phones, tablets) one card per purchase.
import { computed, ref, watch } from 'vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { MemberRedeem } from '@/types/membership'
import { formatWibDateTime } from '@/utils/format'

const props = defineProps<{
  rows: MemberRedeem[]
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

const { isDesktop } = useBreakpoint()
const page = ref(1)
const pageSize = ref(10)
watch([() => props.rows, pageSize], () => (page.value = 1))

const totalPages = computed(() => Math.max(1, Math.ceil(props.rows.length / pageSize.value)))
const firstIndex = computed(() => (page.value - 1) * pageSize.value)
const visible = computed(() => props.rows.slice(firstIndex.value, firstIndex.value + pageSize.value))

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-4 2xl:px-6'
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="visible"
    :item-key="(_row, i) => firstIndex + i"
    label="Transaksi member"
    :total="rows.length"
    :total-pages="totalPages"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
  >
    <template #default="{ item: row }">
      <div class="p-4 text-sm">
        <p class="font-bold break-words text-ink-black">{{ row.product ?? '-' }}</p>
        <p class="mt-0.5 text-xs break-words text-ink">
          <span class="font-semibold text-ink-black">{{ row.vmcode ?? '-' }}</span><template v-if="row.vending"> · {{ row.vending }}</template>
        </p>
        <p class="mt-0.5 text-xs text-ink">{{ formatWibDateTime(row.transaction_time) }}</p>
      </div>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[640px] text-left">
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Produk</th>
            <th scope="col" :class="thClass">Mesin</th>
            <th scope="col" :class="thClass">Waktu Transaksi</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <tr v-if="loading">
            <td colspan="4" class="py-16 text-center text-ink">Mencari transaksi…</td>
          </tr>
          <tr v-else-if="error">
            <td colspan="4" class="py-16 text-center text-ink">{{ error }}</td>
          </tr>
          <tr v-else-if="!rows.length">
            <td colspan="4" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="(row, i) in visible"
            v-else
            :key="firstIndex + i"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="text-ink">{{ firstIndex + i + 1 }}</td>
            <td :class="tdClass" class="font-semibold text-ink-black">{{ row.product ?? '-' }}</td>
            <td :class="tdClass">
              {{ row.vending ?? '-' }}
              <span v-if="row.vmcode" class="block text-xs text-ink">{{ row.vmcode }}</span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatWibDateTime(row.transaction_time) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="visible.length"
      :total="rows.length"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
