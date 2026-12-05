<script setup lang="ts">
// Figma: 5.10-D-Physics UI Preview (1097:21468, 1097:21531) — embedded live Smartven kiosk UI.
import SmartvenKioskIframe from '@/components/editor/SmartvenKioskIframe.vue'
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
</script>

<template>
  <div
    class="relative flex flex-col items-center transition-transform duration-200 select-none shrink-0"
    :style="{ transform: `scale(${scale})`, transformOrigin: 'center center' }"
  >
    <!-- Machine Outer Frame (Figma: Machine Body 1097:21531) -->
    <div
      class="relative flex w-[340px] flex-col overflow-hidden rounded-[32px] border-[8px] border-[#f3f4f8] bg-white shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.18)]"
    >
      <!-- Embedded Live Smartven Kiosk UI (1080x1920 scaled cleanly to 324x576) -->
      <SmartvenKioskIframe
        :vmcode="machineCode"
        :prefix="config.prefixUrl"
        :width="324"
      />
    </div>

    <!-- Floating Shadow below machine -->
    <div class="h-6 w-[260px] rounded-full bg-black/15 blur-lg -mt-3" />
  </div>
</template>
