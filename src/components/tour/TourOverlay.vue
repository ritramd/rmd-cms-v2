<script setup lang="ts">
// Product tour overlay: dims the screen, highlights the step's element and anchors the onboarding
// tooltip (Figma 1097:22297 style) next to it. Mounted once in App.vue so walkthroughs survive navigation.
// It is a modal <dialog> because the app's modals are too (AppModal): only a dialog opened after them sits
// above them in the browser's top layer, and everything outside the top dialog is inert.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import OnboardingTooltip from '@/components/ui/OnboardingTooltip.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import { findTourTarget, useTour } from '@/composables/useTour'
import type { TourPlacement, TourStep } from '@/types/tour'

/** Space around the highlighted element. */
const PAD = 6
/** Distance from the highlight to the tooltip (the pointer sits in it). */
const GAP = 20
/** Closest the tooltip comes to the viewport edge. */
const MARGIN = 12
/** The pointer triangle is 30px long along its edge. */
const POINTER = 30

const route = useRoute()
const tour = useTour()
const { isMobile } = useBreakpoint()

const dialogRef = ref<HTMLDialogElement | null>(null)
const tooltipRef = ref<HTMLElement | null>(null)
const targetRect = ref<DOMRect | null>(null)
const tooltipSize = ref({ width: 313, height: 220 })
/** The visible area without scrollbars (innerWidth would let the tooltip slide under the page scrollbar). */
const visibleViewport = () => ({
  width: document.documentElement.clientWidth,
  height: document.documentElement.clientHeight,
})
const viewport = ref(visibleViewport())

/**
 * The step on screen. While the next one is prepared (navigation, a modal opening) the previous one
 * stays, its tooltip hidden: the page stays dimmed and blocked, and the highlight slides over.
 */
const step = shallowRef<TourStep | null>(null)
const shownIndex = ref(0)
const preparing = computed(() => Boolean(step.value) && !tour.currentStep.value)
const total = computed(() => tour.active.value?.steps.length ?? 0)
const isLast = computed(() => shownIndex.value >= total.value - 1)

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

function fits(placement: TourPlacement, rect: DOMRect): boolean {
  const { width: w, height: h } = tooltipSize.value
  const { width: vw, height: vh } = viewport.value
  switch (placement) {
    case 'right':
      return rect.right + PAD + GAP + w <= vw - MARGIN
    case 'left':
      return rect.left - PAD - GAP - w >= MARGIN
    case 'bottom':
      return rect.bottom + PAD + GAP + h <= vh - MARGIN
    case 'top':
      return rect.top - PAD - GAP - h >= MARGIN
  }
}

const layout = computed(() => {
  const { width: w, height: h } = tooltipSize.value
  const { width: vw, height: vh } = viewport.value
  const rect = targetRect.value
  if (!rect) {
    return { left: (vw - w) / 2, top: (vh - h) / 2, pointer: 'none' as const, offset: undefined }
  }
  const preferred = step.value?.placement ?? 'bottom'
  const placement = ([preferred, 'bottom', 'top', 'right', 'left'] as TourPlacement[]).find((p) => fits(p, rect))
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2

  if (placement === 'right' || placement === 'left') {
    const top = clamp(centerY - 39, MARGIN, vh - h - MARGIN)
    return {
      left: placement === 'right' ? rect.right + PAD + GAP : rect.left - PAD - GAP - w,
      top,
      // The tooltip points back at the element: sitting on its right means pointing left.
      pointer: placement === 'right' ? ('left' as const) : ('right' as const),
      offset: clamp(centerY - top - POINTER / 2, 16, h - POINTER - 16),
    }
  }
  if (placement === 'bottom' || placement === 'top') {
    const left = clamp(centerX - w / 2, MARGIN, vw - w - MARGIN)
    return {
      left,
      top: placement === 'bottom' ? rect.bottom + PAD + GAP : rect.top - PAD - GAP - h,
      pointer: placement === 'bottom' ? ('top' as const) : ('bottom' as const),
      offset: clamp(centerX - left - POINTER / 2, 16, w - POINTER - 16),
    }
  }
  // Element too big for any side (e.g. a long table or a wide modal): keep the tooltip on screen, no pointer.
  return {
    left: clamp(centerX - w / 2, MARGIN, vw - w - MARGIN),
    top: vh - h - MARGIN * 2,
    pointer: 'none' as const,
    offset: undefined,
  }
})

const highlightStyle = computed(() => {
  const rect = targetRect.value
  if (!rect) return undefined
  return {
    left: `${rect.left - PAD}px`,
    top: `${rect.top - PAD}px`,
    width: `${rect.width + PAD * 2}px`,
    height: `${rect.height + PAD * 2}px`,
  }
})

