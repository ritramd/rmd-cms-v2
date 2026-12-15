<script setup lang="ts">
// Figma: Left Sidebar: Editor (1097:21544, 1097:12231)
import { computed, ref, useId } from 'vue'
import { RouterLink } from 'vue-router'
import ColorField from '@/components/configs/ColorField.vue'
import ConfigField from '@/components/configs/ConfigField.vue'
import ConfigToggleRow from '@/components/configs/ConfigToggleRow.vue'
import { JOURNEY_OPTIONS, MODULE_OPTIONS, TEMPLATE_OPTIONS } from '@/components/configs/options'
import { fieldClass, fieldStateClass } from '@/components/products/formStyles'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { useReadOnly } from '@/composables/useReadOnly'
import StickerUploadItem from './StickerUploadItem.vue'
import type { Advertisement } from '@/types/advertisement'
import type { PaymentConfig, PhysicalConfig, UiEditorConfig } from '@/types/editor'
import {
  getVending3DModelMeta,
  type StickerItem,
  type StickerSide,
  type Vending3DModelType,
} from '@/types/editor3d'

const props = withDefaults(
  defineProps<{
    config: UiEditorConfig
    physicalConfig: PhysicalConfig
    paymentConfig: PaymentConfig
    activeTab: 'antarmuka' | 'fisik' | 'pembayaran'
    fullscreen?: boolean
    saving?: boolean
    machineCode?: string
    machineName?: string
    machineType?: string
    model3dType?: Vending3DModelType
    stickers?: Record<StickerSide, StickerItem | null>
    hasUnsavedChanges?: boolean
    dirtyTabs?: {
      antarmuka: boolean
      fisik: boolean
      pembayaran: boolean
    }
    loadingConfig?: boolean
    canUseCart?: boolean
    machineAds?: Advertisement[]
    loadingMaterials?: boolean
  }>(),
  {
    fullscreen: false,
    saving: false,
    machineType: '',
    model3dType: 'SV22',
    stickers: () => ({ front: null, back: null, left: null, right: null }),
    hasUnsavedChanges: false,
    dirtyTabs: () => ({ antarmuka: false, fisik: false, pembayaran: false }),
    loadingConfig: false,
    canUseCart: true,
    machineAds: () => [],
    loadingMaterials: false,
  },
)

const active3DModelMeta = computed(() => getVending3DModelMeta(props.model3dType))
const templateListId = useId()

const journeyOptions = computed(() =>
  JOURNEY_OPTIONS.filter((o) => o.value !== 'CartPurchase' || props.canUseCart || props.config.journey === o.value),
)

const keypadJourneyMismatch = computed(
  () => props.config.module === 'keypad' && props.config.journey !== 'SinglePurchase',
)

const emit = defineEmits<{
  'update:activeTab': [tab: 'antarmuka' | 'fisik' | 'pembayaran']
  'update:config': [config: UiEditorConfig]
  'update:physicalConfig': [config: PhysicalConfig]
  'update:paymentConfig': [config: PaymentConfig]
  reset: []
  discard: []
  save: []
  previewAd: [ad: Advertisement]
  uploadSticker: [side: StickerSide, file: File]
  removeSticker: [side: StickerSide]
  downloadPreview: []
}>()

const showHardwareSettings = ref(false)

function updateConfigField<K extends keyof UiEditorConfig>(key: K, value: UiEditorConfig[K]) {
  emit('update:config', {
    ...props.config,
    [key]: value,
  })
}

/** The machine's settings are then shown disabled; stickers stay usable, since they only dress the 3D preview. */
const readOnly = useReadOnly()

function isVideoFile(url: string, type?: string): boolean {
  if (type?.includes('video')) return true
  const lower = url.toLowerCase()
  return lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.mov')
}
</script>

