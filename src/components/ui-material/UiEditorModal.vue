<script setup lang="ts">
// Figma: 5.11-D-UI Editor overlay (1097:17962) — embedded live Smartven kiosk UI (ui-demo.smartven.id).
import { ref, watch } from 'vue'
import SmartvenKioskIframe from '@/components/editor/SmartvenKioskIframe.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import { KIOSK_UI_URL } from '@/config/env'
import type { Advertisement } from '@/types/advertisement'
import type { KelolaVendingMachine } from '@/types/kelolaVending'

const props = defineProps<{
  open: boolean
  advertisements?: Advertisement[]
  machines: KelolaVendingMachine[]
}>()

defineEmits<{
  close: []
}>()

const selectedMachineCode = ref(props.machines[0]?.code ?? '')
const screenView = ref<'home' | 'idle'>('home')
const fullSize = ref(false)
const iframeRef = ref<InstanceType<typeof SmartvenKioskIframe> | null>(null)

watch(
  () => props.machines,
  (list) => {
    if (list.length > 0 && !list.some((m) => m.code === selectedMachineCode.value)) {
      selectedMachineCode.value = list[0].code
    }
  },
  { immediate: true },
)

function handleReload() {
  iframeRef.value?.reload()
}
</script>

<template>
  <AppModal
    :open="open"
    title="UI Editor Screen Layout"
    :width="fullSize ? 'w-[1180px]' : 'w-[960px]'"
    @close="$emit('close')"
  >
    <div class="space-y-5">
      <!-- Machine Selection & Embed Controls Toolbar -->
      <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-canvas p-4">
        <div class="flex flex-wrap items-center gap-3">
          <label class="text-xs font-bold uppercase text-ink">Pilih Mesin Vending:</label>
          <div class="relative min-w-[240px]">
            <select
              v-model="selectedMachineCode"
              class="w-full appearance-none rounded-xl border border-control-border bg-surface py-2 pr-9 pl-3 text-xs font-semibold text-ink outline-none transition focus:border-action-hover"
            >
              <option v-for="m in machines" :key="m.code" :value="m.code">
                {{ m.code }} - {{ m.name }}
              </option>
            </select>
            <span class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-ink">
              <AppIcon name="line-chevron-down" class="size-3.5" />
            </span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <!-- Screen Mode Switcher (Home vs Idle) -->
          <div class="inline-flex items-center rounded-xl border border-line bg-surface p-1">
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
              :class="screenView === 'home' ? 'bg-action text-white shadow-xs' : 'text-ink hover:text-ink-black'"
              @click="screenView = 'home'"
            >
              Layar Utama
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
              :class="screenView === 'idle' ? 'bg-action text-white shadow-xs' : 'text-ink hover:text-ink-black'"
              @click="screenView = 'idle'"
            >
              Idle Screen
            </button>
          </div>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer"
            :class="
              fullSize
                ? 'border-selected-accent bg-selected-bg text-selected-text'
                : 'border-line bg-surface text-ink hover:bg-surface-muted hover:text-ink-black'
            "
            title="Alihkan ukuran Fit Layar vs 1080 × 1920 px (1:1)"
            @click="fullSize = !fullSize"
          >
            <span>{{ fullSize ? 'Fit Layar' : '1080×1920 (1:1)' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-surface-muted hover:text-ink-black transition cursor-pointer"
            title="Muat ulang tampilan"
            @click="handleReload"
          >
            <AppIcon name="restart" class="size-3.5" />
            <span>Muat Ulang</span>
          </button>

          <a
            :href="iframeRef?.iframeSrc ?? `${KIOSK_UI_URL}/?vmcode=${encodeURIComponent(selectedMachineCode || 'VMTEST')}`"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-action-hover hover:bg-selected-bg transition"
          >
            <span>Buka Tab Baru ↗</span>
          </a>
        </div>
      </div>

      <!-- Embedded Live Smartven Machine Screen (1080x1920 px fixed iframe) -->
      <div class="flex flex-col items-center gap-2">
        <div
          class="flex max-w-full justify-center"
          :class="fullSize ? 'w-full overflow-x-auto pb-2' : ''"
        >
          <div class="flex shrink-0 flex-col overflow-hidden rounded-[28px] border-[6px] border-ink-black bg-black p-2 shadow-2xl">
            <SmartvenKioskIframe
              v-if="open"
              ref="iframeRef"
              :vmcode="selectedMachineCode"
              :view="screenView"
              :width="fullSize ? 1080 : 288"
              class="rounded-[18px]"
            />
          </div>
        </div>
        <span class="text-[11px] text-ink">
          Pratinjau langsung dari <span class="font-semibold text-ink">{{ KIOSK_UI_URL.replace(/^https?:\/\//, '') }}</span> — Frame tetap <span class="font-semibold text-ink">1080 × 1920 px</span>
        </span>
      </div>

      <!-- Footer Action -->
      <div class="flex items-center justify-between border-t border-line pt-4">
        <RouterLink
          :to="`/live-preview?machine=${selectedMachineCode}&from=ui-material`"
          class="inline-flex items-center gap-2 rounded-xl bg-selected-bg px-4 py-2 text-xs font-bold text-selected-text hover:bg-action-hover hover:text-white transition"
        >
          <AppIcon name="devices" class="size-4" />
          <span>Buka Full UI Editor & Vending Preview</span>
        </RouterLink>

        <AppButton variant="secondary" @click="$emit('close')">
          Tutup
        </AppButton>
      </div>
    </div>
  </AppModal>
</template>
