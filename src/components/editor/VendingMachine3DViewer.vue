<script setup lang="ts">
// Figma: 5.3-D-UI Settings (Node 1097:21058)
// Interactive 3D Vending Machine Canvas powered by Three.js (SV 22 Chiller & Cardshack Vending)
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SmartvenKioskIframe from '@/components/editor/SmartvenKioskIframe.vue'
import { useVending3D } from '@/composables/useVending3D'
import {
  VENDING_3D_MODELS,
  type StickerItem,
  type StickerSide,
  type Vending3DModelType,
} from '@/types/editor3d'

const props = withDefaults(
  defineProps<{
    machineName?: string
    machineCode?: string
    accentColor?: string
    screenPrefix?: string
    screenReloadKey?: number
    modelType?: Vending3DModelType
    initialStickers?: Record<StickerSide, StickerItem | null>
  }>(),
  {
    accentColor: '#5F93EC',
    screenPrefix: 'smartven',
    screenReloadKey: 0,
    modelType: 'SV22',
  },
)

defineEmits<{
  snapshotTaken: [dataUrl: string]
}>()

const canvasMountRef = ref<HTMLElement | null>(null)
const screenOverlayRef = ref<HTMLElement | null>(null)
const kioskIframeRef = ref<InstanceType<typeof SmartvenKioskIframe> | null>(null)
const screenView = ref<'home' | 'idle'>('home')

const {
  isLoaded,
  isAutoRotating,
  isScreenInteractive,
  screenFrameMetrics,
  stickers,
  init,
  setModelType,
  applySticker,
  removeSticker,
  setScreenAccent,
  setScreenInteractive,
  focusScreen,
  resetCamera,
  resetAll,
  toggleAutoRotate,
  rotateByStep,
  zoom,
  captureSnapshot,
  dispose,
} = useVending3D()

// Mount iframe lazily once a touchscreen-equipped 3D model is active, then keep alive across model switches
const hasMountedKioskScreen = ref(false)
watch(
  () => screenFrameMetrics.value.supported,
  (supported) => {
    if (supported) {
      hasMountedKioskScreen.value = true
    }
  },
  { immediate: true },
)

const activeModelMeta = computed(() => {
  return VENDING_3D_MODELS.find((m) => m.id === props.modelType) ?? VENDING_3D_MODELS[0]
})

function toggleScreenInteraction() {
  const next = !isScreenInteractive.value
  setScreenInteractive(next)
  if (next) {
    focusScreen()
  }
}

function reloadScreen() {
  kioskIframeRef.value?.reload()
}

onMounted(async () => {
  if (canvasMountRef.value) {
    init(canvasMountRef.value, props.modelType, screenOverlayRef.value)
    if (props.accentColor && props.modelType === 'SV22') {
      setScreenAccent(props.accentColor)
    }
    if (props.initialStickers) {
      const sides: StickerSide[] = ['front', 'back', 'left', 'right']
      for (const side of sides) {
        const existing = props.initialStickers[side]
        if (existing) {
          await applySticker(side, existing.file ?? existing.url, existing.name)
        }
      }
    }
  }
})

onUnmounted(() => {
  dispose()
})

watch(
  () => props.modelType,
  (newType) => {
    setModelType(newType, newType === 'SV22' ? props.accentColor : undefined)
  },
)

watch(
  () => props.accentColor,
  (newColor) => {
    if (newColor && props.modelType === 'SV22') {
      setScreenAccent(newColor)
    }
  },
)

function stickerIdentity(item: StickerItem | null | undefined): string | null {
  if (!item) return null
  return item.file ? `file:${item.name}:${item.sizeFormatted}` : `url:${item.url}`
}

// Reconciles externally provided stickers (e.g. persisted per-machine wraps loaded
// after mount, or cleared on machine switch) with the live Three.js materials.
watch(
  () => props.initialStickers,
  async (next) => {
    if (!next) return
    const sides: StickerSide[] = ['front', 'back', 'left', 'right']
    for (const side of sides) {
      const want = next[side] ?? null
      if (stickerIdentity(want) === stickerIdentity(stickers.value[side])) continue
      if (!want) {
        if (stickers.value[side]) removeSticker(side)
        continue
      }
      try {
        await applySticker(side, want.file ?? want.url, want.name)
      } catch {
        // Keep the previous preview; the page surfaces load errors.
      }
    }
  },
  { deep: true },
)

