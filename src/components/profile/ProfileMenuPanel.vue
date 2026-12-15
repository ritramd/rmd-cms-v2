<script setup lang="ts">
// Figma: Profile Menu Dropdown content (1097:12648); in a popover on desktop, in a bottom sheet from the
// navigation drawer on phones.
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import { useTour } from '@/composables/useTour'

defineProps<{
  packageName: string
  endDate: string
}>()

defineEmits<{
  changePassword: []
  replayTours: []
  logout: []
  /** A link in the menu was followed. */
  close: []
}>()

// Product tour settings: page tours on/off and replaying every tour from the start.
const tour = useTour()
const pageTours = computed({
  get: () => tour.pageToursEnabled.value,
  set: (enabled: boolean) => tour.setPageToursEnabled(enabled),
})
</script>

<template>
  <div role="menu">
    <!-- 1. Ganti Password -->
    <button
      type="button"
      class="flex w-full items-center justify-between py-1 max-lg:min-h-11 text-left text-sm font-bold text-ink-black transition hover:text-action-hover cursor-pointer"
      role="menuitem"
      @click="$emit('changePassword')"
    >
      <span>Ganti Password</span>
    </button>

    <!-- Divider -->
    <div class="my-3 h-px w-full bg-canvas" />

    <!-- 2. Panduan (product tour); not in Figma -->
    <div class="flex flex-col gap-3 w-full">
      <div class="flex items-center gap-2 text-sm font-bold text-ink-black">
        <AppIcon name="help" class="size-4 shrink-0" />
        <span>Panduan</span>
      </div>
      <label class="flex cursor-pointer items-center justify-between gap-3 max-lg:min-h-11 text-sm text-ink">
        Tampilkan panduan di tiap halaman
        <AppSwitch v-model="pageTours" label="Tampilkan panduan di tiap halaman" />
      </label>
      <button
        type="button"
        class="w-full py-1 max-lg:min-h-11 text-left text-sm font-bold text-action-hover transition hover:text-action-pressed cursor-pointer"
        role="menuitem"
        @click="$emit('replayTours')"
      >
        Ulangi semua panduan
      </button>
    </div>

    <!-- Divider -->
    <div class="my-3 h-px w-full bg-canvas" />

    <!-- 3. Paket Berlangganan -->
    <div class="flex flex-col gap-2 w-full">
      <div class="flex items-center gap-2 text-sm font-bold text-ink-black">
        <AppIcon name="package" class="size-4 shrink-0" />
        <span>Paket Berlangganan</span>
      </div>

      <!-- Subscription Badge Card -->
      <router-link
        to="/subscription-end"
        class="flex flex-col rounded-[10px] border border-line bg-selected-bg px-4 py-2 text-left transition hover:border-selected-accent/40 block"
        role="menuitem"
        @click="$emit('close')"
      >
        <span class="text-sm font-bold text-ink-black">{{ packageName }}</span>
        <span class="text-sm font-bold text-ink-black">Masa Berlaku:</span>
        <span class="text-[13px] text-ink-black">{{ endDate }}</span>
      </router-link>
    </div>

    <!-- Divider -->
    <div class="my-3 h-px w-full bg-canvas" />

    <!-- 4. Keluar -->
    <button
      type="button"
      class="flex w-full items-center gap-2 py-1 max-lg:min-h-11 text-left text-sm font-bold text-ink-black transition hover:text-action-hover cursor-pointer"
      role="menuitem"
      @click="$emit('logout')"
    >
      <AppIcon name="log-out" class="size-4 shrink-0" />
      <span>Keluar</span>
    </button>
  </div>
</template>
