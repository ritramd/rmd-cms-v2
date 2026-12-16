<script setup lang="ts">
// Figma: 5.10-D-Physics UI Preview (1097:21468) & 5.9-D-Editor Visual Fullscreen (1097:12209).
// Phones: preview and settings take turns under two tabs (1097:65371, 1097:65480, 1097:65638, 1097:65696).
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import MobileTopBar from '@/components/layout/MobileTopBar.vue'
import AppBreadcrumb from '@/components/ui/AppBreadcrumb.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import LivePreviewControls from '@/components/editor/LivePreviewControls.vue'
import LivePreviewEditorSidebar from '@/components/editor/LivePreviewEditorSidebar.vue'
import LivePreviewFullscreenHeader from '@/components/editor/LivePreviewFullscreenHeader.vue'
import LivePreviewMachineMockup from '@/components/editor/LivePreviewMachineMockup.vue'
import LivePreviewStatus from '@/components/editor/LivePreviewStatus.vue'
import VendingMachine3DViewer from '@/components/editor/VendingMachine3DViewer.vue'
import MediaPreviewModal from '@/components/ui-material/MediaPreviewModal.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { fetchAdvertisements } from '@/services/advertisements'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/auth'
import { deleteMachineSticker, fetchMachineStickers, uploadMachineSticker } from '@/services/stickers'
import { storageUrl } from '@/config/env'
import {
  fetchKelolaVendingMachineByCode,
  fetchKelolaVendingMachines,
} from '@/services/kelolaVending'
import {
  fetchMachineConfig,
  fetchVmConfig,
  toBoolean,
  updateMachineConfig,
  updateVmConfig,
} from '@/services/vmConfig'
import type { Advertisement } from '@/types/advertisement'
import {
  getVending3DModelMeta,
  resolveVending3DModelType,
  type StickerItem,
  type StickerSide,
  type Vending3DModelType,
} from '@/types/editor3d'
import {
  DEFAULT_PAYMENT_CONFIG,
  DEFAULT_PHYSICAL_CONFIG,
  DEFAULT_UI_CONFIG,
  type PaymentConfig,
  type PhysicalConfig,
  type UiEditorConfig,
} from '@/types/editor'
import type { KelolaVendingMachine } from '@/types/kelolaVending'

const route = useRoute()
const router = useRouter()
const { isMobile } = useBreakpoint()

// Machine selection & permissions
const session = getSession()
const pkg = session?.package ?? ''
const isDev = (session?.subRole ?? '').includes('dev')
const canUseCart = pkg === 'Priority' || pkg === 'Pro' || isDev

const machines = ref<KelolaVendingMachine[]>([])
const selectedMachineCode = ref(typeof route.query.machine === 'string' ? route.query.machine : '')
const machineDetail = ref<KelolaVendingMachine | null>(null)
const machineAds = ref<Advertisement[]>([])
const loadingMaterials = ref(false)
const previewAd = ref<Advertisement | null>(null)

// Fullscreen mode state. Phones have no such mode: a link to it shows the normal phone layout.
const fullscreenWanted = ref(
  route.query.mode === 'fullscreen' ||
    route.query.fullscreen === 'true' ||
    route.path === '/editor-visual',
)
const isFullscreen = computed(() => fullscreenWanted.value && !isMobile.value)

// Phones show one pane at a time. Both stay mounted, so the 3D scene, the kiosk and the draft survive switching.
const PANES = [
  { id: 'preview', label: 'Pratinjau', tour: 'live-preview-area' },
  { id: 'settings', label: 'Pengaturan', tour: 'live-editor' },
] as const
const pane = ref<(typeof PANES)[number]['id']>('preview')
watch([pane, isMobile], () => nextTick(updateAutoFit))

// Reactive configuration state (draft vs saved snapshot; changes never auto-save until Simpan Perubahan)
const uiConfig = ref<UiEditorConfig>({ ...DEFAULT_UI_CONFIG })
const physicalConfig = ref<PhysicalConfig>({ ...DEFAULT_PHYSICAL_CONFIG })
const paymentConfig = ref<PaymentConfig>({ ...DEFAULT_PAYMENT_CONFIG })
const savedUiConfig = ref<UiEditorConfig>({ ...DEFAULT_UI_CONFIG })
const savedPhysicalConfig = ref<PhysicalConfig>({ ...DEFAULT_PHYSICAL_CONFIG })
const savedPaymentConfig = ref<PaymentConfig>({ ...DEFAULT_PAYMENT_CONFIG })
const activeTab = ref<'antarmuka' | 'fisik' | 'pembayaran'>('antarmuka')
const loadingConfig = ref(false)
// A failed read is shown with "Coba lagi"; while the machine's own settings haven't loaded, saving is
// blocked so the defaults on screen can't overwrite them.
const machinesError = ref<string | null>(null)
const configError = ref<string | null>(null)
const materialsError = ref<string | null>(null)
const loadError = computed(() => machinesError.value ?? configError.value ?? materialsError.value)
const errorMessage = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

