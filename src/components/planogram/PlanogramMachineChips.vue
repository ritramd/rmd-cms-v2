<script setup lang="ts">
// Figma mobile: the machine's temperature, its last check and last contact under the page bar (1097:58953).
import onlineIcon from '@/assets/icons/clock.svg'
import checkIcon from '@/assets/icons/line-rotate-ccw.svg'
import temperatureIcon from '@/assets/icons/thermometer.svg'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import type { PlanogramMachineMeta } from '@/types/planogram'
import { formatWibDateTime } from '@/utils/format'
import { computed } from 'vue'

const props = defineProps<{
  meta: PlanogramMachineMeta | null
}>()

const chips = computed(() => [
  { icon: temperatureIcon, text: `Suhu: ${props.meta?.temperature ?? '-'}` },
  { icon: checkIcon, text: `Cek: ${formatWibDateTime(props.meta?.last_temperature_check)}` },
  { icon: onlineIcon, text: `Online: ${formatWibDateTime(props.meta?.last_online)}` },
])
</script>

<template>
  <section aria-label="Informasi Mesin" class="bg-primary-soft px-4 py-2.5">
    <p v-if="meta && meta.name !== meta.code" class="mb-2 text-xs font-semibold break-words text-primary-hover">
      {{ meta.name }}
    </p>
    <ul class="flex flex-wrap gap-2">
      <li
        v-for="chip in chips"
        :key="chip.icon"
        class="flex items-center gap-1.5 rounded-full border border-primary/30 bg-surface px-2.5 py-1 text-xs font-semibold text-ink-strong"
      >
        <TintedIcon :src="chip.icon" color="bg-primary-hover" class="size-3.5 shrink-0" />
        {{ chip.text }}
      </li>
    </ul>
  </section>
</template>
