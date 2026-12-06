<script setup lang="ts">
// Product tour overlay: dims the page, highlights the step's element and anchors the onboarding
// tooltip (Figma 1097:22297 style) next to it. Mounted once per page by DashboardLayout.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import OnboardingTooltip from '@/components/ui/OnboardingTooltip.vue'
import { findTourTarget, useTour } from '@/composables/useTour'
import { useOnboarding } from '@/composables/useOnboarding'
import type { TourPlacement } from '@/types/tour'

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
const { currentStep: flashsaleOnboardingStep } = useOnboarding()

const tooltipRef = ref<HTMLElement | null>(null)
const targetRect = ref<DOMRect | null>(null)
const tooltipSize = ref({ width: 313, height: 220 })
const viewport = ref({ width: window.innerWidth, height: window.innerHeight })

const step = computed(() => tour.currentStep.value)
const total = computed(() => tour.active.value?.steps.length ?? 0)
const isLast = computed(() => tour.stepIndex.value >= total.value - 1)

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
  // Element too big for any side (e.g. a long table): keep the tooltip inside the screen, no pointer.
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
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    viewport.value = { width: window.innerWidth, height: window.innerHeight }
    const target = step.value?.target ? findTourTarget(step.value.target) : null
    targetRect.value = target?.getBoundingClientRect() ?? null
    const box = tooltipRef.value?.getBoundingClientRect()
    if (box) tooltipSize.value = { width: box.width, height: box.height }
  })
}

async function showStep() {
  if (!step.value) return
  const target = step.value.target ? findTourTarget(step.value.target) : null
  if (target) {
    // Tall elements (tables) start at the top so their header shows; others are centered.
    const tall = target.getBoundingClientRect().height > window.innerHeight * 0.6
    target.scrollIntoView({ block: tall ? 'start' : 'center', inline: 'nearest' })
  }
  await nextTick()
  measure()
  tooltipRef.value?.querySelector<HTMLElement>('[data-tour-primary]')?.focus({ preventScroll: true })
}

watch([tour.active, tour.stepIndex], () => void showStep(), { flush: 'post' })

function onKeydown(event: KeyboardEvent) {
  if (!tour.active.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    tour.skip()
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    tour.next()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    tour.back()
  } else if (event.key === 'Tab') {
    // Keep focus inside the tooltip while the page behind it is blocked.
    const focusable = [...(tooltipRef.value?.querySelectorAll<HTMLElement>('button') ?? [])]
    if (!focusable.length) return
    const index = focusable.indexOf(document.activeElement as HTMLElement)
    const nextIndex = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length
    event.preventDefault()
    focusable[nextIndex].focus()
  }
}

function autoStart() {
  // The Flashsale onboarding (useOnboarding) runs its own tooltips; don't stack a tour on top.
  if (flashsaleOnboardingStep.value) return
  void tour.autoStart(String(route.name ?? ''))
}

// Different routes can share a page component (e.g. Vending Sales and Vending Sales Digital).
watch(() => route.name, autoStart)

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  window.addEventListener('resize', measure)
  window.addEventListener('scroll', measure, { capture: true, passive: true })
  document.addEventListener('keydown', onKeydown)
  resizeObserver = new ResizeObserver(measure)
  autoStart()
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
  // Leaving the page drops its tour unfinished; the menu tour restarts on the next page if unfinished.
  tour.cancel()
})
</script>

<template>
  <Teleport to="body">
    <div v-if="step" class="fixed inset-0 z-[100]" aria-live="polite">
      <!-- Blocks the page while the tour runs; dims it when no element is highlighted. -->
      <div class="absolute inset-0" :class="!highlightStyle && 'bg-[rgb(15_23_42/0.55)]'" />
      <div
        v-if="highlightStyle"
        class="pointer-events-none absolute rounded-xl shadow-[0_0_0_9999px_rgb(15_23_42/0.55)] ring-2 ring-white/80 transition-all duration-200"
        :style="highlightStyle"
      />
      <div
        ref="tooltipRef"
        class="absolute transition-[left,top] duration-200"
        :style="{ left: `${layout.left}px`, top: `${layout.top}px` }"
      >
        <OnboardingTooltip
          :key="`${tour.active.value?.key}-${tour.stepIndex.value}`"
          :title="step.title"
          :description="step.description"
          :button-text="isLast ? 'Selesai' : 'Lanjut'"
          :back-text="tour.stepIndex.value > 0 ? 'Kembali' : undefined"
          :step-label="total > 1 ? `${tour.stepIndex.value + 1} dari ${total}` : undefined"
          :show-close="!tour.active.value?.mandatory"
          :pointer-position="layout.pointer"
          :pointer-offset="layout.offset"
          @next="tour.next"
          @back="tour.back"
          @close="tour.skip"
        />
      </div>
    </div>
  </Teleport>
</template>
