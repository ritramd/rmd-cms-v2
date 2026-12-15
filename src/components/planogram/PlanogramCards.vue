<script setup lang="ts">
// Figma mobile: the products in a machine (1097:58953) and the sheet behind ⋮ (1097:66183).
import { computed, ref } from 'vue'
import ActionSheet from '@/components/ui/ActionSheet.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EntriesMore from '@/components/ui/EntriesMore.vue'
import IconButton from '@/components/ui/IconButton.vue'
import { storageUrl } from '@/config/env'
import type { PlanogramItem } from '@/types/planogram'
import type { SheetAction } from '@/types/ui'
import { formatRupiah } from '@/utils/format'
import { machinePrice, planogramStockLevel } from '@/utils/planogram'

const props = defineProps<{
  items: PlanogramItem[]
  total: number
  totalPages: number
  loading?: boolean
  error?: string | null
  emptyText: string
  editable?: boolean
}>()

const emit = defineEmits<{
  retry: []
  detail: [item: PlanogramItem]
  edit: [item: PlanogramItem]
  delete: [item: PlanogramItem]
}>()

const page = defineModel<number>('page', { required: true })
const pageSize = defineModel<number>('pageSize', { required: true })

// Same colours as the table; empty and low also get a mark on the card's edge.
const levelStyles = {
  empty: { pill: 'bg-critical-accent text-white', edge: 'border-critical-accent' },
  low: { pill: 'bg-critical-bg text-critical-text', edge: 'border-critical-accent/40' },
  mid: { pill: 'bg-warning-bg text-warning-text', edge: 'border-transparent' },
  high: { pill: 'bg-online-bg text-online-text', edge: 'border-transparent' },
}

const brokenPhotos = ref(new Set<string>())
const rows = computed(() =>
  props.items.map((item) => ({
    item,
    photo: item.photo && !brokenPhotos.value.has(item.photo) ? storageUrl(item.photo) : null,
    style: levelStyles[planogramStockLevel(item)],
  })),
)

const actions = computed<SheetAction[]>(() => [
  { key: 'detail', label: 'Lihat Detail', icon: 'eye' },
  ...(props.editable
    ? ([
        { key: 'edit', label: 'Ubah', icon: 'line-pencil' },
        { key: 'delete', label: 'Hapus', icon: 'line-trash', danger: true },
      ] satisfies SheetAction[])
    : []),
])
const actionItem = ref<PlanogramItem | null>(null)

function runAction(key: string) {
  const item = actionItem.value
  if (!item) return
  if (key === 'detail') emit('detail', item)
  else if (key === 'edit') emit('edit', item)
  else emit('delete', item)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="error" role="alert" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ error }}
      <button type="button" class="min-h-11 px-3 font-bold text-action-hover hover:underline" @click="$emit('retry')">
        Coba lagi
      </button>
    </div>
    <div v-else-if="loading && !items.length" class="divide-y divide-line rounded-2xl bg-surface shadow-card" aria-busy="true">
      <div v-for="i in 6" :key="i" class="p-4"><div class="h-12 animate-pulse rounded-lg bg-surface-muted" /></div>
    </div>
    <p v-else-if="!items.length" class="rounded-2xl bg-surface px-4 py-12 text-center text-sm text-ink shadow-card">
      {{ emptyText }}
    </p>
    <template v-else>
      <ul
        aria-label="Produk planogram"
        class="divide-y divide-line overflow-clip rounded-2xl bg-surface shadow-card"
        :aria-busy="loading"
      >
        <li v-for="{ item, photo, style } in rows" :key="item.id">
          <div class="flex items-center gap-3 border-l-4 py-3 pr-1 pl-3" :class="style.edge">
            <span class="flex size-12 shrink-0 items-center justify-center overflow-clip rounded-lg border border-line bg-surface-muted p-1">
              <img
                v-if="photo"
                :src="photo"
                alt=""
                class="size-full object-contain"
                loading="lazy"
                @error="item.photo && brokenPhotos.add(item.photo)"
              />
              <AppIcon v-else name="package" class="size-6 text-ink" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="line-clamp-2 text-sm font-bold break-words text-ink-black">{{ item.product }}</p>
              <p class="mt-0.5 text-xs text-ink">Slot {{ item.slot }}</p>
              <p class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink tabular-nums">
                <span>Harga di mesin <b v-if="!(item.promo_price > 0)" class="font-bold text-ink-black">{{ formatRupiah(machinePrice(item)) }}</b></span>
                <template v-if="item.promo_price > 0">
                  <span class="rounded border border-warning-accent/50 bg-warning-bg px-1.5 py-0.5 text-[11px] font-semibold text-warning-text">
                    Promo {{ formatRupiah(machinePrice(item)) }}
                  </span>
                  <s><span class="sr-only">Harga normal </span>{{ formatRupiah(item.price) }}</s>
                </template>
              </p>
            </div>
            <span class="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums" :class="style.pill">
              <span class="sr-only">Stok </span>{{ item.stock }}<template v-if="item.capacity > 0">/{{ item.capacity }}</template>
            </span>
            <IconButton
              :label="`Aksi untuk ${item.product}`"
              aria-haspopup="dialog"
              class="size-11 shrink-0"
              @click="actionItem = item"
            />
          </div>
        </li>
      </ul>
      <EntriesMore
        v-model:page="page"
        v-model:page-size="pageSize"
        :count="items.length"
        :total="total"
        :total-pages="totalPages"
        :loading="loading"
      />
    </template>

    <ActionSheet
      :open="actionItem !== null"
      :title="actionItem?.product ?? ''"
      :subtitle="actionItem ? `Slot ${actionItem.slot} · ${actionItem.sku}` : undefined"
      :actions="actions"
      @close="actionItem = null"
      @select="runAction"
    />
  </div>
</template>