// Expose composable methods so parent component (or sidebar) can trigger sticker uploads and snapshot
defineExpose({
  applySticker: (side: StickerSide, file: File | string, name?: string) =>
    applySticker(side, file, name),
  removeSticker: (side: StickerSide) => removeSticker(side),
  captureSnapshot: (filename?: string) => captureSnapshot(filename),
  reloadScreen,
  focusScreen,
  setModelType,
  resetAll,
  resetCamera,
  stickers,
})
</script>

<template>
  <div class="relative size-full overflow-hidden bg-gradient-to-br from-selected-bg via-canvas to-line select-none">
    <!-- WebGL + CSS3D Hybrid Canvas Mount Container -->
    <div
      ref="canvasMountRef"
      class="relative z-0 size-full cursor-grab active:cursor-grabbing"
    />

    <!-- Off-flow source container moved into CSS3DRenderer scene on init() -->
    <div class="hidden" aria-hidden="true">
      <div
        ref="screenOverlayRef"
        class="flex items-center justify-center overflow-hidden bg-ink-black"
        :style="{
          width: `${screenFrameMetrics.width}px`,
          height: `${screenFrameMetrics.height}px`,
          pointerEvents: isScreenInteractive ? 'auto' : 'none',
        }"
      >
        <SmartvenKioskIframe
          v-if="hasMountedKioskScreen"
          ref="kioskIframeRef"
          :vmcode="machineCode"
          :view="screenView"
          :prefix="screenPrefix"
          :width="screenFrameMetrics.iframeWidth"
          :reload-key="screenReloadKey"
        />
      </div>
    </div>

    <!-- Subtle Radial Background Floor Grid -->
    <div
      class="pointer-events-none absolute inset-0 z-10 opacity-40 bg-[radial-gradient(var(--color-neutral-accent)_1px,transparent_1px)] [background-size:24px_24px]"
    />

    <!-- Bottom-Left 3D Dimension Badge (positioned cleanly above Live Preview pill) -->
    <div class="pointer-events-none absolute bottom-20 left-8 z-10 flex items-center gap-2 rounded-full border border-white/60 bg-white/80 px-3.5 py-1.5 shadow-xs backdrop-blur-xs max-md:top-[124px] max-md:bottom-auto max-md:left-1/2 max-md:-translate-x-1/2 max-md:whitespace-nowrap">
      <span class="size-2 rounded-full mark-online animate-pulse" />
      <span class="text-xs font-semibold text-ink">{{ activeModelMeta.shortName }}</span>
      <span class="text-[11px] text-ink">{{ activeModelMeta.dimensionsLabel }}</span>
    </div>

    <!-- Bottom-Left Floating Live Preview Label (Figma 1097:21128) -->
    <div class="pointer-events-none absolute bottom-8 left-8 z-10 flex items-center gap-2.5 rounded-full border border-white/60 bg-white/85 px-4 py-2 shadow-xs backdrop-blur-sm max-md:hidden">
      <span class="relative flex size-2.5">
        <span class="absolute inline-flex size-full animate-ping rounded-full bg-action opacity-75" />
        <span class="relative inline-flex size-2.5 rounded-full bg-action" />
      </span>
      <div class="text-xs">
        <span class="font-medium text-ink">Live 3D Preview: </span>
        <span class="font-bold text-ink-black">{{ machineName || '-' }}<template v-if="machineCode"> ({{ machineCode }})</template></span>
      </div>
    </div>

    <!-- Center-Bottom Floating 3D Navigation & Kiosk Screen Controls (Figma 1097:21135 & 1097:21140) -->
    <div class="pointer-events-none absolute bottom-8 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center gap-2 max-md:bottom-[max(1rem,env(safe-area-inset-bottom))]">
      <!-- Kiosk Live Screen Controls -->
      <div
        v-if="screenFrameMetrics.supported"
        class="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/70 bg-white/90 px-2 py-1 shadow-md backdrop-blur-md transition hover:bg-white"
      >
        <!-- Kiosk Screen Route Switcher (Utama / Idle) -->
        <div class="flex items-center rounded-full bg-canvas p-0.5">
          <button
            type="button"
            class="rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer max-md:min-h-11 max-md:min-w-11"
            :class="screenView === 'home' ? 'bg-white text-ink-black shadow-xs' : 'text-ink hover:text-ink-black'"
            @click="screenView = 'home'"
          >
            Utama
          </button>
          <button
            type="button"
            class="rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer max-md:min-h-11 max-md:min-w-11"
            :class="screenView === 'idle' ? 'bg-white text-ink-black shadow-xs' : 'text-ink hover:text-ink-black'"
            @click="screenView = 'idle'"
          >
            Idle
          </button>
        </div>

        <div class="h-3.5 w-px bg-line" />

        <!-- Focus & Enable Direct Touch Interaction on 3D Kiosk Screen -->
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap max-md:min-h-11"
          :class="
            isScreenInteractive
              ? 'bg-action text-white shadow-xs'
              : 'text-ink hover:bg-canvas'
          "
          :title="isScreenInteractive ? 'Nonaktifkan interaksi layar & kembali orbit 3D' : 'Fokus & sentuh langsung layar kiosk 3D'"
          @click="toggleScreenInteraction"
        >
          <AppIcon name="smartphone" class="size-3.5" />
          <span>{{ isScreenInteractive ? 'Mode Sentuh' : 'Sentuh Layar' }}</span>
        </button>

        <!-- Reload Kiosk UI -->
        <button
          type="button"
          class="inline-flex size-7 max-md:size-11 items-center justify-center rounded-full text-ink hover:bg-canvas transition cursor-pointer"
          title="Muat Ulang Layar Kiosk"
          @click="reloadScreen"
        >
          <AppIcon name="restart" class="size-3.5" />
        </button>
      </div>

      <!-- 3D Camera Orbit & Turntable Controls -->
      <div class="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/70 bg-white/90 p-1.5 shadow-lg backdrop-blur-md transition hover:bg-white">
        <!-- Step Rotate Left 45° -->
        <button
          type="button"
          class="inline-flex size-9 max-md:size-11 items-center justify-center rounded-full text-ink hover:bg-canvas transition cursor-pointer"
          title="Putar Kiri 45°"
          @click="rotateByStep(Math.PI / 4)"
        >
          <span class="text-sm font-bold">↶</span>
        </button>

        <!-- Auto Rotate / Turntable 360° Toggle -->
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer max-md:min-h-11"
          :class="
            isAutoRotating
              ? 'bg-action text-white shadow-xs'
              : 'text-ink hover:bg-canvas'
          "
          title="Putar Otomatis (360°)"
          @click="toggleAutoRotate()"
        >
          <AppIcon name="line-rotate-ccw" class="size-3.5" />
          <span>{{ isAutoRotating ? 'Berputar' : 'Auto 360°' }}</span>
        </button>

        <!-- Step Rotate Right 45° -->
        <button
          type="button"
          class="inline-flex size-9 max-md:size-11 items-center justify-center rounded-full text-ink hover:bg-canvas transition cursor-pointer"
          title="Putar Kanan 45°"
          @click="rotateByStep(-Math.PI / 4)"
        >
          <span class="text-sm font-bold">↷</span>
        </button>

        <div class="h-4 w-px bg-line" />

        <!-- Reset Camera Angle -->
        <button
          type="button"
          class="inline-flex size-9 max-md:size-11 items-center justify-center rounded-full text-ink hover:bg-canvas transition cursor-pointer"
          title="Reset Sudut Pandang"
          @click="resetCamera"
        >
          <AppIcon name="restart" class="size-4" />
        </button>
      </div>
    </div>

    <!-- Bottom-Right Floating Zoom Controls (Figma 1097:21123) -->
    <div class="absolute bottom-8 right-8 z-10 flex flex-col gap-2 max-md:right-4 max-md:bottom-36">
      <!-- Zoom In Button -->
      <button
        type="button"
        class="flex size-10 max-md:size-11 items-center justify-center rounded-full border border-line bg-white shadow-md text-ink hover:bg-surface-muted transition cursor-pointer"
        title="Perbesar"
        @click="zoom(-0.4)"
      >
        <AppIcon name="zoom-in" class="size-4" />
      </button>

      <!-- Zoom Out Button -->
      <button
        type="button"
        class="flex size-10 max-md:size-11 items-center justify-center rounded-full border border-line bg-white shadow-md text-ink hover:bg-surface-muted transition cursor-pointer"
        title="Perkecil"
        @click="zoom(0.4)"
      >
        <AppIcon name="zoom-out" class="size-4" />
      </button>

      <!-- Center Reset View Button -->
      <button
        type="button"
        class="flex size-10 max-md:size-11 items-center justify-center rounded-full border border-line bg-white shadow-md text-ink hover:bg-surface-muted transition cursor-pointer"
        title="Sudut Depan / Default"
        @click="resetCamera"
      >
        <AppIcon name="devices" class="size-4" />
      </button>
    </div>

    <!-- Initial Loading Spinner -->
    <div
      v-if="!isLoaded"
      class="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/70 backdrop-blur-xs"
    >
      <div class="size-10 animate-spin rounded-full border-3 border-selected-accent border-t-transparent" />
      <p class="mt-3 text-xs font-semibold text-ink">
        Memuat Model 3D {{ activeModelMeta.shortName }}...
      </p>
    </div>
  </div>
</template>
