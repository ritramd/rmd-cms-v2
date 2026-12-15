<script setup lang="ts">
// Embedded live Smartven kiosk display (ui-demo.smartven.id, native 1080x1920 portrait viewport).
import { computed, onUnmounted, ref, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { KIOSK_UI_URL } from '@/config/env'

const NATIVE_WIDTH = 1080
const NATIVE_HEIGHT = 1920
const VALID_PREFIXES = ['smartven', 'cimb', 'offline_ppob', 'free_kors'] as const
const VMCODE_PATTERN = /^[A-Z0-9_-]{3,24}$/

const props = withDefaults(
  defineProps<{
    /** Vending machine code passed via `?vmcode=` query param. */
    vmcode?: string
    /** Display viewport width in CSS pixels; defaults to fixed 1080x1920 native frame. */
    width?: number
    /** Kiosk screen route to display: main storefront or full-screen idle ads. */
    view?: 'home' | 'idle'
    /** Optional template/prefixUrl from config; non-matching strings safely fall back to 'smartven'. */
    prefix?: string
    /** External bump counter to force-reload the iframe. */
    reloadKey?: number
  }>(),
  {
    vmcode: 'VMTEST',
    width: NATIVE_WIDTH,
    view: 'home',
    prefix: 'smartven',
    reloadKey: 0,
  },
)

const loading = ref(true)
const timedOut = ref(false)
const localReload = ref(0)
let loadTimer: ReturnType<typeof setTimeout> | null = null

const normalizedVmCode = computed(() => {
  const candidate = (props.vmcode || '').trim().toUpperCase()
  return VMCODE_PATTERN.test(candidate) ? candidate : 'VMTEST'
})

const normalizedPrefix = computed(() => {
  const candidate = (props.prefix || '').trim().toLowerCase()
  return (VALID_PREFIXES as readonly string[]).includes(candidate) ? candidate : 'smartven'
})

const iframeSrc = computed(() => {
  const encodedVm = encodeURIComponent(normalizedVmCode.value)
  if (props.view === 'idle') {
    return `${KIOSK_UI_URL}/?embed=1&vmcode=${encodedVm}#/idle/${normalizedPrefix.value}`
  }
  return `${KIOSK_UI_URL}/?vmcode=${encodedVm}`
})

const iframeKey = computed(() => {
  return `${props.reloadKey}:${localReload.value}`
})

const viewportHeight = computed(() => {
  return Math.round((props.width * NATIVE_HEIGHT) / NATIVE_WIDTH)
})

const embedScale = computed(() => {
  return props.width / NATIVE_WIDTH
})

function clearLoadTimer() {
  if (loadTimer !== null) {
    clearTimeout(loadTimer)
    loadTimer = null
  }
}

function startLoadWatch() {
  clearLoadTimer()
  loading.value = true
  timedOut.value = false
  loadTimer = setTimeout(() => {
    if (loading.value) {
      timedOut.value = true
    }
  }, 12000)
}

function handleLoad() {
  clearLoadTimer()
  loading.value = false
  timedOut.value = false
}

function reload() {
  localReload.value += 1
  startLoadWatch()
}

watch(
  () => [iframeSrc.value, props.reloadKey],
  () => {
    startLoadWatch()
  },
  { immediate: true },
)

onUnmounted(() => {
  clearLoadTimer()
})

defineExpose({ reload, iframeSrc })
</script>

<template>
  <div
    class="relative overflow-hidden bg-white select-none"
    :style="{ width: `${width}px`, height: `${viewportHeight}px` }"
  >
    <iframe
      :key="iframeKey"
      :src="iframeSrc"
      :width="NATIVE_WIDTH"
      :height="NATIVE_HEIGHT"
      title="Smartven Kiosk Live UI"
      class="block border-0 origin-top-left bg-white"
      :style="{
        width: `${NATIVE_WIDTH}px`,
        height: `${NATIVE_HEIGHT}px`,
        transform: embedScale === 1 ? undefined : `scale(${embedScale})`,
      }"
      allow="autoplay; fullscreen"
      @load="handleLoad"
    />

    <!-- Loading Overlay -->
    <div
      v-if="loading"
      class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-surface/90 p-5 text-center backdrop-blur-xs"
    >
      <div class="size-8 animate-spin rounded-full border-3 border-selected-accent border-t-transparent" />
      <div class="space-y-1">
        <p class="text-xs font-bold text-ink">
          Memuat Tampilan Smartven UI...
        </p>
        <p class="text-[11px] text-ink">
          {{ KIOSK_UI_URL.replace(/^https?:\/\//, '') }}
        </p>
      </div>

      <div v-if="timedOut" class="mt-2 flex flex-col items-center gap-2">
        <p class="text-[11px] text-warning-text">
          Koneksi membutuhkan waktu lebih lama dari biasanya.
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-action px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-action-hover active:bg-action-pressed cursor-pointer"
            @click="reload"
          >
            <AppIcon name="restart" class="size-3.5" />
            <span>Muat Ulang</span>
          </button>
          <a
            :href="iframeSrc"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-surface-muted transition"
          >
            <span>Buka Tab Baru</span>
          </a>
        </div>
      </div>
    </div>
  </div>
</template>
