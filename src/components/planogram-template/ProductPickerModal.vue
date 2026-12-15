<script setup lang="ts">
// Picks the product of one template slot. One picker serves all slots: a list per slot would render the whole
// catalogue dozens of times.
import { computed, ref, watch } from 'vue'
import AppModal from '@/components/ui/AppModal.vue'
import { storageUrl } from '@/config/env'
import type { TemplateProduct } from '@/types/planogramTemplate'
import { formatRupiah } from '@/utils/format'

const props = defineProps<{
  open: boolean
  products: TemplateProduct[]
  selectedId: number | null
  loading?: boolean
  error?: string | null
}>()

defineEmits<{
  close: []
  retry: []
  select: [productId: number]
}>()

/** Enough to scroll through; the rest is found by typing. */
const MAX_SHOWN = 100

const search = ref('')
watch(
  () => props.open,
  (open) => open && (search.value = ''),
)

const matches = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return props.products
  return props.products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
})
</script>

<template>
  <AppModal :open="open" title="Pilih Produk" width="w-[560px]" tall @close="$emit('close')">
    <div class="flex flex-col gap-3 font-inter">
      <input
        v-model="search"
        type="search"
        aria-label="Cari nama produk / SKU"
        placeholder="Cari nama produk / SKU"
        class="h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink-strong outline-none placeholder:text-ink-subtle focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      <div v-if="error" role="alert" class="py-8 text-center text-sm text-ink">
        {{ error }}
        <button type="button" class="min-h-11 px-2 font-semibold text-primary-hover hover:underline" @click="$emit('retry')">
          Coba lagi
        </button>
      </div>
      <p v-else-if="loading" class="py-8 text-center text-sm text-ink-muted">Memuat daftar produk…</p>
      <p v-else-if="!matches.length" class="py-8 text-center text-sm text-ink-muted">Tidak ada produk yang cocok.</p>
      <ul v-else class="divide-y divide-line-soft md:max-h-96 md:overflow-y-auto">
        <li v-for="product in matches.slice(0, MAX_SHOWN)" :key="product.id">
          <button
            type="button"
            class="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            :class="product.id === selectedId && 'bg-primary-soft'"
            @click="$emit('select', product.id)"
          >
            <span class="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-muted">
              <img
                v-if="product.photo"
                :src="storageUrl(product.photo) ?? ''"
                alt=""
                loading="lazy"
                class="size-full object-contain"
              />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-medium break-words text-ink-strong">{{ product.name }}</span>
              <span class="block truncate text-xs text-ink-muted">
                {{ product.sku || 'Tanpa SKU' }}{{ product.outsideCatalogue ? ' · di luar katalog client' : '' }}
              </span>
            </span>
            <span class="shrink-0 text-sm text-ink">{{ formatRupiah(product.price) }}</span>
          </button>
        </li>
      </ul>
      <p v-if="!error && !loading && matches.length > MAX_SHOWN" class="text-xs text-ink-muted">
        {{ matches.length - MAX_SHOWN }} produk lain tidak ditampilkan. Ketik nama atau SKU untuk mencarinya.
      </p>
    </div>
  </AppModal>
</template>