<template>
  <div
    class="flex h-full w-[440px] max-w-[440px] shrink-0 flex-col bg-surface shadow-card overflow-hidden z-20 max-md:h-auto max-md:min-h-0 max-md:w-full max-md:max-w-none max-md:flex-1 max-md:border-0"
    :class="fullscreen ? 'border-r border-line' : 'border-l border-line'"
  >
    <!-- Header: Status & Version (Figma: Header Text 1097:21545 / 1097:12232) -->
    <div v-if="fullscreen" class="border-b border-line px-4 pt-4 pb-4 space-y-3 md:px-8 md:pt-8 md:pb-6">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center rounded-lg bg-online-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-online-text">
            Online
          </span>
          <span class="text-xs font-medium text-ink">
            Versi 2.4.0
          </span>
        </div>
        <span
          class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          :class="
            hasUnsavedChanges
              ? 'bg-warning-bg text-warning-text border border-warning-accent/40'
              : 'bg-surface-muted text-ink border border-line'
          "
        >
          <span class="size-1.5 rounded-full" :class="hasUnsavedChanges ? 'mark-warning' : 'mark-online'" />
          {{ hasUnsavedChanges ? 'Mode Draft' : 'Tersimpan' }}
        </span>
      </div>
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-ink-black">
          Editor Visual
        </h1>
        <p class="mt-1 text-sm text-ink leading-relaxed">
          Sesuaikan tampilan fisik dan antarmuka digital mesin Vending Alpha Anda secara real-time.
        </p>
      </div>
    </div>
    <!-- Not on phones: the draft banner below says the same. -->
    <div v-else class="flex items-center justify-between border-b border-line px-8 py-5 max-md:hidden">
      <div class="flex items-center gap-3">
        <span class="inline-flex items-center rounded-lg bg-online-bg px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-online-text">
          Online
        </span>
        <span class="text-xs font-medium text-ink">
          Versi 2.4.0
        </span>
      </div>
      <span
        class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
        :class="
          hasUnsavedChanges
            ? 'bg-warning-bg text-warning-text border border-warning-accent/40'
            : 'bg-surface-muted text-ink border border-line'
        "
      >
        <span class="size-1.5 rounded-full" :class="hasUnsavedChanges ? 'mark-warning' : 'mark-online'" />
        {{ hasUnsavedChanges ? 'Mode Draft' : 'Tersimpan' }}
      </span>
    </div>

    <!-- Navigation Tabs (Figma: Tabs 1097:21675) -->
    <div class="flex shrink-0 border-b border-line px-4 max-md:overflow-x-auto max-md:px-2 md:px-8">
      <button
        type="button"
        class="flex items-center gap-2 border-b-2 py-3.5 px-3 text-xs font-bold uppercase tracking-wider transition cursor-pointer max-md:flex-1 max-md:justify-center max-md:gap-1.5 max-md:px-2 max-md:tracking-normal"
        :class="
          activeTab === 'fisik'
            ? 'border-selected-accent text-action-hover'
            : 'border-transparent text-ink hover:text-ink-black'
        "
        @click="emit('update:activeTab', 'fisik')"
      >
        <AppIcon name="devices" class="size-4" />
        <span>Fisik</span>
        <span v-if="dirtyTabs?.fisik" class="size-1.5 rounded-full mark-warning" title="Ada perubahan draft" />
      </button>

      <button
        type="button"
        class="flex items-center gap-2 border-b-2 py-3.5 px-3 text-xs font-bold uppercase tracking-wider transition cursor-pointer max-md:flex-1 max-md:justify-center max-md:gap-1.5 max-md:px-2 max-md:tracking-normal"
        :class="
          activeTab === 'antarmuka'
            ? 'border-selected-accent text-action-hover'
            : 'border-transparent text-ink hover:text-ink-black'
        "
        @click="emit('update:activeTab', 'antarmuka')"
      >
        <AppIcon name="smartphone" class="size-4" />
        <span>Antarmuka</span>
        <span v-if="dirtyTabs?.antarmuka" class="size-1.5 rounded-full mark-warning" title="Ada perubahan draft" />
      </button>

      <button
        type="button"
        class="flex items-center gap-2 border-b-2 py-3.5 px-3 text-xs font-bold uppercase tracking-wider transition cursor-pointer max-md:flex-1 max-md:justify-center max-md:gap-1.5 max-md:px-2 max-md:tracking-normal"
        :class="
          activeTab === 'pembayaran'
            ? 'border-selected-accent text-action-hover'
            : 'border-transparent text-ink hover:text-ink-black'
        "
        @click="emit('update:activeTab', 'pembayaran')"
      >
        <AppIcon name="payments" class="size-4" />
        <span>Pembayaran</span>
        <span v-if="dirtyTabs?.pembayaran" class="size-1.5 rounded-full mark-warning" title="Ada perubahan draft" />
      </button>
    </div>

    <!-- Draft Mode Banner -->
    <div
      v-if="hasUnsavedChanges"
      class="flex items-center justify-between gap-2 border-b border-warning-accent/40 bg-warning-bg px-4 py-2.5 md:px-8 text-xs text-warning-text"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span class="size-2 shrink-0 rounded-full mark-warning" />
        <span class="truncate font-medium">Perubahan draft belum diterapkan ke mesin.</span>
      </div>
      <button
        type="button"
        class="touch-target shrink-0 font-bold text-warning-text underline hover:text-ink-black cursor-pointer"
        @click="emit('discard')"
      >
        Batalkan
      </button>
    </div>
    <div
      v-else-if="loadingConfig"
      class="flex items-center gap-2 border-b border-line bg-surface-muted/60 px-4 py-2 md:px-8 text-[11px] text-ink"
    >
      <span class="size-3 animate-spin rounded-full border-2 border-selected-accent border-t-transparent" />
      <span>Memuat konfigurasi mesin...</span>
    </div>

    <!-- Scrollable Editor Controls -->
    <div class="flex-1 overflow-y-auto p-4 space-y-6 md:p-8">
      <!-- ================= TAB 1: ANTARMUKA ================= -->
      <template v-if="activeTab === 'antarmuka'">
        <p class="rounded-xl border border-warning-accent/40 bg-warning-bg px-4 py-3 text-xs leading-relaxed text-warning-text md:hidden">
          Mengatur tema dan warna lebih mudah di komputer, karena pratinjaunya tampil berdampingan.
        </p>
        <!-- SECTION 1: TAMPILAN & ALUR BELANJA (Aligned with Konfigurasi Mesin & Backend PUT /config) -->
        <fieldset :disabled="readOnly" class="space-y-4">
          <h3 class="text-xs font-bold uppercase tracking-wider text-ink">
            Tampilan &amp; Alur Belanja
          </h3>

          <div class="border-b border-line pb-2">
            <ConfigToggleRow
              :model-value="config.isIdleScreen"
              label="Layar Idle"
              hint="Tampilkan layar idle saat mesin tidak digunakan."
              @update:model-value="updateConfigField('isIdleScreen', $event)"
            />
          </div>

          <ConfigField label="Alur Belanja">
            <AppSelect
              :model-value="config.journey"
              :class="[fieldClass, fieldStateClass(false)]"
              @update:model-value="updateConfigField('journey', $event ?? '')"
            >
              <option value="" disabled>Pilih alur belanja</option>
              <option v-for="opt in journeyOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
              <option
                v-if="config.journey && !journeyOptions.some((o) => o.value === config.journey)"
                :value="config.journey"
              >
                {{ config.journey }}
              </option>
            </AppSelect>
          </ConfigField>

          <ConfigField
            label="Modul"
            :error="keypadJourneyMismatch ? 'Keypad hanya bisa dipakai dengan alur Single Purchase.' : undefined"
          >
            <AppSelect
              :model-value="config.module"
              :class="[fieldClass, fieldStateClass(false)]"
              @update:model-value="updateConfigField('module', $event ?? '')"
            >
              <option value="" disabled>Pilih modul</option>
              <option v-for="opt in MODULE_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
              <option
                v-if="config.module && !MODULE_OPTIONS.some((o) => o.value === config.module)"
                :value="config.module"
              >
                {{ config.module }}
              </option>
            </AppSelect>
          </ConfigField>

          <ConfigField label="Template">
            <input
              :value="config.prefixUrl"
              type="text"
              :list="templateListId"
              placeholder="Pilih atau ketik nama template"
              :class="[fieldClass, fieldStateClass(false)]"
              @input="updateConfigField('prefixUrl', ($event.target as HTMLInputElement).value.trim())"
            />
            <datalist :id="templateListId">
              <option v-for="opt in TEMPLATE_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </datalist>
          </ConfigField>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ConfigField label="Warna Tombol">
              <ColorField
                :model-value="config.buttonColor"
                label="Warna Tombol"
                @update:model-value="updateConfigField('buttonColor', $event)"
              />
            </ConfigField>

            <ConfigField label="Warna Teks">
              <ColorField
                :model-value="config.fontColor"
                label="Warna Teks"
                @update:model-value="updateConfigField('fontColor', $event)"
              />
            </ConfigField>
          </div>

          <!-- Live sample of the two colors, as the kiosk button will look. -->
          <div class="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-muted px-3.5 py-2.5">
            <span class="text-xs font-medium text-ink">Pratinjau tombol</span>
            <span
              class="rounded-lg px-4 py-1.5 text-xs font-bold shadow-xs"
              :style="{ backgroundColor: config.buttonColor, color: config.fontColor }"
            >
              Beli Sekarang
            </span>
          </div>
        </fieldset>

        <!-- SECTION 2: ASET GRAFIS (MATERIAL UI) -->
        <div class="space-y-3 border-t border-line pt-5">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-ink">
              Aset Grafis (Material UI)
            </h3>
            <RouterLink
              to="/ui-material"
              class="touch-target text-xs font-bold text-action-hover hover:underline shrink-0"
            >
              Kelola Material UI ↗
            </RouterLink>
          </div>

          <div v-if="loadingMaterials" class="space-y-2">
            <div v-for="i in 2" :key="i" class="h-14 animate-pulse rounded-xl bg-surface-muted" />
          </div>

          <div
            v-else-if="machineAds.length === 0"
            class="rounded-2xl border border-dashed border-control-border bg-surface-muted/40 p-4 text-center space-y-2"
          >
            <p class="text-xs text-ink">
              Belum ada materi iklan atau aset grafis Material UI yang diterapkan ke mesin {{ machineCode }}.
            </p>
            <RouterLink
              to="/ui-material"
              class="inline-flex items-center gap-1.5 rounded-xl bg-selected-bg px-3 py-1.5 max-md:min-h-11 text-xs font-bold text-selected-text transition hover:bg-action-hover hover:text-white"
            >
              <span>Atur di Material UI</span>
            </RouterLink>
          </div>

          <div v-else class="space-y-2">
            <button
              v-for="ad in machineAds"
              :key="ad.id"
              type="button"
              class="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-2.5 text-left transition hover:border-selected-accent/50 hover:bg-surface-muted/50 cursor-pointer"
              title="Klik untuk pratinjau media"
              @click="emit('previewAd', ad)"
            >
              <div class="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas">
                <video
                  v-if="isVideoFile(ad.file, ad.file_type)"
                  :src="ad.file"
                  class="size-full object-cover"
                  muted
                  preload="metadata"
                />
                <img
                  v-else
                  :src="ad.file"
                  :alt="ad.description || ad.advertiser"
                  class="size-full object-cover"
                />
              </div>

              <div class="min-w-0 flex-1 space-y-0.5">
                <div class="flex items-center gap-1.5">
                  <span class="inline-flex rounded-md bg-selected-bg px-1.5 py-0.5 text-[10px] font-bold text-selected-text capitalize">
                    {{ ad.spot }}
                  </span>
                  <span class="truncate text-[11px] font-semibold text-ink">
                    {{ ad.advertiser }}
                  </span>
                </div>
                <p class="truncate text-xs font-bold text-ink">
                  {{ ad.description || '-' }}
                </p>
              </div>
            </button>
          </div>
        </div>
      </template>

      <!-- ================= TAB 2: FISIK (Figma 1097:21058: 5.3-D-UI Settings) ================= -->
      <template v-else-if="activeTab === 'fisik'">
        <div class="space-y-4">
          <!-- SECTION 1: NAMA MESIN (Figma 1097:21189) -->
          <div class="space-y-1.5 pt-1">
            <h3 class="text-xs font-bold uppercase tracking-wider text-ink">
              Nama Mesin
            </h3>
            <div class="border-b border-line pb-2">
              <span class="text-xs font-bold uppercase tracking-wider text-ink">
                {{ machineCode || '-' }}
              </span>
            </div>
          </div>

          <!-- SECTION 2: TIPE MESIN & MODEL 3D (Otomatis berdasarkan type_machine dari backend) -->
          <div class="space-y-1.5 pt-1">
            <h3 class="text-xs font-bold uppercase tracking-wider text-ink">
              Tipe Mesin & Model 3D
            </h3>
            <div class="space-y-1.5 border-b border-line pb-3.5">
              <div class="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-muted px-3 py-2.5">
                <div class="min-w-0">
                  <p class="truncate text-xs font-bold text-ink">
                    {{ active3DModelMeta.shortName }}
                  </p>
                  <p class="text-[11px] text-ink">
                    {{ active3DModelMeta.dimensionsLabel }}
                  </p>
                </div>
                <span class="shrink-0 rounded-full bg-selected-bg px-2.5 py-0.5 text-[11px] font-semibold text-selected-text">
                  {{ machineType || 'Default' }}
                </span>
              </div>
              <p class="text-[10px] text-ink">
                Model 3D disesuaikan otomatis dari tipe mesin pada data backend.
              </p>
            </div>
          </div>

          <!-- SECTION 4: UPLOAD STICKER DI DEPAN (Figma 1097:21217) -->
          <StickerUploadItem
            title="UPLOAD Sticker di Depan"
            side="front"
            :sticker="stickers?.front ?? null"
            @upload="(side, file) => emit('uploadSticker', side, file)"
            @remove="(side) => emit('removeSticker', side)"
          />

          <!-- SECTION 5: UPLOAD STICKER DI BELAKANG -->
          <StickerUploadItem
            title="UPLOAD Sticker di Belakang"
            side="back"
            :sticker="stickers?.back ?? null"
            @upload="(side, file) => emit('uploadSticker', side, file)"
            @remove="(side) => emit('removeSticker', side)"
          />

          <!-- SECTION 6: UPLOAD STICKER DI KIRI (Figma 1097:21231) -->
          <StickerUploadItem
            title="UPLOAD Sticker di Kiri"
            side="left"
            :sticker="stickers?.left ?? null"
            @upload="(side, file) => emit('uploadSticker', side, file)"
            @remove="(side) => emit('removeSticker', side)"
          />

          <!-- SECTION 7: UPLOAD STICKER DI KANAN (Figma 1097:21245) -->
          <StickerUploadItem
            title="UPLOAD Sticker di Kanan"
            side="right"
            :sticker="stickers?.right ?? null"
            @upload="(side, file) => emit('uploadSticker', side, file)"
            @remove="(side) => emit('removeSticker', side)"
          />

          <!-- UNDUH PREVIEW 3D BUTTON (Figma 1097:21259) -->
          <div class="pt-2">
            <button
              type="button"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-action py-2.5 px-4 text-xs font-bold text-white max-md:min-h-11 shadow-xs transition hover:bg-action-hover active:bg-action-pressed active:scale-[0.98] cursor-pointer"
              @click="emit('downloadPreview')"
            >
              <AppIcon name="download" class="size-4" />
              <span>Unduh Preview 3D</span>
            </button>
          </div>

          <!-- COLLAPSIBLE: PENGATURAN SUHU & SENSOR (Backend Supported) -->
          <div class="rounded-xl border border-line bg-surface-muted/40 p-3 pt-2">
            <button
              type="button"
              class="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wider text-ink cursor-pointer max-md:-my-1 max-md:min-h-11"
              :aria-expanded="showHardwareSettings"
              @click="showHardwareSettings = !showHardwareSettings"
            >
              <span>Pengaturan Sensor & Suhu</span>
              <AppIcon
                name="line-chevron-down"
                class="size-3.5 transition-transform duration-200"
                :class="showHardwareSettings ? 'rotate-180' : ''"
              />
            </button>

            <fieldset :disabled="readOnly" v-show="showHardwareSettings" class="mt-3 space-y-3.5 border-t border-line pt-3">
              <!-- Target Suhu -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <p class="text-xs font-medium text-ink">Target Suhu Pendingin</p>
                  <span class="text-xs font-bold text-action-hover">{{ physicalConfig.targetTemperature }}°C</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="25"
                  step="1"
                  :value="physicalConfig.targetTemperature"
                  class="w-full accent-action"
                  @input="
                    emit('update:physicalConfig', {
                      ...physicalConfig,
                      targetTemperature: Number(($event.target as HTMLInputElement).value),
                    })
                  "
                />
                <p class="text-[10px] text-ink">Rentang optimal: 12°C - 19°C</p>
              </div>

              <!-- Lampu LED -->
              <div class="flex items-center justify-between pt-1">
                <div>
                  <p class="text-xs font-medium text-ink">Lampu LED Kiosk</p>
                  <p class="text-[10px] text-ink">Penerangan etalase & panel</p>
                </div>
                <AppSwitch
                  :model-value="physicalConfig.ledLightEnabled"
                  label="Lampu LED Kiosk"
                  @update:model-value="emit('update:physicalConfig', { ...physicalConfig, ledLightEnabled: $event })"
                />
              </div>

              <!-- Sensor Jatuh -->
              <div class="flex items-center justify-between pt-1">
                <div>
                  <p class="text-xs font-medium text-ink">Sensor Deteksi Jatuh</p>
                  <p class="text-[10px] text-ink">Verifikasi barang sampai ke dispenser</p>
                </div>
                <AppSwitch
                  :model-value="physicalConfig.dropSensorEnabled"
                  label="Sensor Deteksi Jatuh"
                  @update:model-value="emit('update:physicalConfig', { ...physicalConfig, dropSensorEnabled: $event })"
                />
              </div>
            </fieldset>
          </div>
        </div>
      </template>

      <!-- ================= TAB 3: PEMBAYARAN ================= -->
      <template v-else-if="activeTab === 'pembayaran'">
        <fieldset :disabled="readOnly" class="space-y-4">
          <h3 class="text-xs font-bold uppercase tracking-wider text-ink">
            Metode & Aturan Pembayaran
          </h3>

          <!-- QRIS -->
          <div class="flex items-center justify-between border-b border-line pb-3.5">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-ink">
                QRIS Dinamis
              </p>
              <p class="text-[10px] text-ink">GoPay, OVO, Dana, ShopeePay, BCA</p>
            </div>
            <AppSwitch
              :model-value="paymentConfig.qris"
              label="QRIS Dinamis"
              @update:model-value="emit('update:paymentConfig', { ...paymentConfig, qris: $event })"
            />
          </div>

          <!-- Uang Tunai -->
          <div class="flex items-center justify-between border-b border-line pb-3.5">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-ink">
                Akseptor Uang Kertas
              </p>
              <p class="text-[10px] text-ink">Pecahan Rp 2.000 s/d Rp 50.000</p>
            </div>
            <AppSwitch
              :model-value="paymentConfig.cash"
              label="Akseptor Uang Kertas"
              @update:model-value="emit('update:paymentConfig', { ...paymentConfig, cash: $event })"
            />
          </div>

          <!-- Kartu Uang Elektronik -->
          <div class="flex items-center justify-between border-b border-line pb-3.5">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-ink">
                Kartu Elektronik (NFC Tap)
              </p>
              <p class="text-[10px] text-ink">Flazz, e-Money, TapCash, Brizzi</p>
            </div>
            <AppSwitch
              :model-value="paymentConfig.card"
              label="Kartu Elektronik"
              @update:model-value="emit('update:paymentConfig', { ...paymentConfig, card: $event })"
            />
          </div>

          <!-- Timeout Transaksi -->
          <div class="space-y-1.5 border-b border-line pb-3.5">
            <p class="text-xs font-bold uppercase tracking-wider text-ink">
              Batas Waktu Transaksi
            </p>
            <div class="relative w-full">
              <select
                :value="paymentConfig.timeoutSeconds"
                class="w-full appearance-none rounded-lg border border-control-border bg-surface-muted py-2 pr-9 pl-3 text-xs max-md:min-h-11 font-medium text-ink outline-none transition focus:border-action-hover"
                @change="
                  emit('update:paymentConfig', {
                    ...paymentConfig,
                    timeoutSeconds: Number(($event.target as HTMLSelectElement).value),
                  })
                "
              >
                <option :value="60">60 Detik</option>
                <option :value="90">90 Detik</option>
                <option :value="120">120 Detik (Disarankan)</option>
                <option :value="180">180 Detik</option>
              </select>
              <span class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-ink">
                <AppIcon name="line-chevron-down" class="size-3.5" />
              </span>
            </div>
          </div>
        </fieldset>
      </template>
    </div>

    <!-- Sticky Bottom Action Bar (Figma: Bottom Action 1097:21672) -->
    <div v-if="!readOnly" class="border-t border-line bg-surface-muted p-6 shrink-0 flex items-center gap-3 max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        class="flex items-center justify-center gap-2 rounded-2xl border border-control-border bg-surface py-3 px-4 text-sm font-bold max-md:px-2 text-ink shadow-sm transition hover:bg-canvas active:scale-[0.98] cursor-pointer"
        :class="fullscreen ? 'w-full' : 'flex-1'"
        @click="hasUnsavedChanges ? emit('discard') : emit('reset')"
      >
        <AppIcon name="restart" class="size-4 text-ink" />
        <span>{{ hasUnsavedChanges ? 'Batalkan Draft' : 'Reset ke Default' }}</span>
      </button>

      <button
        v-if="!fullscreen"
        type="button"
        class="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-action py-3 px-4 text-sm font-bold max-md:px-2 text-white shadow-sm transition hover:bg-action-hover active:bg-action-pressed active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="saving || !hasUnsavedChanges"
        :title="hasUnsavedChanges ? 'Simpan & terapkan perubahan draft' : 'Tidak ada perubahan draft untuk disimpan'"
        @click="emit('save')"
      >
        <span v-if="saving" class="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        <span>{{ saving ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
      </button>
    </div>
  </div>
</template>
