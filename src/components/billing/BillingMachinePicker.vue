<script setup lang="ts">
// "Pilih Mesin" list of v1 pages/subscription-end.vue. Machines with outstanding months are always
// part of the payment (the server adds them anyway), so they show checked and locked.
import { computed, ref, watch } from 'vue'
import HeaderSearchField from '@/components/layout/HeaderSearchField.vue'
import { fieldLabelClass } from '@/components/products/formStyles'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { BillingMachine, OutstandingMachine } from '@/types/billing'

const props = withDefaults(
  defineProps<{
    machines: BillingMachine[]
    /** Outstanding info by machine id. Left out where it isn't known: then no status is shown. */
    outstanding?: Map<number, OutstandingMachine>
    /** Ids of machines that must be paid for. */
    requiredIds?: Set<number>
    selectedCount: number
    /** Search on wider screens too, for clients with many machines. Phones always have it. */
    searchable?: boolean
  }>(),
  { outstanding: undefined, requiredIds: () => new Set<number>() },
)

/** Optionally selected machines (the required ones are added by the parent). */
const selected = defineModel<number[]>({ required: true })

const selectedSet = computed(() => new Set(selected.value))

function toggle(id: number, on: boolean) {
  selected.value = on ? [...selected.value, id] : selected.value.filter((v) => v !== id)
}

// Phones: search in the list (Figma mobile 1097:74475). It only changes what is shown, never what is picked.
const { isMobile } = useBreakpoint()
const search = ref('')
const hasSearch = computed(() => isMobile.value || props.searchable)
watch(hasSearch, (shown) => {
  if (!shown) search.value = ''
})
const shownMachines = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return props.machines
  return props.machines.filter((m) => `${m.code} ${m.name ?? ''}`.toLowerCase().includes(query))
})

const optionalIds = computed(() => shownMachines.value.map((m) => m.id).filter((id) => !props.requiredIds.has(id)))
const allOptionalSelected = computed(
  () => optionalIds.value.length > 0 && optionalIds.value.every((id) => selectedSet.value.has(id)),
)
const someOptionalSelected = computed(() => optionalIds.value.some((id) => selectedSet.value.has(id)))
/** "Pilih semua" goes for the machines shown; picks hidden by the search stay as they are. */
function toggleAll(on: boolean) {
  const shown = new Set(optionalIds.value)
  const hidden = selected.value.filter((id) => !shown.has(id))
  selected.value = on ? [...hidden, ...optionalIds.value] : hidden
}
</script>

<template>
  <section class="flex flex-col gap-2">
    <div class="flex items-center justify-between gap-3">
      <span :class="fieldLabelClass">Pilih Mesin</span>
      <label v-if="optionalIds.length > 1 || (search.trim() && optionalIds.length)" class="flex items-center gap-2 text-xs text-ink max-md:min-h-11 max-md:text-sm">
        <AppCheckbox
          :model-value="allOptionalSelected"
          :indeterminate="someOptionalSelected && !allOptionalSelected"
          :label="search.trim() ? 'Pilih semua mesin yang tampil' : 'Pilih semua mesin'"
          @update:model-value="toggleAll"
        />
        {{ search.trim() ? 'Pilih yang tampil' : 'Pilih semua' }}
      </label>
    </div>

    <HeaderSearchField v-if="hasSearch" v-model="search" placeholder="Cari mesin" />
    <p v-if="!shownMachines.length" class="rounded-xl border border-line px-4 py-8 text-center text-sm text-ink">
      Tidak ada mesin yang cocok.
    </p>
    <ul v-else class="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
      <li v-for="vm in shownMachines" :key="vm.id">
        <label class="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-surface-muted">
          <span class="flex min-w-0 items-center gap-3">
            <AppCheckbox
              v-if="requiredIds.has(vm.id)"
              :model-value="true"
              disabled
              :label="`${vm.code} wajib ikut dibayar`"
            />
            <AppCheckbox
              v-else
              :model-value="selectedSet.has(vm.id)"
              :label="`Pilih ${vm.code}`"
              @update:model-value="toggle(vm.id, $event)"
            />
            <span class="flex min-w-0 flex-col">
              <span class="text-sm font-semibold text-ink-black">{{ vm.code }}</span>
              <span v-if="vm.name" class="truncate text-xs text-ink">{{ vm.name }}</span>
            </span>
          </span>
          <span
            v-if="(outstanding?.get(vm.id)?.outstanding_months ?? 0) > 0"
            class="shrink-0 rounded-lg bg-critical-bg px-2 py-0.5 text-xs font-bold text-critical-text"
          >
            {{ outstanding?.get(vm.id)?.outstanding_months }} bln tertunggak
          </span>
          <span v-else-if="outstanding" class="shrink-0 rounded-lg bg-online-bg px-2 py-0.5 text-xs font-bold text-online-text">Aktif</span>
        </label>
      </li>
    </ul>

    <p class="text-xs text-ink">
      {{ selectedCount }} dari {{ machines.length }} mesin dipilih.
      <template v-if="requiredIds.size">Mesin dengan tagihan tertunggak wajib ikut dibayar.</template>
    </p>
  </section>
</template>
