<script setup lang="ts">
// The client's products beside the rack: drag one to a slot, or click it and then the slot
// (v1 "Produk saya" in draft-planogram/[id].vue). A slot dropped here is emptied.
import { computed, ref } from 'vue'
import { storageUrl } from '@/config/env'
import type { TemplateProduct } from '@/types/planogramTemplate'
import { formatRupiah } from '@/utils/format'
import { readDrag, startDrag } from '@/utils/planogramTemplate'

const props = defineProps<{
  products: TemplateProduct[]
  /** The product waiting for a slot to be clicked. */
  activeId: number | null
  loading?: boolean
  error?: string | null
  disabled?: boolean
}>()

const emit = defineEmits<{
  pick: [productId: number]
  clearSlot: [key: number]
  retry: []
}>()

/** Enough to scroll through; the rest is found by typing. */
const MAX_SHOWN = 60

const search = ref('')
const matches = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return props.products
  return props.products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
})

function pick(product: TemplateProduct) {
  if (!props.disabled) emit('pick', product.id)
}

const over = ref(false)
function onDrop(event: DragEvent) {
  over.value = false
  const dragged = readDrag(event)
  if (!props.disabled && dragged?.kind === 'slot') emit('clearSlot', dragged.key)
}
</script>

<template>
  <section
    class="flex min-h-0 flex-col rounded-2xl border bg-surface p-3 font-inter shadow-card transition-colors"
    :class="over ? 'border-action' : 'border-line'"
    aria-label="Produk saya"
    @dragover.prevent="over = true"
    @dragleave.self="over = false"
    @drop.prevent="onDrop"
  >
    <h2 class="mb-2 text-sm font-bold text-ink-black">Produk saya</h2>
    <input
      v-model="search"
      type="search"
      aria-label="Cari produk untuk rak"
      placeholder="Cari nama / SKU"
      class="h-10 w-full shrink-0 rounded-lg border border-control-border bg-surface px-3 text-sm text-ink-black outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
    />
    <div v-if="error" role="alert" class="py-6 text-center text-sm text-ink">
      {{ error }}
      <button type="button" class="min-h-11 px-2 font-semibold text-action-hover hover:underline" @click="$emit('retry')">Coba lagi</button>
    </div>
    <p v-else-if="loading" class="py-6 text-center text-sm text-ink">Memuat daftar produk…</p>
    <p v-else-if="!matches.length" class="py-6 text-center text-sm text-ink">Tidak ada produk yang cocok.</p>
    <ul v-else class="-mx-1 mt-2 flex min-h-0 flex-col gap-1 overflow-y-auto p-1">
      <li v-for="product in matches.slice(0, MAX_SHOWN)" :key="product.id">
        <!-- Not a <button>: Firefox doesn't start a drag on one. -->
        <div
          role="button"
          tabindex="0"
          :draggable="!disabled"
          :aria-pressed="product.id === activeId"
          class="flex cursor-grab items-center gap-2 rounded-lg border p-1.5 select-none focus-visible:outline-2 focus-visible:outline-action-hover active:cursor-grabbing"
          :class="product.id === activeId ? 'border-action bg-selected-bg' : 'border-line bg-surface hover:bg-surface-muted'"
          @click="pick(product)"
          @keydown.enter.prevent="pick(product)"
          @keydown.space.prevent="pick(product)"
          @dragstart="startDrag($event, { kind: 'product', id: product.id })"
        >
          <span class="pointer-events-none flex size-9 shrink-0 items-center justify-center overflow-hidden rounded bg-surface-muted">
            <img v-if="product.photo" :src="storageUrl(product.photo) ?? ''" alt="" loading="lazy" class="size-full object-contain" />
          </span>
          <span class="pointer-events-none min-w-0">
            <span class="line-clamp-2 text-xs font-medium break-words text-ink-black">{{ product.name }}</span>
            <span class="block truncate text-[11px] text-ink">{{ product.sku || 'Tanpa SKU' }} · {{ formatRupiah(product.price) }}</span>
          </span>
        </div>
      </li>
    </ul>
    <p v-if="!error && !loading && matches.length > MAX_SHOWN" class="mt-2 text-xs text-ink">
      {{ matches.length - MAX_SHOWN }} produk lain. Ketik untuk mencarinya.
    </p>
  </section>
</template>