function shallowEqualRecord<T extends object>(a: T, b: T): boolean {
  const keys = Object.keys(a) as (keyof T)[]
  return keys.every((key) => a[key] === b[key])
}

const dirtyTabs = computed(() => ({
  antarmuka: !shallowEqualRecord(uiConfig.value, savedUiConfig.value),
  fisik: !shallowEqualRecord(physicalConfig.value, savedPhysicalConfig.value),
  pembayaran: !shallowEqualRecord(paymentConfig.value, savedPaymentConfig.value),
}))

const hasUnsavedChanges = computed(
  () => dirtyTabs.value.antarmuka || dirtyTabs.value.fisik || dirtyTabs.value.pembayaran,
)

// Canvas scale, saving & toast
const scale = ref(1)
const autoFitScale = ref(1)
const previewContainerRef = ref<HTMLElement | null>(null)
const saving = ref(false)
const toast = ref<string | null>(null)
const toastVariant = ref<'success' | 'error'>('success')

// 3D Model Viewer state (derived automatically from backend type_machine) & sticker wraps
const viewer3DRef = ref<InstanceType<typeof VendingMachine3DViewer> | null>(null)
const screenReloadKey = ref(0)
const previewMode = ref<'3d' | 'screen'>(
  route.query.from === 'ui-material' ? 'screen' : '3d',
)
// Mount the kiosk iframe lazily on first visit to 'screen' and keep it alive via v-show across 3D <-> Screen switches
const hasOpenedScreen = ref(previewMode.value === 'screen')
watch(previewMode, (mode) => {
  if (mode === 'screen') {
    hasOpenedScreen.value = true
  }
})
const stickers = ref<Record<StickerSide, StickerItem | null>>({
  front: null,
  back: null,
  left: null,
  right: null,
})

const SIDE_LABELS: Record<StickerSide, string> = {
  front: 'depan',
  back: 'belakang',
  left: 'kiri',
  right: 'kanan',
}

const STICKER_SIDES: StickerSide[] = ['front', 'back', 'left', 'right']

function revokeStickerObjectUrls(current: Record<StickerSide, StickerItem | null>) {
  for (const side of STICKER_SIDES) {
    const url = current[side]?.url
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
  }
}

// Auto sync preview mode when sidebar tab switches
watch(activeTab, (tab) => {
  if (tab === 'fisik') {
    previewMode.value = '3d'
  } else if (tab === 'antarmuka') {
    previewMode.value = 'screen'
  }
})

async function handleStickerUpload(side: StickerSide, file: File) {
  previewMode.value = '3d'
  await nextTick()
  if (!viewer3DRef.value) return
  try {
    await viewer3DRef.value.applySticker(side, file)
  } catch {
    toastVariant.value = 'error'
    toast.value = `Gagal memuat gambar sticker sisi ${SIDE_LABELS[side]}.`
    return
  }
  stickers.value = { ...viewer3DRef.value.stickers }
  const code = selectedMachineCode.value
  if (!code) {
    toastVariant.value = 'success'
    toast.value = `Sticker sisi ${SIDE_LABELS[side]} berhasil diterapkan ke model 3D.`
    return
  }
  try {
    await uploadMachineSticker(code, side, file)
    toastVariant.value = 'success'
    toast.value = `Sticker sisi ${SIDE_LABELS[side]} berhasil disimpan untuk mesin ${code}.`
  } catch (err) {
    toastVariant.value = 'error'
    toast.value = `${errorMessage(err, 'Gagal menyimpan sticker.')} Pratinjau tetap tampil lokal.`
  }
}

async function handleStickerRemove(side: StickerSide) {
  if (!viewer3DRef.value) return
  viewer3DRef.value.removeSticker(side)
  stickers.value = { ...viewer3DRef.value.stickers }
  const code = selectedMachineCode.value
  if (!code) {
    toastVariant.value = 'success'
    toast.value = `Sticker sisi ${SIDE_LABELS[side]} berhasil dihapus.`
    return
  }
  try {
    await deleteMachineSticker(code, side)
    toastVariant.value = 'success'
    toast.value = `Sticker sisi ${SIDE_LABELS[side]} berhasil dihapus dari mesin ${code}.`
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      toastVariant.value = 'success'
      toast.value = `Sticker sisi ${SIDE_LABELS[side]} berhasil dihapus.`
      return
    }
    toastVariant.value = 'error'
    toast.value = `${errorMessage(err, 'Gagal menghapus sticker tersimpan.')} Pratinjau lokal tetap dihapus.`
  }
}

function handleDownloadPreview() {
  if (viewer3DRef.value) {
    const prefix = active3DModelMeta.value.filePrefix
    viewer3DRef.value.captureSnapshot(`${prefix}_${selectedMachineCode.value || 'Preview'}_3D.png`)
    toastVariant.value = 'success'
    toast.value = 'Pratinjau 3D berhasil diunduh.'
  }
}

