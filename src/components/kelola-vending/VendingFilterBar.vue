<script setup lang="ts">
// Figma: 5.1-D-Daftar Vending (1097:20872). Figma's "+ Tambah Mesin" is left out: adding machines is
// admin-only (v1 "Tambah Vending" shows for ops/dev only), not for clients.
import AppIcon from '@/components/ui/AppIcon.vue'
import type { KelolaVendingMachine } from '@/types/kelolaVending'

const props = defineProps<{
  selectedMachine: string
  machines: KelolaVendingMachine[]
  search: string
}>()

const emit = defineEmits<{
  'update:selectedMachine': [value: string]
  'update:search': [value: string]
}>()
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-4 max-md:flex-col-reverse max-md:items-stretch max-md:gap-3">
    <!-- Left filter controls: machine selector dropdown -->
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative min-w-[220px] max-md:w-full">
        <select
          :value="selectedMachine"
          aria-label="Filter mesin"
          class="w-full appearance-none rounded-xl border border-control-border bg-surface py-2.5 pr-10 pl-4 max-md:min-h-11 text-sm font-semibold text-ink shadow-sm outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
          @change="emit('update:selectedMachine', ($event.target as HTMLSelectElement).value)"
        >
          <option value="Semua">Semua Mesin Vending</option>
          <option v-for="m in machines" :key="m.code" :value="m.code">
            {{ m.code }} - {{ m.name }}
          </option>
        </select>
        <span class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-ink">
          <AppIcon name="line-chevron-down" class="size-4" />
        </span>
      </div>
    </div>

    <!-- Right controls: search input -->
    <div class="flex flex-wrap items-center gap-3">
      <div class="relative min-w-[240px] max-md:w-full sm:min-w-[280px]">
        <input
          :value="search"
          type="text"
          aria-label="Cari vending machine"
          placeholder="Cari vending machine..."
          class="w-full rounded-xl border border-control-border bg-surface py-2.5 pr-4 pl-10 max-md:min-h-11 text-sm text-ink placeholder:text-control-border shadow-sm outline-none transition focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
          @input="emit('update:search', ($event.target as HTMLInputElement).value)"
        />
        <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink">
          <AppIcon name="line-search" class="size-4" />
        </span>
      </div>
    </div>
  </div>
</template>
