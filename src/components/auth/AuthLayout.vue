<script setup lang="ts">
// Figma: shared shell of 0.2-D-Login (1097:12965) and 0.5-D-Reset Pass (1097:13751);
// on phones 00 – Login (1097:56676) and its reset page (1097:57190).
import heroImage from '@/assets/brand/auth-hero.webp'
import AppIcon from '@/components/ui/AppIcon.vue'
import SmartvenLogo from '@/components/ui/SmartvenLogo.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

defineProps<{
  title: string
  /** Phones: path of the ← button. Pages with one also keep their title under the logo. */
  backTo?: string
}>()

const { isMobile } = useBreakpoint()

const year = new Date().getFullYear()
</script>

<template>
  <div v-if="isMobile" class="flex min-h-dvh flex-col bg-line-soft px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
    <div class="h-14 shrink-0 pt-1.5">
      <RouterLink
        v-if="backTo"
        :to="backTo"
        aria-label="Kembali"
        class="-ml-2 flex size-11 items-center justify-center rounded-full hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary"
      >
        <AppIcon name="back" class="size-6" />
      </RouterLink>
    </div>
    <main class="flex flex-1 flex-col items-center">
      <div class="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
        <component :is="backTo ? 'div' : 'h1'" class="flex flex-col items-center gap-3">
          <span class="text-lg font-bold text-primary-hover">Selamat Datang di</span>
          <SmartvenLogo tone="primary" />
        </component>
        <p class="text-sm text-ink-subtle">Sistem Manajemen Mesin Vending</p>
      </div>
      <h1 v-if="backTo" class="mb-4 max-w-[360px] text-center text-xl font-bold text-primary-hover">{{ title }}</h1>
      <div class="flex w-full max-w-[400px] flex-col items-center rounded-2xl bg-surface p-5 shadow-card">
        <slot />
      </div>
    </main>
    <footer class="pt-6 text-center text-xs text-ink-subtle">© {{ year }} PT. Ritra Media Distribusi</footer>
  </div>

  <div v-else class="flex min-h-screen bg-line-soft">
    <aside class="relative hidden w-[576px] shrink-0 overflow-clip lg:block">
      <img :src="heroImage" alt="" class="absolute inset-0 size-full object-cover" />
      <div class="absolute inset-0 bg-linear-to-b from-transparent from-42% to-black/80" />
      <SmartvenLogo class="absolute top-8 left-8" />
      <figure class="absolute right-12 bottom-12 left-12 flex flex-col gap-2 text-white">
        <blockquote class="max-w-[358px] font-inter text-3xl font-bold tracking-[-0.75px]">
          “Sukses dalam Bisnis Vending Machine”
        </blockquote>
        <figcaption>
          <p class="text-base font-semibold">Rendy Otong</p>
          <p class="text-sm">Senior Vice President</p>
        </figcaption>
      </figure>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <main class="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-12">
        <h1 class="max-w-full text-center font-inter text-3xl font-bold tracking-[-0.75px] text-primary-hover">
          {{ title }}
        </h1>
        <slot />
      </main>

      <footer class="bg-surface-muted py-4 text-center font-inter text-sm font-medium text-ink-strong">
        © {{ year }} PT. Ritra Media Distribusi
      </footer>
    </div>
  </div>
</template>
