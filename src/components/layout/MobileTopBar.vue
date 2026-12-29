<script setup lang="ts">
// Figma mobile: the page bar (e.g. 1097:56298, 1097:60219, 1097:61085) — ☰ or ←, title, page actions, bell.
// Replaces AppHeader / PageHeader's desktop row below the lg breakpoint.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import NotificationMenu from '@/components/announcement/NotificationMenu.vue'
import SyncCode from '@/components/layout/SyncCode.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useNavDrawer } from '@/composables/useNavDrawer'

defineProps<{
  title: string
}>()

const route = useRoute()
const router = useRouter()
const { isDesktop } = useBreakpoint()
const drawer = useNavDrawer()

/** Pages about one machine (/vending-sales/:machine) go back to their list (/vending-sales). */
const parent = computed(() => (route.params.machine ? `/${route.path.split('/')[1]}` : null))

function goBack() {
  if (!parent.value) return
  // Coming from the list, its filters are still in the history entry; a direct link has no list to return to.
  const previous: unknown = window.history.state?.back
  if (typeof previous === 'string' && previous.split('?')[0] === parent.value) router.back()
  else void router.push(parent.value)
}

const buttonClass =
  'flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover'
</script>

<template>
  <div
    v-if="!isDesktop"
    class="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-1 border-b border-line bg-surface px-2"
  >
    <button v-if="parent" type="button" aria-label="Kembali" :class="buttonClass" @click="goBack">
      <AppIcon name="back" class="size-6" />
    </button>
    <button v-else type="button" aria-label="Buka menu" :class="buttonClass" @click="drawer.show">
      <AppIcon name="menu" class="size-6" />
    </button>
    <h1 class="min-w-0 flex-1 truncate text-base font-bold text-ink-black">{{ title }}</h1>
    <!-- No room for both on a phone. -->
    <SyncCode v-if="!$slots.actions" compact />
    <slot name="actions" />
    <NotificationMenu trigger="round" data-tour="notifications" />
  </div>
</template>
