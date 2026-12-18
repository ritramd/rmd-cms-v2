<script setup lang="ts">
// Error log of one machine (v1 pages/log-error/[machine].vue), in the v2 table style. With the
// backend's pagination it shows the usual entries footer; backends from before that return no
// totals, so it falls back to previous / next (a full page means there may be another one).
// Below lg (phones, tablets) each error is a card with its full message.
import { computed } from 'vue'
import CardList from '@/components/ui/CardList.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { ErrorLogRecord } from '@/types/logs'
import type { Pagination } from '@/types/product'

const props = defineProps<{
  rows: ErrorLogRecord[]
  /** Null when the backend sent no totals. */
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
const hasNext = computed(() => props.rows.length === pageSize.value)
const showPager = computed(
  () => !props.pagination && !props.loading && !props.error && (page.value > 1 || hasNext.value),
)

const thClass = 'px-6 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase'
const pagerClass =
  'rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink shadow-hairline transition-colors enabled:hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50'
</script>

<template>
  <CardList
    v-if="!isDesktop"
    v-model:page="page"
    v-model:page-size="pageSize"
    :items="rows"
    :item-key="(row, i) => row.error_id ?? `${row.error_time}-${i}`"
    label="Log error"
    :total="pagination?.totalItem"
    :total-pages="pagination?.totalPage"
    :loading="loading"
    :error="error"
    :empty-text="emptyText"
    @retry="$emit('retry')"
  >
    <template #default="{ item: row }">
      <div class="flex flex-col gap-2 p-4">
        <div class="flex items-center justify-between gap-3">
          <span class="text-xs font-semibold text-ink">{{ row.error_time ? `${row.error_time} WIB` : '-' }}</span>
          <span
            v-if="row.solved !== undefined"
            class="inline-flex shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold"
            :class="row.solved ? 'bg-online-bg text-online-text' : 'bg-offline-bg text-offline-text'"
          >
            {{ row.solved ? 'Teratasi' : 'Error' }}
          </span>
        </div>
        <p class="rounded-xl bg-surface-muted p-3 font-mono text-xs leading-5 break-words whitespace-pre-wrap text-ink-black">
          {{ row.error_message || '-' }}
        </p>
      </div>
    </template>
    <template v-if="showPager" #footer>
      <div class="flex items-center justify-between gap-3">
        <button type="button" :class="pagerClass" class="min-h-11" :disabled="page <= 1" @click="page = page - 1">Sebelumnya</button>
        <span class="text-sm text-ink">Halaman {{ page }}</span>
        <button type="button" :class="pagerClass" class="min-h-11" :disabled="!hasNext" @click="page = page + 1">Berikutnya</button>
      </div>
    </template>
  </CardList>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[720px] table-fixed text-left">
        <colgroup>
          <col class="w-20" />
          <col />
          <col class="w-36" />
          <col class="w-56" />
        </colgroup>
        <thead>
          <tr class="border-b border-line">
            <th scope="col" :class="thClass">No</th>
            <th scope="col" :class="thClass">Pesan Error</th>
            <th scope="col" :class="thClass">Status</th>
            <th scope="col" :class="thClass">Waktu Kejadian</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <TableSkeletonRows v-if="loading" :columns="4" />
          <tr v-else-if="error">
            <td colspan="4" class="py-16 text-center text-ink">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td colspan="4" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="(row, i) in rows"
            v-else
            :key="row.error_id ?? `${row.error_time}-${i}`"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td class="px-6 py-4 text-ink">{{ firstIndex + i }}</td>
            <td class="px-6 py-4 break-words">{{ row.error_message || '-' }}</td>
            <td class="px-6 py-4">
              <!-- Pill style of TransactionStatusBadge; older backends send no flag. -->
              <span
                v-if="row.solved !== undefined"
                class="inline-flex rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap"
                :class="row.solved ? 'bg-online-bg text-online-text' : 'bg-offline-bg text-offline-text'"
              >
                {{ row.solved ? 'Teratasi' : 'Error' }}
              </span>
              <span v-else class="text-ink">-</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">{{ row.error_time ? `${row.error_time} WIB` : '-' }}</td>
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
    <div v-else-if="showPager" class="mt-6 flex items-center justify-end gap-3 border-t border-line pt-[25px]">
      <span class="mr-auto text-sm text-ink">Halaman {{ page }}</span>
      <button type="button" :class="pagerClass" :disabled="page <= 1" @click="page = page - 1">Sebelumnya</button>
      <button type="button" :class="pagerClass" :disabled="!hasNext" @click="page = page + 1">Berikutnya</button>
    </div>
  </section>
</template>