const effectiveScale = computed(() => {
  return Number((scale.value * autoFitScale.value).toFixed(2))
})

function updateAutoFit() {
  // Fullscreen keeps the scale it had (the preview container used to be standard-mode only).
  if (isFullscreen.value || !previewContainerRef.value) return
  const rect = previewContainerRef.value.getBoundingClientRect()
  if (isMobile.value) {
    // Room for the machine picker and the mode switch above, the status below, and the screen's width.
    if (rect.height) autoFitScale.value = Math.min(1, Math.max(0.3, Math.min((rect.height - 204) / 690, (rect.width - 32) / 340)))
    return
  }
  // Kiosk body height is ~672px + shadow ~684px.
  // Reserve space for top breadcrumb/switcher and bottom controls so the kiosk frame never overlaps them.
  const availableH = rect.height - 176
  if (availableH < 680 && availableH > 200) {
    autoFitScale.value = Math.max(0.6, Number((availableH / 680).toFixed(2)))
  } else {
    autoFitScale.value = 1
  }
}

const selectedMachine = computed(() => {
  return (
    machines.value.find((m) => m.code === selectedMachineCode.value) ||
    (machineDetail.value?.code === selectedMachineCode.value ? machineDetail.value : null) ||
    // Only while none is chosen: a code that isn't in the list must not be shown as the first machine.
    (selectedMachineCode.value ? null : machines.value[0]) ||
    null
  )
})

const machineLabel = computed(() =>
  selectedMachine.value ? `${selectedMachine.value.code} - ${selectedMachine.value.name}` : selectedMachineCode.value || '-',
)

const backendTypeMachine = computed(() => {
  if (machineDetail.value && machineDetail.value.code === selectedMachineCode.value) {
    return machineDetail.value.type_machine ?? ''
  }
  const matched = machines.value.find((m) => m.code === selectedMachineCode.value)
  return matched?.type_machine ?? selectedMachine.value?.type_machine ?? ''
})

const model3dType = computed<Vending3DModelType>(() =>
  resolveVending3DModelType(backendTypeMachine.value),
)

const active3DModelMeta = computed(() => getVending3DModelMeta(model3dType.value))

watch(
  model3dType,
  (type) => {
    const derived: PhysicalConfig['machineType'] =
      type === 'SV49_TCN' || type === 'SV49_FROZEN' ? 'TCN49' : 'TCN22'
    physicalConfig.value.machineType = derived
    savedPhysicalConfig.value.machineType = derived
  },
  { immediate: true },
)

const loadingMachines = ref(true)
async function loadMachines() {
  loadingMachines.value = true
  machinesError.value = null
  try {
    machines.value = await fetchKelolaVendingMachines()
    if (!selectedMachineCode.value && machines.value.length > 0) {
      selectedMachineCode.value = machines.value[0].code
    }
  } catch (err) {
    machinesError.value = errorMessage(err, 'Gagal memuat daftar vending machine.')
  } finally {
    loadingMachines.value = false
  }
}

function retryLoad() {
  if (machinesError.value) void loadMachines()
  else if (selectedMachineCode.value) void loadMachineConfig(selectedMachineCode.value)
}

