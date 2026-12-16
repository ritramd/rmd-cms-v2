<script setup lang="ts">
// Figma: 6.3-D-Detail Item (1097:25873) + legacy components/kelola-vending/modal/show-product.vue.
import { computed, nextTick, ref, watch } from 'vue'
import closeIcon from '@/assets/form/close.svg'
import AppIcon from '@/components/ui/AppIcon.vue'
import { storageUrl } from '@/config/env'
import type { PlanogramItem } from '@/types/planogram'
import { formatRupiah } from '@/utils/format'
import { machinePrice } from '@/utils/planogram'

const props = defineProps<{
  open: boolean
  item: PlanogramItem | null
  machineLabel: string
}>()

defineEmits<{
  close: []
}>()

const dialogRef = ref<HTMLElement | null>(null)
const imageError = ref(false)
watch(
  () => props.item,
  () => {
    imageError.value = false
  },
)
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      void nextTick(() => dialogRef.value?.focus())
    }
  },
)

const photoUrl = computed(() => (imageError.value ? null : storageUrl(props.item?.photo)))

const expiredLabel = computed(() => {
  const val = props.item?.description?.expired
  if (val === null || val === undefined || val === '') return '-'
  return String(val)
})
</script>

<template>
  <div
    v-if="open && item"
    ref="dialogRef"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 font-inter focus:outline-none max-md:items-end max-md:p-0"
    role="dialog"
    aria-modal="true"
    :aria-label="`Detail ${item.product}`"
    @click.self="$emit('close')"
    @keydown.esc="$emit('close')"
  >
    <div class="relative grid w-full max-w-[1160px] grid-cols-1 gap-8 rounded-2xl bg-surface p-6 shadow-2xl md:grid-cols-12 md:p-8 max-lg:max-h-[90dvh] max-lg:overflow-y-auto max-md:gap-4 max-md:rounded-b-none max-md:rounded-t-3xl max-md:p-4 max-md:pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <!-- Left: Large square product preview (Figma 1097:26208) -->
      <div class="flex items-center justify-center rounded-xl border border-line bg-surface-muted p-6 md:col-span-5">
        <div class="flex aspect-square w-full max-w-[440px] max-md:max-w-[180px] items-center justify-center overflow-hidden rounded-xl">
          <img
            v-if="photoUrl"
            :src="photoUrl"
            :alt="item.product"
            class="size-full object-contain"
            @error="imageError = true"
          />
          <AppIcon v-else name="package" class="size-20 text-ink" />
        </div>
      </div>

      <!-- Right: Product specs & pricing tables (Figma 1097:26228..26273) -->
      <div class="flex flex-col justify-between gap-6 md:col-span-7">
        <div class="space-y-6">
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <h2 class="text-lg font-bold text-ink-black md:text-2xl">{{ item.product }}</h2>
              <p class="mt-1 text-sm text-ink md:text-base">{{ machineLabel }}</p>
            </div>
            <button
              type="button"
              aria-label="Tutup"
              class="flex shrink-0 items-center justify-center rounded-lg p-1.5 max-md:-mt-1.5 max-md:-mr-1.5 max-md:size-11 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover"
              @click="$emit('close')"
            >
              <img :src="closeIcon" alt="" />
            </button>
          </div>

          <!-- Top summary table: Kedaluarsa, No. SKU, Slot, Kapasitas -->
          <div class="overflow-x-auto rounded-lg border border-line">
            <table class="w-full text-center text-sm">
              <thead class="bg-surface-muted/40 text-xs font-semibold tracking-[0.5px] text-ink uppercase">
                <tr class="border-b border-line">
                  <th scope="col" class="px-4 py-3 max-md:px-2">Kedaluarsa</th>
                  <th scope="col" class="px-4 py-3 max-md:px-2">No. SKU</th>
                  <th scope="col" class="px-4 py-3 max-md:px-2">Slot</th>
                  <th scope="col" class="px-4 py-3 max-md:px-2">Kapasitas</th>
                </tr>
              </thead>
              <tbody>
                <tr class="text-ink-black tabular-nums">
                  <td class="px-4 py-3.5 max-md:px-2">{{ expiredLabel }}</td>
                  <td class="px-4 py-3.5 font-mono max-md:px-2">{{ item.sku }}</td>
                  <td class="px-4 py-3.5 max-md:px-2">{{ item.slot }}</td>
                  <td class="px-4 py-3.5 max-md:px-2">{{ item.capacity }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Bottom summary table: Harga, Promo, Harga di mesin, Stok -->
          <div class="overflow-x-auto rounded-lg border border-line">
            <table class="w-full text-center text-sm">
              <thead class="bg-surface-muted/40 text-xs font-semibold tracking-[0.5px] text-ink uppercase">
                <tr class="border-b border-line">
                  <th scope="col" class="px-4 py-3 max-md:px-2">Harga</th>
                  <th scope="col" class="px-4 py-3 max-md:px-2">Promo</th>
                  <th scope="col" class="px-4 py-3 max-md:px-2">Harga di mesin</th>
                  <th scope="col" class="px-4 py-3 max-md:px-2">Stok</th>
                </tr>
              </thead>
              <tbody>
                <tr class="font-medium text-ink-black tabular-nums">
                  <td class="px-4 py-3.5 max-md:px-2">{{ formatRupiah(item.price) }}</td>
                  <td class="px-4 py-3.5 max-md:px-2">{{ item.promo_price > 0 ? formatRupiah(item.promo_price) : '-' }}</td>
                  <td class="px-4 py-3.5 font-bold max-md:px-2">{{ formatRupiah(machinePrice(item)) }}</td>
                  <td class="px-4 py-3.5 max-md:px-2">{{ item.stock }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="flex justify-end">
          <button
            type="button"
            class="rounded-xl bg-action px-6 py-2.5 max-md:min-h-11 max-md:w-full text-sm font-bold text-white shadow-primary transition hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
            @click="$emit('close')"
          >
            Oke
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
