<script setup lang="ts" generic="T">
// Phones: a list of cards in place of a table, with the same loading, error and empty states as the card lists
// of Manage User and Vending Sales detail. With page and page size it ends in "Muat lebih banyak" (EntriesMore).
import EntriesMore from './EntriesMore.vue'

defineProps<{
  items: T[]
  itemKey: (item: T, index: number) => string | number
  /** Name of the list for screen readers. */
  label: string
  loading?: boolean
  error?: string | null
  emptyText: string
  total?: number
  totalPages?: number
  /** `@retry`; without it a failed load offers no "Coba lagi". */
  onRetry?: () => void
}>()

defineSlots<{
  default: (props: { item: T; index: number }) => unknown
  /** Under the list, e.g. a "show more" button for lists loaded in one go. */
  footer?: () => unknown
}>()

const page = defineModel<number>('page')
const pageSize = defineModel<number>('pageSize')
</script>

<template>
  <div class="flex flex-col gap-4 font-inter">
    <div v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ error }}
      <button v-if="onRetry" type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="onRetry">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !items.length" class="divide-y divide-line rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 5" :key="i" class="p-4"><div class="h-12 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <p v-else-if="!items.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ emptyText }}
    </p>
    <template v-else>
      <ul
        :aria-label="label"
        class="divide-y divide-line overflow-clip rounded-2xl bg-surface shadow-card transition-opacity"
        :class="loading && 'opacity-60'"
        :aria-busy="loading"
      >
        <li v-for="(item, index) in items" :key="itemKey(item, index)">
          <slot :item="item" :index="index" />
        </li>
      </ul>
      <EntriesMore
        v-if="page !== undefined && pageSize !== undefined && total !== undefined && totalPages !== undefined"
        v-model:page="page"
        v-model:page-size="pageSize"
        :count="items.length"
        :total="total"
        :total-pages="totalPages"
        :loading="loading"
      />
    </template>
    <!-- Also under the empty state: a pager there must still lead back to page 1. -->
    <slot v-if="!error && !(loading && !items.length)" name="footer" />
  </div>
</template>
