<script setup lang="ts">
// Adds Instax products that need consent + OTP (v1 components/purchase-limit/ProductPicker.vue). Products that
// already have a rule are hidden; ticking and "Tambah" only adds, it never removes a rule (as in v1).
import { computed, ref } from 'vue'
import { storageUrl } from '@/config/env'
import SearchInput from '@/components/layout/SearchInput.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import type { InstaxProduct } from '@/types/instax'
import { formatRupiah } from '@/utils/format'

const props = defineProps<{
  products: InstaxProduct[]
  /** Products that already have a rule. */
  excludeIds: number[]
  loading?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  add: [ids: number[]]
  retry: []
}>()

const search = ref('')
const picked = ref<Set<number>>(new Set())

const available = computed(() => {
  const term = search.value.trim().toLowerCase()
  return props.products.filter(
    (p) =>
      !props.excludeIds.includes(p.id) &&
      (!term || [p.display_name, p.name, p.sku].some((text) => text?.toLowerCase().includes(term))),
  )
})

function setPicked(id: number, on: boolean) {
  const next = new Set(picked.value)
  if (on) next.add(id)
  else next.delete(id)
  picked.value = next
}

function add() {
  emit('add', [...picked.value])
  picked.value = new Set()
}
</script>

<template>
  <div class="flex flex-col gap-3 rounded-xl border border-line-soft p-4">
    <div class="flex flex-wrap items-center gap-3">
      <SearchInput v-model="search" placeholder="Cari produk Instax…" class="min-w-60 flex-1" />
      <AppButton variant="primary" icon="add" :disabled="!picked.size" @click="add">
        Tambah{{ picked.size ? ` ${picked.size} Produk` : '' }}
      </AppButton>
    </div>

    <div class="max-h-72 overflow-y-auto">
      <p v-if="loading" class="py-8 text-center text-sm text-ink-muted">Memuat produk…</p>
      <p v-else-if="error" class="py-8 text-center text-sm text-ink-muted">
        {{ error }}
        <button type="button" class="ml-2 font-medium text-link hover:underline" @click="emit('retry')">Coba lagi</button>
      </p>
      <p v-else-if="!available.length" class="py-8 text-center text-sm text-ink-muted">
        {{ search ? 'Tidak ada produk yang cocok.' : 'Semua produk Instax sudah punya aturan.' }}
      </p>
      <ul v-else class="divide-y divide-line-soft">
        <li v-for="product in available" :key="product.id">
          <label class="flex cursor-pointer items-center gap-3 py-2.5">
            <AppCheckbox
              :model-value="picked.has(product.id)"
              :label="`Pilih ${product.display_name ?? product.name ?? product.id}`"
              @update:model-value="setPicked(product.id, $event)"
            />
            <img
              v-if="storageUrl(product.photo)"
              :src="storageUrl(product.photo) ?? undefined"
              alt=""
              class="size-10 shrink-0 rounded-lg object-cover"
            />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate text-sm font-semibold text-ink-strong">{{ product.display_name ?? product.name }}</span>
              <span class="truncate text-xs text-ink-muted">
                ID {{ product.id }}<template v-if="product.sku"> · {{ product.sku }}</template>
              </span>
            </span>
            <span class="shrink-0 text-sm text-ink">{{ formatRupiah(Number(product.price ?? 0)) }}</span>
          </label>
        </li>
      </ul>
    </div>
  </div>
</template>