let configRequestId = 0
async function loadMachineConfig(code: string) {
  if (!code) return
  const id = ++configRequestId
  loadingConfig.value = true
  loadingMaterials.value = true
  machineDetail.value = null
  configError.value = null
  materialsError.value = null
  revokeStickerObjectUrls(stickers.value)
  stickers.value = { front: null, back: null, left: null, right: null }

  const nextUi: UiEditorConfig = { ...DEFAULT_UI_CONFIG }
  const nextPhysical: PhysicalConfig = {
    ...DEFAULT_PHYSICAL_CONFIG,
    machineType: physicalConfig.value.machineType,
  }
  const nextPayment: PaymentConfig = { ...DEFAULT_PAYMENT_CONFIG }

  try {
    const [vmConfRes, detailRes, machConfRes, adsRes, stickersRes] = await Promise.allSettled([
      fetchVmConfig(code),
      fetchKelolaVendingMachineByCode(code),
      fetchMachineConfig(code),
      fetchAdvertisements({ vmcode: code }),
      fetchMachineStickers(code),
    ])
    if (id !== configRequestId) return

    const failed = [vmConfRes, detailRes, machConfRes].find((r) => r.status === 'rejected')
    if (failed) {
      configError.value = errorMessage(failed.reason, 'Gagal memuat konfigurasi mesin.')
      return
    }

    if (vmConfRes.status === 'fulfilled') {
      const form = vmConfRes.value?.form
      if (form) {
        nextPayment.qris = form.isQris
        nextPayment.cash = form.isCash
        nextPayment.card = form.isEmoney
        nextUi.isIdleScreen = form.isIdleScreen
        nextUi.journey = form.journey
        nextUi.module = form.module
        nextUi.prefixUrl = form.prefixUrl
        if (form.buttonColor) {
          nextUi.buttonColor = form.buttonColor
        }
        if (form.fontColor) {
          nextUi.fontColor = form.fontColor
        }
      }
    }

    if (detailRes.status === 'fulfilled' && detailRes.value) {
      machineDetail.value = detailRes.value
      const resolvedType = resolveVending3DModelType(detailRes.value.type_machine ?? '')
      nextPhysical.machineType =
        resolvedType === 'SV49_TCN' || resolvedType === 'SV49_FROZEN' ? 'TCN49' : 'TCN22'
      if (detailRes.value.isDropSensor !== undefined && detailRes.value.isDropSensor !== null) {
        nextPhysical.dropSensorEnabled = toBoolean(detailRes.value.isDropSensor)
      }
    }

    if (machConfRes.status === 'fulfilled' && machConfRes.value) {
      nextPhysical.dropSensorEnabled = machConfRes.value.isDropSensor
    }

    if (adsRes.status === 'fulfilled') {
      machineAds.value = adsRes.value.data.filter((ad) => ad.vmcode.includes(code))
    } else {
      machineAds.value = []
      materialsError.value = errorMessage(adsRes.reason, 'Gagal memuat materi UI mesin ini.')
    }

    // Saved 3D wraps are independent of the config draft: a sticker failure
    // never blocks the config, and the viewer watcher applies them on arrival.
    if (stickersRes.status === 'fulfilled') {
      const bySide = new Map(stickersRes.value.map((s) => [s.side, s.file]))
      const next: Record<StickerSide, StickerItem | null> = {
        front: null,
        back: null,
        left: null,
        right: null,
      }
      for (const side of STICKER_SIDES) {
        const path = bySide.get(side)
        if (!path) continue
        const url = storageUrl(path)
        if (!url) continue
        const filename = path.split('/').pop() ?? `${side}_sticker.png`
        const ext = filename.split('.').pop()?.toUpperCase() ?? 'IMG'
        next[side] = { side, url, name: filename, sizeFormatted: `${ext} • Tersimpan` }
      }
      stickers.value = next
    }

    uiConfig.value = { ...nextUi }
    physicalConfig.value = { ...nextPhysical }
    paymentConfig.value = { ...nextPayment }
    savedUiConfig.value = { ...nextUi }
    savedPhysicalConfig.value = { ...nextPhysical }
    savedPaymentConfig.value = { ...nextPayment }
  } catch (err) {
    if (id !== configRequestId) return
    configError.value = errorMessage(err, 'Gagal memuat konfigurasi mesin.')
  } finally {
    if (id === configRequestId) {
      loadingConfig.value = false
      loadingMaterials.value = false
    }
  }
}

watch(
  selectedMachineCode,
  (code) => {
    if (code) {
      void router.replace({ query: { ...route.query, machine: code } })
      void loadMachineConfig(code)
    }
  },
  { immediate: true },
)

watch(
  () => [route.query, route.path],
  ([query, path]) => {
    fullscreenWanted.value =
      (query as Record<string, string>).mode === 'fullscreen' ||
      (query as Record<string, string>).fullscreen === 'true' ||
      path === '/editor-visual'
  },
)

function toggleFullscreen() {
  fullscreenWanted.value = !fullscreenWanted.value
  const query = { ...route.query }
  if (fullscreenWanted.value) {
    query.mode = 'fullscreen'
  } else {
    delete query.mode
    delete query.fullscreen
  }
  if (route.path === '/editor-visual' && !fullscreenWanted.value) {
    void router.push({ path: '/live-preview', query })
  } else {
    void router.replace({ query })
  }
}

function exitFullscreen() {
  fullscreenWanted.value = false
  const query = { ...route.query }
  delete query.mode
  delete query.fullscreen
  if (route.path === '/editor-visual') {
    void router.push({ path: '/live-preview', query })
  } else {
    void router.replace({ query })
  }
}

function zoomIn() {
  if (scale.value < 1.3) {
    scale.value = Number((scale.value + 0.1).toFixed(1))
  }
}

function zoomOut() {
  if (scale.value > 0.7) {
    scale.value = Number((scale.value - 0.1).toFixed(1))
  }
}

function resetZoom() {
  scale.value = 1
}

function handleReset() {
  uiConfig.value = { ...DEFAULT_UI_CONFIG }
  physicalConfig.value = {
    ...DEFAULT_PHYSICAL_CONFIG,
    machineType: savedPhysicalConfig.value.machineType,
  }
  paymentConfig.value = { ...DEFAULT_PAYMENT_CONFIG }
  scale.value = 1
  if (viewer3DRef.value) {
    viewer3DRef.value.resetAll()
    stickers.value = { front: null, back: null, left: null, right: null }
  }
  toastVariant.value = 'success'
  toast.value = hasUnsavedChanges.value
    ? 'Pengaturan dikembalikan ke default (mode draft). Klik Simpan Perubahan untuk menerapkan.'
    : 'Pengaturan sudah sesuai nilai default.'
}

