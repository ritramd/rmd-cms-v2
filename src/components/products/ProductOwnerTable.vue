<script setup lang="ts">
// Products with their owner (v1 pages/product/owner-management table). Products without an owner say so in
// orange; v1 tinted the whole row, which on an all-unowned list (dev's own) colored every row. Paging is local.
// Below lg (phones, tablets) one card per product with its actions behind ⋮.
import { computed, ref, watch } from 'vue'
import { storageUrl } from '@/config/env'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CardList from '@/components/ui/CardList.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import EntriesFooter from '@/components/ui/EntriesFooter.vue'
import EntriesSelect from '@/components/ui/EntriesSelect.vue'
import TableSkeletonRows from '@/components/ui/TableSkeletonRows.vue'
import type { ProductRecord } from '@/types/product'
import type { SheetAction } from '@/types/ui'
import { formatRupiah, formatWibDateTime } from '@/utils/format'

const props = defineProps<{
  products: ProductRecord[]
  /** Owner user id → name. */
  ownerNames: Map<string, string>
  loading?: boolean
  error?: string | null
  emptyText: string
}>()

const emit = defineEmits<{
  retry: []
  edit: [product: ProductRecord]
  remove: [product: ProductRecord]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

const totalPages = computed(() => Math.max(1, Math.ceil(props.products.length / pageSize.value)))
// Fewer rows than before (one was moved or removed): don't stay on a page that is gone.
watch(totalPages, (last) => {
  if (props.products.length && page.value > last) page.value = last
})
const visible = computed(() => props.products.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const { isDesktop } = useBreakpoint()
const productName = (p: ProductRecord) => p.display_name ?? p.name ?? '-'
const actionProduct = ref<ProductRecord | null>(null)
const actions: SheetAction[] = [
  { key: 'edit', label: 'Ubah Owner', icon: 'line-pencil' },
  { key: 'remove', label: 'Hapus Produk', icon: 'line-trash', danger: true },
]
function runAction(key: string) {
  if (!actionProduct.value) return
  if (key === 'edit') emit('edit', actionProduct.value)
  else emit('remove', actionProduct.value)
}
const hasOwner = (p: ProductRecord) => p.ownership !== null && String(p.ownership).trim() !== ''

const thClass = 'px-3 py-4 text-xs font-semibold tracking-[0.6px] whitespace-nowrap text-ink uppercase 2xl:px-6'
const tdClass = 'px-3 py-3 2xl:px-6'
const actionClass = 'flex size-8 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-action-hover'
const columnCount = 7
</script>

<template>
  <template v-if="!isDesktop">
    <CardList
      v-model:page="page"
      v-model:page-size="pageSize"
      :items="visible"
      :item-key="(p) => p.id"
      label="Produk dan owner"
      :total="products.length"
      :total-pages="totalPages"
      :loading="loading"
      :error="error"
      :empty-text="emptyText"
      @retry="$emit('retry')"
    >
      <template #default="{ item: p }">
        <div class="flex items-center gap-3 py-3 pr-1 pl-4">
          <span class="flex size-12 shrink-0 items-center justify-center overflow-clip rounded-lg border border-line bg-surface">
            <img v-if="storageUrl(p.photo)" :src="storageUrl(p.photo) ?? undefined" alt="" class="size-full object-cover" loading="lazy" />
            <AppIcon v-else name="package" class="size-5 opacity-40" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-bold break-words text-ink-black">{{ productName(p) }}</p>
            <p class="mt-0.5 text-xs break-all text-ink">{{ p.sku ?? '-' }} · {{ formatRupiah(p.price) }}</p>
            <p class="mt-0.5 text-xs">
              <span v-if="hasOwner(p)" class="text-ink">Owner: <span class="font-semibold text-ink-black">{{ ownerNames.get(String(p.ownership)) ?? `User #${p.ownership}` }}</span></span>
              <span v-else class="font-semibold text-warning-text">Tanpa owner</span>
            </p>
          </div>
          <IconButton
            :label="`Aksi untuk ${productName(p)}`"
            aria-haspopup="dialog"
            class="size-11 shrink-0"
            @click="actionProduct = p"
          />
        </div>
      </template>
    </CardList>
    <ActionSheet
      :open="actionProduct !== null"
      :title="actionProduct ? productName(actionProduct) : ''"
      :subtitle="actionProduct?.sku ?? undefined"
      :actions="actions"
      @close="actionProduct = null"
      @select="runAction"
    />
  </template>
  <section v-else class="rounded-2xl border border-line/50 bg-surface px-4 pt-4 pb-5 md:px-8 md:pt-[29px] md:pb-6 font-inter shadow-card">
    <EntriesSelect v-model="pageSize" />

    <div class="mt-6 overflow-x-auto">
      <table class="w-full min-w-[900px] text-left">
        <thead>
          <tr class="border-b border-line">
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
          <TableSkeletonRows v-if="loading" :columns="columnCount" />
          <tr v-else-if="error">
            <td :colspan="columnCount" class="py-16 text-center text-ink">
              {{ error }}
              <button type="button" class="ml-2 font-medium text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
            </td>
          </tr>
          <tr v-else-if="!products.length">
            <td :colspan="columnCount" class="py-16 text-center text-ink">{{ emptyText }}</td>
          </tr>
          <tr
            v-for="p in visible"
            v-else
            :key="p.id"
            class="border-t border-line text-ink transition-colors first:border-t-0 hover:bg-canvas"
          >
            <td :class="tdClass" class="min-w-48">
              <span class="font-semibold text-ink-black">{{ p.display_name ?? p.name }}</span>
              <span v-if="p.name && p.name !== p.display_name" class="block text-xs text-ink">{{ p.name }}</span>
            </td>
            <td :class="tdClass">
              <img v-if="storageUrl(p.photo)" :src="storageUrl(p.photo) ?? undefined" alt="" class="size-12 rounded-lg object-cover" />
              <span v-else class="text-ink">-</span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ p.sku ?? '-' }}</td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatRupiah(p.price) }}</td>
            <td :class="tdClass">
              <span v-if="hasOwner(p)">{{ ownerNames.get(String(p.ownership)) ?? `User #${p.ownership}` }}</span>
              <span v-else class="font-semibold text-warning-text">Tanpa owner</span>
            </td>
            <td :class="tdClass" class="whitespace-nowrap">{{ formatWibDateTime(p.created_at) }}</td>
            <td :class="tdClass">
              <span class="flex justify-end gap-1">
                <button
                  type="button"
                  :class="actionClass"
                  class="text-ink hover:bg-surface-muted hover:text-action-hover"
                  :aria-label="`Ubah owner ${p.display_name ?? p.name}`"
                  @click="$emit('edit', p)"
                >
                  <AppIcon name="line-pencil" class="size-4" />
                </button>
                <button
                  type="button"
                  :class="actionClass"
                  class="text-critical-text hover:bg-critical-bg"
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
