<script setup lang="ts">
// Products with their owner (v1 pages/product/owner-management table). Products without an owner are tinted,
// as v1 does (orange rows). Paging is local: the endpoint returns every product at once.
import { computed } from 'vue'
import { storageUrl } from '@/config/env'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import type { ProductRecord } from '@/types/product'
import { formatRupiah, formatWibDateTime } from '@/utils/format'

const props = defineProps<{
  products: ProductRecord[]
  /** Owner user id → name. */
  ownerNames: Map<string, string>
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

defineEmits<{
  retry: []
  edit: [product: ProductRecord]
  remove: [product: ProductRecord]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const totalPages = computed(() => Math.max(1, Math.ceil(props.products.length / pageSize.value)))
const visible = computed(() => props.products.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const hasOwner = (p: ProductRecord) => p.ownership !== null && String(p.ownership).trim() !== ''

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink-placeholder uppercase 2xl:px-6'
const tdClass = 'px-3 py-3 2xl:px-6'
const actionClass = 'flex size-8 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-primary'
const columnCount = 7
</script>

<template>
  <section class="rounded-2xl border border-line-faint/50 bg-surface px-8 pt-[29px] pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[900px] text-left">
        <thead>
          <tr class="border-b border-line-faint">
            <th scope="col" :class="thClass">Produk</th>
            <th scope="col" :class="thClass">Foto</th>
            <th scope="col" :class="thClass">SKU</th>
            <th scope="col" :class="thClass">Harga</th>
            <th scope="col" :class="thClass">Owner</th>
            <th scope="col" :class="thClass">Dibuat</th>
            <th scope="col" :class="thClass" class="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody :aria-busy="loading" class="text-sm">
          <tr v-if="loading">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">Memuat produk…</td>
          </tr>
          <tr v-else-if="error">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-link hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!products.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink-muted">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="p in visible"
            v-else
            :key="p.id"
            class="border-t border-row-line text-ink transition-colors first:border-t-0 hover:bg-row-line"
            :class="!hasOwner(p) && 'bg-warning-soft/50'"
          >
            <td :class="tdClass" class="min-w-48">
              <span class="font-semibold text-ink-deep">{{ p.display_name ?? p.name }}</span>
              <span v-if="p.name && p.name !== p.display_name" class="block text-xs text-ink-muted">{{ p.name }}</span>
            </td>
            <td :class="tdClass">
              <img v-if="storageUrl(p.photo)" :src="storageUrl(p.photo) ?? undefined" alt="" class="size-12 rounded-lg object-cover" />
              <span v-else class="text-ink-subtle">-</span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ p.sku ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatRupiah(p.price) }}</td>
            <td :class="tdClass">
              <span v-if="hasOwner(p)">{{ ownerNames.get(String(p.ownership)) ?? `User #${p.ownership}` }}</span>
              <span v-else class="font-semibold text-warning-strong">Tanpa owner</span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatWibDateTime(p.created_at) }}</td>
            <td :class="tdClass">
              <span class="flex justify-end gap-1">
                <button
                  type="button"
                  :class="actionClass"
                  class="text-ink-muted hover:bg-surface-muted hover:text-primary"
                  :aria-label="`Ubah owner ${p.display_name ?? p.name}`"
                  @click="$emit('edit', p)"
                >
                  <AppIcon name="line-pencil" class="size-4" />
                </button>
                <button
                  type="button"
                  :class="actionClass"
                  class="text-danger-strong hover:bg-danger-soft"
                  :aria-label="`Hapus ${p.display_name ?? p.name}`"
                  @click="$emit('remove', p)"
                >
                  <AppIcon name="line-trash" class="size-4" />
                </button>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <EntriesFooter
      v-model:page="page"
      :page-size="pageSize"
      :count="visible.length"
      :total="products.length"
      :total-pages="totalPages"
      :hidden="loading || !!error"
    />
  </section>
</template>
