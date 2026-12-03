<script setup lang="ts">
// Figma: 5.10-D-Physics UI Preview (1097:21468, 1097:21531) — embedded live Smartven kiosk UI.
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SmartvenKioskIframe from '@/components/editor/SmartvenKioskIframe.vue'
import { KIOSK_UI_URL } from '@/config/env'
import type { PhysicalConfig, UiEditorConfig } from '@/types/editor'

withDefaults(
  defineProps<{
    config: UiEditorConfig
    physicalConfig?: PhysicalConfig
    machineName?: string
    machineCode?: string
    scale?: number
  }>(),
  {
    scale: 1,
    machineName: 'SmartVen Alpha',
    machineCode: 'VMENIG010',
  },
)

const screenView = ref<'home' | 'idle'>('home')
const iframeRef = ref<InstanceType<typeof SmartvenKioskIframe> | null>(null)

function handleReload() {
  iframeRef.value?.reload()
}
</script>

<template>
  <div
    class="relative flex flex-col items-center transition-transform duration-200 select-none shrink-0"
    :style="{ transform: `scale(${scale})`, transformOrigin: 'center center' }"
  >
    <!-- Machine Outer Frame (Figma: Machine Body 1097:21531) -->
    <div
      class="relative flex w-[340px] flex-col justify-between overflow-hidden rounded-[32px] border-[8px] border-[#f3f4f8] bg-white shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.18)]"
    >
      <!-- Top Kiosk Bezel Bar with View Switcher & Refresh -->
      <div class="relative z-10 flex h-[32px] shrink-0 items-center justify-between bg-black px-3.5 text-[10px] text-white/75">
        <div class="flex items-center gap-1.5">
          <span class="size-1.5 rounded-full bg-emerald-400" />
          <div class="flex items-center rounded-full bg-white/10 p-0.5">
            <button
              type="button"
              class="rounded-full px-2 py-0.5 text-[9px] font-semibold transition cursor-pointer"
              :class="screenView === 'home' ? 'bg-primary text-white' : 'text-white/65 hover:text-white'"
              @click="screenView = 'home'"
            >
              Utama
            </button>
            <button
              type="button"
              class="rounded-full px-2 py-0.5 text-[9px] font-semibold transition cursor-pointer"
              :class="screenView === 'idle' ? 'bg-primary text-white' : 'text-white/65 hover:text-white'"
              @click="screenView = 'idle'"
            >
              Idle
            </button>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white transition cursor-pointer"
            title="Muat ulang tampilan UI"
            @click="handleReload"
          >
            <AppIcon name="restart" class="size-3" />
          </button>
          <a
            :href="iframeRef?.iframeSrc ?? `${KIOSK_UI_URL}/?vmcode=${encodeURIComponent(machineCode || 'VMTEST')}`"
            target="_blank"
            rel="noopener noreferrer"
            class="font-mono text-[9px] tracking-tight text-white/60 hover:text-white transition"
            title="Buka di tab baru"
          >
            {{ KIOSK_UI_URL.replace(/^https?:\/\//, '') }} ↗
          </a>
        </div>
      </div>

      <!-- Embedded Live Smartven Kiosk UI (1080x1920 scaled cleanly to 324x576) -->
      <SmartvenKioskIframe
        ref="iframeRef"
        :vmcode="machineCode"
        :view="screenView"
        :prefix="config.templateUrl"
        :width="324"
      />

      <!-- Dispenser Area at bottom of kiosk (Figma: Dispenser Area 1097:21531) -->
      <div class="relative z-10 flex h-[48px] shrink-0 items-center justify-center border-t-4 border-[#e3e8ee] bg-[#f3f4f8] px-4">
        <div class="flex h-[32px] w-[216px] items-center justify-center rounded-[14px] border-b border-white/40 bg-[#cbd5e1] shadow-inner">
          <span class="text-[9px] font-bold tracking-widest text-slate-500 uppercase">
            {{ physicalConfig?.machineType === 'TCN49' ? 'Dispenser TCN-49' : 'Dispenser Unit' }}
          </span>
        </div>
      </div>
    </div>

    <!-- Floating Shadow below machine -->
    <div class="h-6 w-[260px] rounded-full bg-black/15 blur-lg -mt-3" />
  </div>
</template>
