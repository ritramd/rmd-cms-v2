<script setup lang="ts">
// Modal shell from the product form design (1097:23067): white panel, 24px bold title, close (X).
// Below md it's a bottom sheet (mobile 1097:57955): full width, grab bar, at most 90% of the screen.
// Native <dialog>: focus stays inside, Escape and backdrop clicks close it (unless `busy`).
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import closeIcon from '@/assets/form/close.svg'
import { useBreakpoint } from '@/composables/useBreakpoint'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    /** Width class for the panel. */
    width?: string
    /** While true (e.g. saving) the modal can't be dismissed. */
    busy?: boolean
    /** Phones: always the full sheet height, for long forms. */
    tall?: boolean
  }>(),
  { width: 'w-[900px]' },
)

const emit = defineEmits<{
  close: []
}>()

const { isMobile } = useBreakpoint()
const dialog = ref<HTMLDialogElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const titleId = useId()

function requestClose() {
  if (!props.busy) emit('close')
}

// Clicks on the ::backdrop land on the <dialog> element itself; the panel carries all padding. So does the click
// that ends a drag begun inside the panel (selecting text in a field): only a press on the backdrop counts.
let pressedBackdrop = false
function onDialogPointerDown(event: PointerEvent) {
  pressedBackdrop = event.target === dialog.value
}
function onDialogClick(event: MouseEvent) {
  if (event.target === dialog.value && pressedBackdrop) requestClose()
}

function onDialogCancel(event: Event) {
  // If the cancel event originated from a child element (e.g. an <input type="file"> when canceling the native OS file picker),
  // stop propagation and prevent default so the modal dialog remains open.
  if (event.target !== dialog.value) {
    event.stopPropagation()
    event.preventDefault()
    return
  }
  event.preventDefault()
  requestClose()
}

async function sync(open: boolean) {
  if (open && !dialog.value?.open) {
    dialog.value?.showModal()
    await nextTick()
    // On phones a focused input opens the keyboard over the sheet, so that's left to the user.
    const target =
      panel.value?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel.value?.querySelector<HTMLElement>(isMobile.value ? 'button' : 'input, select, textarea')
    target?.focus()
  } else if (!open && dialog.value?.open) {
    dialog.value.close()
  }
}

watch(() => props.open, sync)
// Mounted only while open (v-if): closing gives the focus back, just removing it doesn't.
onBeforeUnmount(() => dialog.value?.open && dialog.value.close())
onMounted(() => {
  // Capture-phase listener to catch bubbling cancel events from file inputs before they can close the dialog
  dialog.value?.addEventListener(
    'cancel',
    (event) => {
      if (event.target !== dialog.value) {
        event.stopPropagation()
        event.preventDefault()
      }
    },
    true,
  )
  void sync(props.open)
})
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] overflow-visible rounded-2xl bg-transparent p-0 backdrop:bg-black/60 focus:outline-none max-md:mx-0 max-md:mb-0 max-md:max-h-none max-md:w-full max-md:max-w-none"
    :class="width"
    :aria-labelledby="titleId"
    @pointerdown="onDialogPointerDown"
    @click="onDialogClick"
    @cancel="onDialogCancel"
  >
    <div
      class="relative flex max-h-[calc(100vh-2.5rem)] flex-col max-md:max-h-[90dvh] max-md:motion-safe:transition-transform max-md:motion-safe:duration-200 max-md:ease-out max-md:starting:translate-y-full"
    >
      <slot name="outside" />
      <div
        ref="panel"
        class="relative flex max-h-[calc(100vh-2.5rem)] flex-col rounded-2xl bg-surface shadow-2xl overflow-hidden max-md:max-h-[90dvh] max-md:rounded-t-3xl max-md:rounded-b-none max-md:pt-2"
        :class="tall && 'max-md:h-[90dvh]'"
        @cancel.stop
      >
        <span class="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-line md:hidden" aria-hidden="true" />
        <div class="flex shrink-0 items-center justify-between gap-2 border-b border-surface-muted/60 px-4 py-2 md:px-6 md:py-4">
          <h2 :id="titleId" class="flex-1 text-lg font-bold text-ink-black md:text-2xl/[32px]">{{ title }}</h2>
          <button
            type="button"
            aria-label="Tutup"
            class="flex shrink-0 items-center justify-center rounded-lg p-1 max-md:-mr-2 max-md:size-11 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-action-hover disabled:opacity-50 cursor-pointer transition-colors"
            :disabled="busy"
            @click="requestClose"
          >
            <img :src="closeIcon" alt="" />
          </button>
        </div>
        <div
          class="flex-1 overflow-y-auto max-md:overscroll-contain [--modal-pb:1.25rem] px-4 pt-5 pb-(--modal-pb) md:px-6 max-md:[--modal-pb:max(1.25rem,env(safe-area-inset-bottom))]"
        >
          <slot />
        </div>
      </div>
    </div>
  </dialog>
</template>
