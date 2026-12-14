<script setup lang="ts">
// Per-product purchase limits on the Custom Instax form (v1 pages/custom-instax "Rule per Produk"):
// at most N pcs per rolling D days; the trash button removes the product's rule.
import AppIcon from '@/components/ui/AppIcon.vue'
import type { InstaxProductRule } from '@/types/instax'

defineProps<{
  /** Product id → display name. */
  names: Map<number, string>
}>()

const emit = defineEmits<{ remove: [productId: number] }>()

const rules = defineModel<InstaxProductRule[]>({ required: true })

function update(productId: number, field: 'max_quantity' | 'period_days', value: string) {
  const amount = Math.max(1, Math.floor(Number(value)) || 1)
  rules.value = rules.value.map((r) => (r.product_id === productId ? { ...r, [field]: amount } : r))
}

// Own classes: fieldClass is w-full, which would stretch these and wrap the "pcs per" / "hari" labels.
const numberClass =
  'h-9 w-20 rounded-lg border border-line bg-surface px-[13px] font-inter text-sm font-medium text-ink-heading outline-none focus:border-primary focus:ring-2 focus:ring-primary/20'
</script>

<template>
  <ul class="flex flex-col gap-2">
    <li
      v-for="rule in rules"
      :key="rule.product_id"
      class="flex flex-wrap items-center gap-3 rounded-xl border border-line-soft bg-surface-muted/60 px-4 py-3"
    >
      <span class="min-w-48 flex-1 text-sm font-semibold text-ink-strong">
        {{ names.get(rule.product_id) ?? `Produk #${rule.product_id}` }}
        <span class="text-xs font-normal text-ink-muted">(ID {{ rule.product_id }})</span>
      </span>
      <span class="flex flex-wrap items-center gap-2 text-xs whitespace-nowrap text-ink-muted">
        Maks
        <input
          :value="rule.max_quantity"
          type="number"
          min="1"
          :aria-label="`Maksimum pembelian ${names.get(rule.product_id) ?? rule.product_id}`"
          :class="numberClass"
          @change="update(rule.product_id, 'max_quantity', ($event.target as HTMLInputElement).value)"
        />
        pcs per
        <input
          :value="rule.period_days"
          type="number"
          min="1"
          :aria-label="`Periode hari ${names.get(rule.product_id) ?? rule.product_id}`"
          :class="numberClass"
          @change="update(rule.product_id, 'period_days', ($event.target as HTMLInputElement).value)"
        />
        hari (rolling)
      </span>
      <button
        type="button"
        class="flex size-9 items-center justify-center rounded-lg text-danger-strong hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-primary"
        :aria-label="`Hapus aturan ${names.get(rule.product_id) ?? rule.product_id}`"
        @click="emit('remove', rule.product_id)"
      >
        <AppIcon name="line-trash" class="size-5" />
      </button>
    </li>
  </ul>
</template>