function handleDiscardDraft() {
  uiConfig.value = { ...savedUiConfig.value }
  physicalConfig.value = { ...savedPhysicalConfig.value }
  paymentConfig.value = { ...savedPaymentConfig.value }
  toastVariant.value = 'success'
  toast.value = 'Perubahan draft dibatalkan.'
}

async function handleSave() {
  if (!selectedMachineCode.value || saving.value || !hasUnsavedChanges.value) return
  if (loadingConfig.value || configError.value) {
    toastVariant.value = 'error'
    toast.value = 'Konfigurasi mesin belum termuat. Muat ulang dulu sebelum menyimpan.'
    return
  }
  if (uiConfig.value.module === 'keypad' && uiConfig.value.journey !== 'SinglePurchase') {
    toastVariant.value = 'error'
    toast.value = 'Keypad hanya bisa dipakai dengan alur Single Purchase.'
    return
  }
  saving.value = true
  try {
    const code = selectedMachineCode.value

    // 1. Simpan konfigurasi VM ke backend (PUT /config)
    await updateVmConfig(code, {
      isIdleScreen: uiConfig.value.isIdleScreen,
      isQris: paymentConfig.value.qris,
      isCash: paymentConfig.value.cash,
      isEmoney: paymentConfig.value.card,
      buttonColor: uiConfig.value.buttonColor,
      fontColor: uiConfig.value.fontColor,
      journey: uiConfig.value.journey,
      module: uiConfig.value.module,
      prefixUrl: uiConfig.value.prefixUrl,
    })

    // 2. Simpan konfigurasi Mesin ke backend (PUT /vm/config)
    await updateMachineConfig(code, {
      isDropSensor: physicalConfig.value.dropSensorEnabled,
    })

    savedUiConfig.value = { ...uiConfig.value }
    savedPhysicalConfig.value = { ...physicalConfig.value }
    savedPaymentConfig.value = { ...paymentConfig.value }
    screenReloadKey.value += 1
    toastVariant.value = 'success'
    toast.value = 'Perubahan draft berhasil disimpan dan diterapkan ke mesin.'
  } catch (err) {
    toastVariant.value = 'error'
    toast.value = errorMessage(err, 'Gagal menyimpan konfigurasi ke backend.')
  } finally {
    saving.value = false
  }
}

function openAdPreview(ad: Advertisement) {
  previewAd.value = ad
}

// Guard unsaved draft changes when switching machines or leaving the page
const pendingMachineSwitch = ref<string | null>(null)
const pendingLeaveRoute = ref<RouteLocationRaw | null>(null)
const allowLeaveOnce = ref(false)
const confirmDiscardOpen = computed(() => pendingMachineSwitch.value !== null || pendingLeaveRoute.value !== null)
const confirmDiscardMessage = computed(() =>
  pendingMachineSwitch.value
    ? `Mesin ${selectedMachineCode.value} masih memiliki perubahan draft yang belum disimpan. Pindah ke mesin ${pendingMachineSwitch.value} akan membuang draft tersebut.`
    : 'Ada perubahan draft yang belum disimpan. Keluar dari halaman ini akan membuang perubahan tersebut.',
)

function onMachineSelectChange(event: Event) {
  const select = event.target as HTMLSelectElement
  const nextCode = select.value
  if (!nextCode || nextCode === selectedMachineCode.value) return
  if (hasUnsavedChanges.value) {
    select.value = selectedMachineCode.value
    pendingMachineSwitch.value = nextCode
    return
  }
  selectedMachineCode.value = nextCode
}

function cancelDiscardPrompt() {
  pendingMachineSwitch.value = null
  pendingLeaveRoute.value = null
}

function confirmDiscardPrompt() {
  if (pendingMachineSwitch.value) {
    const nextCode = pendingMachineSwitch.value
    pendingMachineSwitch.value = null
    selectedMachineCode.value = nextCode
    return
  }
  if (pendingLeaveRoute.value) {
    const target = pendingLeaveRoute.value
    pendingLeaveRoute.value = null
    allowLeaveOnce.value = true
    void router.push(target)
  }
}

onBeforeRouteLeave((to, from) => {
  if (allowLeaveOnce.value || !hasUnsavedChanges.value || to.name === 'login') {
    allowLeaveOnce.value = false
    return true
  }
  const togglingFullscreen =
    (from.path === '/live-preview' && to.path === '/editor-visual') ||
    (from.path === '/editor-visual' && to.path === '/live-preview')
  if (togglingFullscreen || to.path === from.path) return true
  pendingLeaveRoute.value = to.fullPath
  return false
})

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (hasUnsavedChanges.value) {
    event.preventDefault()
    event.returnValue = ''
  }
}

function handleKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    if (hasUnsavedChanges.value && !saving.value) {
      void handleSave()
    }
  }
}

onMounted(async () => {
  // Before the await: leaving while the machines load would otherwise add them after onUnmounted.
  window.addEventListener('resize', updateAutoFit)
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('keydown', handleKeydown)
  await loadMachines()
  updateAutoFit()
})

onUnmounted(() => {
  window.removeEventListener('resize', updateAutoFit)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <!-- Fullscreen (Figma: 5.9-D-Editor Visual 1097:12209) and standard mode (Figma: 5.5-D-Planogram 1097:21680 &
       5.10-D-Physics UI Preview 1097:21468) share one tree, so toggling between them keeps the 3D scene and the
       kiosk iframe instead of rebuilding them. -->
  <DashboardLayout title="Live Preview" :no-padding="true" :hide-header="true" :bare="isFullscreen">
    <MobileTopBar v-if="!isFullscreen" title="Live Preview" />
    <div
      class="flex min-h-0 w-full flex-1 flex-col overflow-hidden"
      :class="isFullscreen ? 'bg-selected-bg select-none' : 'bg-canvas'"
    >
      <!-- TopNavBar (Figma: 1097:12210) -->
      <LivePreviewFullscreenHeader
        v-if="isFullscreen"
        :saving="saving"
        :has-unsaved-changes="hasUnsavedChanges"
        @exit-fullscreen="exitFullscreen"
        @save="handleSave"
      />

      <div v-if="isMobile" role="tablist" aria-label="Tampilan" class="flex shrink-0 border-b border-line bg-surface">
        <button
          v-for="item in PANES"
          :key="item.id"
          type="button"
          role="tab"
          :data-tour="item.tour"
          :aria-selected="pane === item.id"
          class="min-h-12 flex-1 border-b-2 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action-hover"
          :class="pane === item.id ? 'border-selected-accent text-action-hover' : 'border-transparent text-ink'"
          @click="pane = item.id"
        >
          {{ item.label }}
        </button>
      </div>

      <div class="relative flex min-h-0 w-full flex-1 overflow-hidden">
        <!-- LEFT in fullscreen: Editor sidebar (Figma: 1097:12231) -->
        <LivePreviewEditorSidebar
          data-tour="live-editor"
          v-if="isFullscreen"
          v-model:active-tab="activeTab"
          v-model:config="uiConfig"
          v-model:physical-config="physicalConfig"
          v-model:payment-config="paymentConfig"
          :model3d-type="model3dType"
          :machine-type="backendTypeMachine"
          :stickers="stickers"
          :machine-code="selectedMachine?.code"
          :machine-name="selectedMachine?.name"
          :fullscreen="true"
          :saving="saving"
          :has-unsaved-changes="hasUnsavedChanges"
          :dirty-tabs="dirtyTabs"
          :loading-config="loadingConfig"
          :can-use-cart="canUseCart"
          :machine-ads="machineAds"
          :loading-materials="loadingMaterials"
          @reset="handleReset"
          @discard="handleDiscardDraft"
          @save="handleSave"
          @preview-ad="openAdPreview"
          @upload-sticker="handleStickerUpload"
          @remove-sticker="handleStickerRemove"
          @download-preview="handleDownloadPreview"
        />

        <!-- PREVIEW AREA (Figma: 1097:12333 fullscreen / 1097:21735 / 1097:21523) -->
        <div
          :data-tour="isMobile ? undefined : 'live-preview-area'"
          ref="previewContainerRef"
          class="relative flex flex-1 overflow-hidden bg-selected-bg"
          :class="[
            isFullscreen ? 'flex-col items-center justify-between' : 'items-center justify-center select-none',
            pane !== 'preview' && 'max-md:hidden',
          ]"
          :style="
            isFullscreen
              ? undefined
              : 'background-image: radial-gradient(circle, rgba(148, 163, 184, 0.25) 1px, transparent 1px); background-size: 20px 20px;'
          "
        >
          <!-- Floating Top Bar: status label or breadcrumb + machine selector, and the 3D type pill -->
          <div
            class="pointer-events-none absolute inset-x-6 z-20 flex flex-wrap items-center justify-between max-md:inset-x-4 max-md:top-3"
            :class="isFullscreen ? 'top-6 gap-3' : 'top-5 gap-2.5'"
          >
            <!-- Floating Label (Figma: 1097:12341) -->
            <div
              v-if="isFullscreen"
              data-tour="live-machine"
              class="pointer-events-auto flex max-w-[360px] items-center gap-2 rounded-full border border-white/60 bg-white/85 px-4 py-2 shadow-xs backdrop-blur-md"
            >
              <LivePreviewStatus :draft="hasUnsavedChanges" :machine-label="machineLabel" />
              <!-- Quick Machine Selector dropdown -->
              <div v-if="machines.length > 1" class="relative shrink-0 flex items-center pl-1 cursor-pointer">
                <select
                  :value="selectedMachineCode"
                  class="absolute inset-0 size-full cursor-pointer opacity-0"
                  title="Pilih Mesin"
                  @change="onMachineSelectChange"
                >
                  <option v-for="m in machines" :key="m.code" :value="m.code">
                    {{ m.code }} - {{ m.name }}
                  </option>
                </select>
                <AppIcon name="line-chevron-down" class="size-3 text-ink pointer-events-none" />
              </div>
            </div>

            <div v-else class="pointer-events-auto flex flex-wrap items-center gap-2.5 max-md:w-full">
              <!-- Breadcrumb (Figma: 1097:21737) -->
              <AppBreadcrumb
                v-if="!isMobile"
                class="shrink-0 whitespace-nowrap"
                :items="[
                  { label: 'Home', to: '/' },
                  { label: 'Daftar Vending', to: '/kelola-vending' },
                  { label: 'Live Preview' },
                ]"
              />

              <!-- Machine Quick Selector Pill -->
              <div
                data-tour="live-machine"
                class="relative flex min-w-[160px] max-w-[230px] shrink-0 items-center max-md:min-h-11 max-md:w-full max-md:max-w-none gap-2 rounded-2xl border border-line bg-surface/95 px-3.5 py-2 shadow-xs backdrop-blur transition hover:border-control-border hover:bg-surface cursor-pointer select-none"
                :title="selectedMachine ? `${selectedMachine.code} - ${selectedMachine.name}` : selectedMachineCode"
              >
                <span class="shrink-0 text-xs font-semibold text-ink">Mesin:</span>
                <span class="min-w-0 flex-1 truncate text-xs font-bold text-ink-black">
                  {{ selectedMachine ? `${selectedMachine.code} - ${selectedMachine.name}` : selectedMachineCode || 'Pilih Mesin' }}
                </span>
                <AppIcon name="line-chevron-down" class="size-3.5 shrink-0 text-ink pointer-events-none" />

                <!-- Invisible native select overlay for accessible click interaction -->
                <select
                  :value="selectedMachineCode"
                  class="absolute inset-0 size-full cursor-pointer opacity-0"
                  title="Pilih Mesin"
                  @change="onMachineSelectChange"
                >
                  <option v-for="m in machines" :key="m.code" :value="m.code">
                    {{ m.code }} - {{ m.name }}
                  </option>
                </select>
              </div>
            </div>

            <div v-if="!isMobile" class="pointer-events-auto flex flex-wrap items-center" :class="isFullscreen ? 'gap-2.5' : 'gap-2'">
              <!-- 3D Model Indicator Pill (auto-resolved from backend type_machine) -->
              <div
                v-if="previewMode === '3d'"
                class="flex items-center rounded-full border border-white/70 px-3.5 py-1.5 shadow-xs backdrop-blur-md"
                :class="isFullscreen ? 'gap-2 bg-white/90' : 'gap-1.5 bg-white/95'"
                :title="backendTypeMachine ? `Tipe Mesin: ${backendTypeMachine}` : 'Default: SV 22 Chiller'"
              >
                <span class="text-[11px] font-semibold text-ink">Tipe 3D:</span>
                <span class="text-xs font-bold text-ink">{{ active3DModelMeta.shortName }}</span>
                <span
                  v-if="backendTypeMachine"
                  class="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold text-ink"
                >
                  {{ backendTypeMachine }}
                </span>
              </div>
            </div>
          </div>

          <!-- Centered Fixed View Mode Switcher Pill (Model 3D vs Layar UI Kiosk) -->
          <div
            class="pointer-events-auto absolute top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-full border border-white/70 bg-white/95 p-1 shadow-xs backdrop-blur-md whitespace-nowrap"
            :class="{ 'xl:top-6': isFullscreen }"
          >
            <button
              type="button"
              class="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer max-md:min-h-11"
              :class="previewMode === '3d' ? 'bg-action text-white shadow-xs' : 'text-ink hover:text-ink-black hover:bg-canvas'"
              @click="previewMode = '3d'"
            >
              <span>Model 3D</span>
            </button>
            <button
              type="button"
              class="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer max-md:min-h-11"
              :class="previewMode === 'screen' ? 'bg-action text-white shadow-xs' : 'text-ink hover:text-ink-black hover:bg-canvas'"
              @click="previewMode = 'screen'"
            >
              <span>Layar UI Kiosk</span>
            </button>
          </div>

          <!-- Failed load or no machine yet: says so instead of showing defaults as the machine's settings. -->
          <div
            v-if="loadError || (!loadingMachines && !machines.length && !selectedMachineCode)"
            class="pointer-events-auto absolute top-[120px] max-md:top-[128px] max-md:w-[calc(100%-2rem)] max-md:max-w-none left-1/2 z-30 flex max-w-[min(560px,calc(100%-3rem))] -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 py-3 text-sm shadow-card"
            :class="loadError ? 'border-offline-accent/30 bg-offline-bg text-offline-text' : 'border-line bg-surface text-ink'"
            :role="loadError ? 'alert' : 'status'"
          >
            <span class="min-w-0 flex-1">{{ loadError ?? 'Belum ada vending machine di akun kamu untuk dipratinjau.' }}</span>
            <button
              v-if="loadError"
              type="button"
              class="touch-target shrink-0 font-semibold underline-offset-2 hover:underline"
              @click="retryLoad"
            >
              Coba lagi
            </button>
          </div>

          <!-- 3D Vending Canvas View (v-show preserves WebGL scene & textures across mode switches) -->
          <div v-show="previewMode === '3d'" class="size-full">
            <VendingMachine3DViewer
              ref="viewer3DRef"
              :machine-name="selectedMachine?.name"
              :machine-code="selectedMachineCode || selectedMachine?.code"
              :accent-color="uiConfig.buttonColor"
              :screen-prefix="uiConfig.prefixUrl"
              :screen-reload-key="screenReloadKey"
              :model-type="model3dType"
              :initial-stickers="stickers"
              class="size-full"
            />
          </div>

          <!-- 2D Screen UI Kiosk Embed (lazy-mounted once, preserved with v-show across 3D tab switches) -->
          <template v-if="hasOpenedScreen">
            <div
              v-show="previewMode === 'screen'"
              class="relative z-10 flex size-full items-center justify-center"
              :class="isFullscreen ? 'my-auto p-8 pt-20 pb-16 overflow-hidden' : 'pt-28 pb-14 max-md:pt-32 max-md:pb-[76px]'"
            >
              <LivePreviewMachineMockup
                :config="uiConfig"
                :physical-config="physicalConfig"
                :machine-name="selectedMachine?.name"
                :machine-code="selectedMachineCode || selectedMachine?.code"
                :scale="effectiveScale"
              />
            </div>

            <!-- Floating Bottom Left: Status Label (Figma: 1097:21749) -->
            <div
              v-if="!isFullscreen"
              v-show="previewMode === 'screen'"
              class="absolute bottom-8 left-8 z-20 flex max-w-[calc(50%-180px)] max-md:bottom-4 max-md:left-4 max-md:max-w-[calc(100%-6rem)] items-center gap-2 rounded-full border border-white/60 bg-white/80 px-4 py-2 shadow-sm backdrop-blur-md"
            >
              <LivePreviewStatus :draft="hasUnsavedChanges" :machine-label="machineLabel" />
            </div>

            <!-- Floating Bottom Right: View Controls (Figma: 1097:12336 / 1097:21744) -->
            <div v-show="previewMode === 'screen'" class="absolute bottom-8 right-8 z-20 max-md:right-4 max-md:bottom-4">
              <LivePreviewControls
                :scale="scale"
                :is-fullscreen="isFullscreen"
                :can-fullscreen="!isMobile"
                @zoom-in="zoomIn"
                @zoom-out="zoomOut"
                @reset="resetZoom"
                @toggle-fullscreen="toggleFullscreen"
              />
            </div>
          </template>
        </div>

        <!-- RIGHT in standard mode: Editor sidebar (Figma: 1097:21756) -->
        <LivePreviewEditorSidebar
          :data-tour="isMobile ? undefined : 'live-editor'"
          v-if="!isFullscreen"
          :class="pane !== 'settings' && 'max-md:hidden'"
          v-model:active-tab="activeTab"
          v-model:config="uiConfig"
          v-model:physical-config="physicalConfig"
          v-model:payment-config="paymentConfig"
          :model3d-type="model3dType"
          :machine-type="backendTypeMachine"
          :stickers="stickers"
          :machine-code="selectedMachine?.code"
          :machine-name="selectedMachine?.name"
          :fullscreen="false"
          :saving="saving"
          :has-unsaved-changes="hasUnsavedChanges"
          :dirty-tabs="dirtyTabs"
          :loading-config="loadingConfig"
          :can-use-cart="canUseCart"
          :machine-ads="machineAds"
          :loading-materials="loadingMaterials"
          @reset="handleReset"
          @discard="handleDiscardDraft"
          @save="handleSave"
          @preview-ad="openAdPreview"
          @upload-sticker="handleStickerUpload"
          @remove-sticker="handleStickerRemove"
          @download-preview="handleDownloadPreview"
        />
      </div>
    </div>

    <!-- Notification Toast -->
    <AppToast v-model="toast" :variant="toastVariant" />
  </DashboardLayout>

  <ConfirmDialog
    :open="confirmDiscardOpen"
    title="Buang Perubahan Draft?"
    :message="confirmDiscardMessage"
    confirm-label="Buang Draft"
    cancel-label="Tetap di Sini"
    @confirm="confirmDiscardPrompt"
    @close="cancelDiscardPrompt"
  />

  <MediaPreviewModal
    :open="!!previewAd"
    :ad="previewAd"
    @close="previewAd = null"
  />
</template>
