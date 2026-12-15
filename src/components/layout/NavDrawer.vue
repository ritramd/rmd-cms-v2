<script setup lang="ts">
// Figma mobile: 2.3-M-Side Tab open (1097:77447) — the sidebar's own menu in a drawer below the lg breakpoint.
// The design's Online / Offline / Alerts chips are left out: they'd cost a request on every page.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import closeIcon from '@/assets/form/close.svg'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import ProfileMenu from '@/components/profile/ProfileMenu.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { useNavDrawer } from '@/composables/useNavDrawer'
import { useTour } from '@/composables/useTour'

const route = useRoute()
const tour = useTour()
const { isDesktop } = useBreakpoint()
const { hide } = useNavDrawer()
const dialog = ref<HTMLDialogElement | null>(null)
const sidebar = ref<InstanceType<typeof AppSidebar> | null>(null)

onMounted(() => {
  dialog.value?.showModal()
  sidebar.value?.restoreScroll()
})
onBeforeUnmount(() => {
  hide()
  // Gives the focus back to the button that opened it; removing an open dialog doesn't.
  dialog.value?.close()
})

// Also covers pages that keep the layout mounted (e.g. from one machine to the next).
watch(() => route.path, hide)
watch(isDesktop, (desktop) => desktop && hide())

const routeName = computed(() => String(route.name ?? ''))

/** A tap on the dimmed page lands on the <dialog> itself; a tap on a link leaves, even to the open page. */
function onClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (target === dialog.value || target.closest('a')) hide()
}

function showGuide() {
  hide()
  tour.replay(routeName.value)
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-label="Menu"
    class="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/60 focus:outline-none"
    @click="onClick"
    @cancel.prevent="hide"
  >
    <div
      class="flex h-full w-[calc(20rem+env(safe-area-inset-left))] max-w-[85vw] flex-col bg-surface pl-[env(safe-area-inset-left)] shadow-2xl transition-transform duration-200 ease-out motion-reduce:transition-none starting:-translate-x-full"
    >
      <div class="flex h-16 shrink-0 items-center gap-3 border-b border-line-soft pr-2 pl-5">
        <span class="flex size-8 items-center justify-center rounded-lg bg-primary text-lg font-bold text-white" aria-hidden="true">S</span>
        <span class="flex-1 text-xl font-bold text-ink-strong">Smartven</span>
        <button
          type="button"
          aria-label="Tutup menu"
          class="flex size-11 items-center justify-center rounded-full hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
          @click="hide"
        >
          <img :src="closeIcon" alt="" />
        </button>
      </div>

      <AppSidebar ref="sidebar" embedded class="min-h-0 flex-1" />

      <div class="shrink-0 border-t border-line-soft px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <ProfileMenu variant="drawer">
          <button
            type="button"
            class="flex min-h-11 w-full items-center gap-4 rounded-xl px-4 text-left text-base font-medium text-ink-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
            @click="showGuide"
          >
            <AppIcon name="help" class="size-6 shrink-0" />
            Panduan halaman ini
          </button>
        </ProfileMenu>
      </div>
    </div>
  </dialog>
</template>
