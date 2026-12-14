<script setup lang="ts">
// Figma: 7.12-D-Vending Sales-almost expired-Items (1097:30646) & 7.13-D- (1097:31104)
// Discount per day before expiry for one or more products. The backend keeps a discount % for each of
// H-1 … H-n (n = the product's shelf life in days), not a price: v1 components/diskon-kedaluarsa/modal-edit.vue.
import { ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import closeIcon from '@/assets/form/close.svg'
import type { AlmostExpiredItem } from '@/types/almostExpired'

const props = defineProps<{
  open: boolean
  items: AlmostExpiredItem[]
  busy?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  save: [payload: { productId: number; rules: number[] }[]]
}>()

interface ItemEditState {
  item: AlmostExpiredItem
  rules: number[]
}

const editStates = ref<ItemEditState[]>([])

watch(
  () => [props.open, props.items] as const,
  ([open, items]) => {
    if (open) editStates.value = items.map((item) => ({ item, rules: [...item.rules] }))
  },
  { immediate: true },
)

function onRuleInput(state: ItemEditState, day: number, event: Event) {
  const input = event.target as HTMLInputElement
  const value = Math.min(99, Math.max(0, Math.trunc(Number(input.value.replace(/[^0-9]/g, '')) || 0)))
  state.rules[day] = value
  input.value = String(value)
}

function handleSave() {
  emit(
    'save',
    editStates.value
      .filter((state) => state.item.expiredDays > 0)
      .map((state) => ({ productId: state.item.productId, rules: state.rules })),
  )
}

function handleClose() {
  if (!props.busy) emit('close')
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-inter max-md:items-end max-md:p-0"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
  >
    <div
      class="relative flex w-full max-w-[900px] flex-col rounded-2xl bg-surface p-6 shadow-2xl overflow-hidden max-h-[90vh] max-md:max-h-[90dvh] max-md:rounded-b-none max-md:rounded-t-3xl max-md:p-4 max-md:pb-[max(1.25rem,env(safe-area-inset-bottom))]"
    >
      <!-- Modal Header -->
      <div class="flex items-center justify-between pb-4 border-b border-line-soft">
        <h2 id="modal-title" class="font-jakarta text-lg font-bold md:text-2xl text-ink-strong">
          Atur Diskon Kedaluwarsa
        </h2>
        <button
          type="button"
          aria-label="Tutup"
          class="flex shrink-0 items-center justify-center rounded-lg p-1.5 max-md:-mr-1.5 max-md:size-11 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 cursor-pointer transition-colors"
          :disabled="busy"
          @click="handleClose"
        >
          <img :src="closeIcon" alt="" class="size-6" />
        </button>
      </div>

      <!-- Modal Body (scrollable if multiple items) -->
      <div class="my-6 max-h-[60vh] max-md:my-4 max-md:max-h-none max-md:min-h-0 max-md:overscroll-contain space-y-6 overflow-y-auto pr-2">
        <p
          v-if="error"
          class="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger-strong"
          role="alert"
        >
          {{ error }}
        </p>

        <section v-for="state in editStates" :key="state.item.id" class="space-y-3">
          <div class="flex items-center gap-3">
            <div class="size-[34px] shrink-0 overflow-hidden rounded-md border border-line-soft bg-surface-muted p-0.5">
              <img
                v-if="state.item.photo"
                :src="state.item.photo"
                :alt="state.item.name"
                class="pointer-events-none size-full object-contain"
              />
              <span v-else class="flex size-full items-center justify-center text-ink-placeholder">
                <AppIcon name="package" class="size-4" />
              </span>
            </div>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-ink-strong">{{ state.item.name }}</p>
              <p class="text-xs text-ink-muted">Masa kedaluwarsa {{ state.item.expiredDays }} hari</p>
            </div>
          </div>

          <p v-if="state.item.expiredDays === 0" class="text-sm text-ink-muted">
            Produk ini belum punya masa kedaluwarsa di data produk, jadi belum ada hari yang bisa diberi diskon.
          </p>
          <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            <label v-for="(_, day) in state.rules" :key="day" class="flex flex-col gap-1.5">
              <span class="text-xs font-bold uppercase tracking-[1px] text-[#9ca3af]">H-{{ day + 1 }}</span>
              <span
                class="flex h-10 max-md:h-11 items-stretch overflow-hidden rounded-lg border border-[#e2e8f0] bg-surface shadow-2xs transition focus-within:border-primary focus-within:ring-1 focus-within:ring-primary"
              >
                <input
                  :value="state.rules[day]"
                  type="text"
                  inputmode="numeric"
                  maxlength="2"
                  :aria-label="`Diskon ${state.item.name} H-${day + 1} kedaluwarsa`"
                  class="h-full w-full min-w-0 bg-transparent px-3 text-sm text-ink-strong outline-none"
                  :disabled="busy"
                  @change="onRuleInput(state, day, $event)"
                />
                <span class="flex w-9 shrink-0 items-center justify-center border-l border-[#e2e8f0] bg-[#cbd5e1] text-sm text-[#334155]">%</span>
              </span>
            </label>
          </div>
        </section>
      </div>

      <!-- Modal Footer -->
      <div class="flex items-center justify-end gap-3 pt-4 border-t border-line-soft max-md:*:min-h-11 max-md:*:flex-1 max-md:*:justify-center">
        <button
          type="button"
          class="rounded-xl border border-[#e2e8f0] bg-surface px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary transition cursor-pointer"
          :disabled="busy"
          @click="handleClose"
        >
          Batal
        </button>
        <button
          type="button"
          class="rounded-xl bg-[#6495ed] px-5 py-2.5 text-sm font-bold text-white shadow-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 transition cursor-pointer"
          :disabled="busy"
          @click="handleSave"
        >
          <span v-if="busy">Menyimpan...</span>
          <span v-else>Simpan</span>
        </button>
      </div>
    </div>
  </div>
</template>
