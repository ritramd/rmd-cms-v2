<script setup lang="ts">
// Figma: TopNavBar (1097:12210)
import ProfileMenu from '@/components/profile/ProfileMenu.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useReadOnly } from '@/composables/useReadOnly'

withDefaults(
  defineProps<{
    saving?: boolean
    hasUnsavedChanges?: boolean
  }>(),
  {
    saving: false,
    hasUnsavedChanges: false,
  },
)

const emit = defineEmits<{
  exitFullscreen: []
  save: []
}>()

const readOnly = useReadOnly()
</script>

<template>
  <header class="relative z-30 flex h-[61px] w-full shrink-0 items-center justify-between border-b border-line bg-white px-3 shadow-sm md:px-6">
    <!-- Left: Back Button, Separator, Console Badge & Title (Figma: 1097:12211) -->
    <div class="flex items-center gap-4 shrink-0">
      <button
        type="button"
        class="flex size-8 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-canvas hover:text-ink-black active:scale-95 cursor-pointer"
        title="Kembali ke Tampilan Normal"
        @click="emit('exitFullscreen')"
      >
        <AppIcon name="line-chevron-left" class="size-4" />
      </button>

      <div class="h-6 w-px bg-line shrink-0" />

      <div class="flex items-center gap-3 shrink-0">
        <div class="flex size-8 shrink-0 items-center justify-center rounded-2xl bg-selected-bg text-selected-text">
          <AppIcon name="tune-outline" class="size-4" />
        </div>
        <h2 class="text-base font-bold tracking-tight text-ink-black whitespace-nowrap shrink-0 max-md:hidden">
          SMARTVEN CONSOLE
        </h2>
      </div>
    </div>

    <!-- Center/Right: Nav items, Save Button, Profile Avatar (Figma: 1097:12220) -->
    <div class="flex items-center gap-6 lg:gap-8 shrink-0">
      <nav class="hidden md:flex items-center gap-5 lg:gap-6 text-sm shrink-0">
        <router-link
          to="/"
          class="font-medium text-ink hover:text-ink-black transition-colors whitespace-nowrap"
        >
          DASHBOARD
        </router-link>
        <router-link
          to="/product"
          class="font-medium text-ink hover:text-ink-black transition-colors whitespace-nowrap"
        >
          PRODUK
        </router-link>
        <router-link
          to="/stok-vending"
          class="font-medium text-ink hover:text-ink-black transition-colors whitespace-nowrap"
        >
          INVENTARIS
        </router-link>
        <span class="font-bold text-ink-black border-b-2 border-selected-accent pb-0.5 whitespace-nowrap">
          DESAIN
        </span>
        <router-link
          to="/kelola-vending"
          class="font-medium text-ink hover:text-ink-black transition-colors whitespace-nowrap"
        >
          PENGATURAN
        </router-link>
      </nav>

      <div class="flex items-center gap-3 shrink-0">
        <span
          v-if="hasUnsavedChanges"
          class="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-warning-accent/40 bg-warning-bg px-3 py-1 text-xs font-semibold text-warning-text whitespace-nowrap"
        >
          <span class="size-1.5 rounded-full mark-warning" />
          Mode Draft
        </span>
        <button
          v-if="!readOnly"
          type="button"
          class="flex h-9 shrink-0 items-center justify-center rounded-2xl bg-action px-4 text-sm font-bold text-white shadow-primary-hairline transition hover:bg-action-hover active:bg-action-pressed active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          :disabled="saving || !hasUnsavedChanges"
          :title="hasUnsavedChanges ? 'Simpan & terapkan perubahan draft' : 'Tidak ada perubahan draft untuk disimpan'"
          @click="emit('save')"
        >
          <span>{{ saving ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
        </button>

        <ProfileMenu
         
          shape="round"
          align="right"
          class="shrink-0"
        />
      </div>
    </div>
  </header>
</template>
