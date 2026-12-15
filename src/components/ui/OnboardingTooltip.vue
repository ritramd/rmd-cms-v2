<script setup lang="ts">
// Figma: Onboarding tooltip components (1097:22297, 1097:22425, 1097:36118, 1097:40400, 1097:41485, 1097:30271)
// Rendered by the product tour (components/tour/TourOverlay.vue), which adds the step count and a back button.
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    description: string
    buttonText?: string
    pointerPosition?: 'left' | 'right' | 'top' | 'bottom' | 'none'
    /** Pointer position along its edge in px (from the top for left/right, from the left for top/bottom). */
    pointerOffset?: number
    showClose?: boolean
    /** e.g. "2 dari 8", shown next to the buttons. */
    stepLabel?: string
    /** Shows a back button with this text. */
    backText?: string
  }>(),
  {
    buttonText: 'Lanjut',
    pointerPosition: 'left',
    pointerOffset: undefined,
    showClose: true,
    stepLabel: undefined,
    backText: undefined,
  },
)

const emit = defineEmits<{
  next: []
  back: []
  close: []
}>()

const verticalPointerStyle = computed(() =>
  props.pointerOffset === undefined ? undefined : { top: `${props.pointerOffset}px` },
)
const horizontalPointerStyle = computed(() =>
  props.pointerOffset === undefined ? undefined : { left: `${props.pointerOffset}px` },
)
</script>

<template>
  <div
    class="relative z-50 flex w-[313px] flex-col gap-4 rounded-[16px] bg-info-accent p-6 text-ink-black shadow-xl"
    role="dialog"
    aria-modal="true"
  >
    <!-- Pointer triangle -->
    <!-- Pointing LEFT (towards sidebar) -->
    <div
      v-if="pointerPosition === 'left'"
      class="pointer-events-none absolute -left-[14px] flex h-[30px] w-[15px] items-center justify-center overflow-visible"
      :class="pointerOffset === undefined && 'top-6'"
      :style="verticalPointerStyle"
      aria-hidden="true"
    >
      <svg width="15" height="30" viewBox="0 0 15 30" fill="none">
        <path d="M15 0L0 15L15 30V0Z" fill="var(--color-info-accent)" />
      </svg>
    </div>

    <!-- Pointing RIGHT (towards modal) -->
    <div
      v-else-if="pointerPosition === 'right'"
      class="pointer-events-none absolute -right-[14px] flex h-[30px] w-[15px] items-center justify-center overflow-visible"
      :class="pointerOffset === undefined && 'top-6'"
      :style="verticalPointerStyle"
      aria-hidden="true"
    >
      <svg width="15" height="30" viewBox="0 0 15 30" fill="none">
        <path d="M0 0L15 15L0 30V0Z" fill="var(--color-info-accent)" />
      </svg>
    </div>


    <!-- Pointing TOP (centered, pointing up towards table row) -->
    <div
      v-else-if="pointerPosition === 'top'"
      class="pointer-events-none absolute -top-[14px] flex h-[15px] w-[30px] items-center justify-center overflow-visible"
      :class="pointerOffset === undefined && 'left-1/2 -translate-x-1/2'"
      :style="horizontalPointerStyle"
      aria-hidden="true"
    >
      <svg width="30" height="15" viewBox="0 0 30 15" fill="none">
        <path d="M0 15L15 0L30 15H0Z" fill="var(--color-info-accent)" />
      </svg>
    </div>

    <!-- Pointing BOTTOM (centered, pointing down) -->
    <div
      v-else-if="pointerPosition === 'bottom'"
      class="pointer-events-none absolute -bottom-[14px] flex h-[15px] w-[30px] items-center justify-center overflow-visible"
      :class="pointerOffset === undefined && 'left-1/2 -translate-x-1/2'"
      :style="horizontalPointerStyle"
      aria-hidden="true"
    >
      <svg width="30" height="15" viewBox="0 0 30 15" fill="none">
        <path d="M0 0L15 15L30 0H0Z" fill="var(--color-info-accent)" />
      </svg>
    </div>

    <!-- Content header -->
    <div class="flex items-start justify-between gap-2">
      <h3 class="whitespace-pre-line font-sans text-[20px] font-semibold leading-tight text-ink-black">
        {{ title }}
      </h3>
      <button
        v-if="showClose"
        type="button"
        class="flex size-6 shrink-0 items-center justify-center rounded-full text-ink-black transition-colors hover:bg-ink-black/10 focus-visible:outline-2 focus-visible:outline-ink-black"
        aria-label="Tutup panduan"
        @click="emit('close')"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>

    <!-- Content description -->
    <p class="font-inter text-[16px] font-normal leading-[1.5] text-ink-black">
      {{ description }}
    </p>

    <!-- Actions -->
    <div class="flex items-center gap-2 pt-1">
      <button
        v-if="backText"
        type="button"
        class="inline-flex items-center justify-center rounded-[45px] px-3 py-2 font-inter text-[16px] font-medium text-ink-black transition-colors hover:bg-ink-black/10 focus-visible:outline-2 focus-visible:outline-ink-black"
        @click="emit('back')"
      >
        {{ backText }}
      </button>
      <button
        type="button"
        data-tour-primary
        class="inline-flex items-center justify-center rounded-[45px] bg-action px-5 py-2 font-inter text-[16px] font-medium text-white transition-colors hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-black"
        @click="emit('next')"
      >
        {{ buttonText }}
      </button>
      <span v-if="stepLabel" class="ml-auto font-inter text-sm text-ink-black">{{ stepLabel }}</span>
    </div>
  </div>
</template>
