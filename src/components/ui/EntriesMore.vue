<script setup lang="ts">
// Phones: the end of a card list, in place of EntriesSelect and EntriesFooter. The list grows by asking for a
// larger page (the sizes the backend accepts); past the largest one it goes on with page numbers.
import { computed } from 'vue'
import EntriesPagination from './EntriesPagination.vue'

const SIZES = [10, 25, 50, 100]

const props = defineProps<{
  /** Rows on the current page. */
  count: number
  total: number
  totalPages: number
  loading?: boolean
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const nextSize = computed(() => SIZES.find((size) => size > pageSize.value))
const canGrow = computed(() => page.value === 1 && props.count < props.total && nextSize.value !== undefined)

function grow() {
  if (nextSize.value) pageSize.value = nextSize.value
}

/** The pager is at the end of the list; the next page starts at its top. */
function goTo(target: number) {
  page.value = target
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <button
    v-if="canGrow"
    type="button"
    :disabled="loading"
    class="min-h-11 w-full rounded-xl border border-line bg-surface text-sm font-bold text-action-hover focus-visible:outline-2 focus-visible:outline-action-hover disabled:cursor-wait disabled:opacity-60"
    @click="grow"
  >
    {{ loading ? 'Memuat…' : 'Muat lebih banyak' }}
  </button>
  <div v-else-if="totalPages > 1" class="flex justify-center">
    <EntriesPagination :page="page" :total-pages="totalPages" @update:page="goTo" />
  </div>
</template>