let frame = 0
function measure() {
  // While the next step is prepared its element may not exist yet: keep the highlight where it is.
  if (preparing.value) return
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    viewport.value = visibleViewport()
    const target = step.value?.target ? findTourTarget(step.value.target) : null
    targetRect.value = target?.getBoundingClientRect() ?? null
    const box = tooltipRef.value?.getBoundingClientRect()
    if (box) tooltipSize.value = { width: box.width, height: box.height }
  })
}

/** (Re)opens the dialog so it sits above any modal the step's action just opened. */
function raiseDialog() {
  const dialog = dialogRef.value
  if (!dialog) return
  if (dialog.open) dialog.close()
  dialog.showModal()
}

async function showStep() {
  if (!step.value) return
  const target = step.value.target ? findTourTarget(step.value.target) : null
  if (target) {
    // Tall elements (tables) start at the top so their header shows; others are centered.
    const tall = target.getBoundingClientRect().height > window.innerHeight * 0.6
    target.scrollIntoView({ block: tall ? 'start' : 'center', inline: 'nearest' })
  }
  raiseDialog()
  await nextTick()
  measure()
  tooltipRef.value?.querySelector<HTMLElement>('[data-tour-primary]')?.focus({ preventScroll: true })
}

// Also watches `active`: a tour can end (Escape, navigation) while its next step is still being prepared.
watch(
  () => [tour.currentStep.value, tour.active.value] as const,
  ([next]) => {
    if (next) {
      step.value = next
      shownIndex.value = tour.stepIndex.value
      void showStep()
    } else if (!tour.active.value) {
      step.value = null
      if (dialogRef.value?.open) dialogRef.value.close()
    }
  },
  { flush: 'post' },
)

/** Escape on a modal dialog: close the tour when it may be closed, never the dialog by itself. */
function onCancel(event: Event) {
  event.preventDefault()
  tour.skip()
}

/** The browser may force-close a dialog (e.g. Escape pressed twice); keep a running step on screen. */
function onClose() {
  // raiseDialog's own close() lands here too, after it reopened the dialog: nothing to do then.
  if (step.value && dialogRef.value && !dialogRef.value.open) dialogRef.value.showModal()
}

function onKeydown(event: KeyboardEvent) {
  if (!step.value) return
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    tour.next()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    tour.back()
  } else if (event.key === 'Tab') {
    // Keep focus on the tooltip's buttons.
    const focusable = [...(tooltipRef.value?.querySelectorAll<HTMLElement>('button') ?? [])]
    if (!focusable.length) return
    const index = focusable.indexOf(document.activeElement as HTMLElement)
    const nextIndex = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length
    event.preventDefault()
    focusable[nextIndex].focus()
  }
}

// Every navigation (including the first route, which resolves after App mounts): end a tour the user
// left, then maybe start the new page's tour. Routes sharing a path pattern differ by name.
watch(
  () => [route.path, route.name],
  () => tour.onRouteChange(route.path, String(route.name ?? ''), Boolean(route.meta.public)),
)

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', measure, { capture: true, passive: true })
  document.addEventListener('keydown', onKeydown)
  resizeObserver = new ResizeObserver(measure)
})

watch(tooltipRef, (el, old) => {
  if (old) resizeObserver?.unobserve(old)
  if (el) resizeObserver?.observe(el)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
  window.removeEventListener('scroll', measure, { capture: true })
  document.removeEventListener('keydown', onKeydown)
  resizeObserver?.disconnect()
  cancelAnimationFrame(frame)
})
</script>

<template>
  <dialog
    ref="dialogRef"
    class="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-transparent focus:outline-none"
    aria-label="Panduan"
    @cancel="onCancel"
    @close="onClose"
  >
    <template v-if="step">
      <!-- Blocks the page while the tour runs; dims it when no element is highlighted. -->
      <div class="absolute inset-0" :class="!highlightStyle && 'bg-[rgb(15_23_42/0.55)]'" />
      <div
        v-if="highlightStyle"
        class="pointer-events-none absolute rounded-xl shadow-[0_0_0_9999px_rgb(15_23_42/0.55)] ring-2 ring-info-accent transition-all duration-200"
        :style="highlightStyle"
      />
      <div
        ref="tooltipRef"
        class="absolute transition-[left,top] duration-200"
        :class="preparing && 'invisible'"
        aria-live="polite"
        :style="{ left: `${layout.left}px`, top: `${layout.top}px` }"
      >
        <OnboardingTooltip
          :key="`${tour.active.value?.key}-${shownIndex}`"
          :title="step.title"
          :description="(isMobile && step.phoneDescription) || step.description"
          :button-text="isLast ? 'Selesai' : 'Lanjut'"
          :back-text="shownIndex > 0 ? 'Kembali' : undefined"
          :step-label="total > 1 ? `${shownIndex + 1} dari ${total}` : undefined"
          :show-close="!tour.active.value?.mandatory"
          :pointer-position="layout.pointer"
          :pointer-offset="layout.offset"
          @next="tour.next"
          @back="tour.back"
          @close="tour.skip"
        />
      </div>
    </template>
  </dialog>
</template>
