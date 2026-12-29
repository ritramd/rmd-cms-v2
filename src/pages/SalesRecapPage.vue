<script setup lang="ts">
// Rekap Penjualan: settled sales of the account's machines per period, per product or per machine, over one
// shared date range (v1 pages/sales-recap/index.vue, same path and query). Not in Figma; header and filters
// follow Vending Sales (1097:20239).
import { computed, provide, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/layout/PageHeader.vue'
import RecapMachineTab from '@/components/sales-recap/RecapMachineTab.vue'
import RecapPeriodTab from '@/components/sales-recap/RecapPeriodTab.vue'
import RecapProductTab from '@/components/sales-recap/RecapProductTab.vue'
import { RECAP_DOWNLOAD_SLOT } from '@/components/sales-recap/downloadSlot'
import RecapRangePicker from '@/components/sales-recap/RecapRangePicker.vue'
import RecapTabs from '@/components/sales-recap/RecapTabs.vue'
import AppButton from '@/components/ui/AppButton.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { PRODUCT_RECAP_MAX_RANGE_DAYS, RECAP_MAX_RANGE_DAYS } from '@/services/salesRecap'
import type { RecapTab, SalesRecapGroupBy } from '@/types/salesRecap'
import {
  defaultRecapRange,
  formatCount,
  isRecapDate,
  RECAP_GROUPS,
  RECAP_TABS,
  recapRangeDays,
  shiftRecapDate,
} from '@/utils/salesRecap'

provide(RECAP_DOWNLOAD_SLOT, useTemplateRef<HTMLElement>('downloadSlot'))

const route = useRoute()
const router = useRouter()

const queryText = (key: string) => (typeof route.query[key] === 'string' ? (route.query[key] as string) : '')

const tab = ref<RecapTab>(RECAP_TABS.find((item) => item.id === queryText('tab'))?.id ?? 'period')
const groupIds = Object.keys(RECAP_GROUPS) as SalesRecapGroupBy[]
const groupBy = ref<SalesRecapGroupBy>(groupIds.find((id) => id === queryText('groupBy')) ?? 'day')
const [defaultStart, defaultEnd] = defaultRecapRange(tab.value === 'period' ? groupBy.value : 'day')
const startDate = ref(isRecapDate(queryText('startDate')) ? queryText('startDate') : defaultStart)
const endDate = ref(isRecapDate(queryText('endDate')) ? queryText('endDate') : defaultEnd)
const machineId = ref<number | null>(/^\d+$/.test(queryText('machineId')) ? Number(queryText('machineId')) : null)

// The address always describes the view on screen, so it can be reloaded or shared.
watch(
  [tab, groupBy, startDate, endDate, machineId],
  () => {
    const query: Record<string, string> = { tab: tab.value, startDate: startDate.value, endDate: endDate.value }
    if (tab.value === 'period') query.groupBy = groupBy.value
    if (tab.value === 'product' && machineId.value) query.machineId = String(machineId.value)
    void router.replace({ query })
  },
  { immediate: true },
)

// ── Range limits (the API answers 400 beyond them) ──
const maxDays = computed(() =>
  tab.value === 'period' ? RECAP_MAX_RANGE_DAYS[groupBy.value] : PRODUCT_RECAP_MAX_RANGE_DAYS,
)
const tabLabel = computed(() => RECAP_TABS.find((item) => item.id === tab.value)?.label ?? '')
/** Why the range can't be shown in this tab, or null. */
const rangeProblem = computed(() => {
  if (!startDate.value || !endDate.value) return 'Pilih tanggal awal dan tanggal akhir.'
  if (startDate.value > endDate.value) return 'Tanggal awal tidak boleh setelah tanggal akhir.'
  const days = recapRangeDays(startDate.value, endDate.value)
  if (days <= maxDays.value) return null
  const what = tab.value === 'period' ? `rekap ${RECAP_GROUPS[groupBy.value].label}` : `rekap ${tabLabel.value}`
  return `Rentang tanggal untuk ${what.toLowerCase()} maksimal ${formatCount(maxDays.value)} hari, sedangkan yang dipilih ${formatCount(days + 1)} hari.`
})

/** Keeps the end date and shortens the range to what the tab allows. */
function fixRange() {
  if (!startDate.value || !endDate.value || startDate.value > endDate.value) {
    ;[startDate.value, endDate.value] = defaultRecapRange('day')
  } else {
    startDate.value = shiftRecapDate(endDate.value, -maxDays.value)
  }
}

/** Another granularity keeps the range unless it is too short to compare or too long to load (v1). */
function changeGroup(value: SalesRecapGroupBy) {
  groupBy.value = value
  const days = recapRangeDays(startDate.value, endDate.value)
  if (days + 1 < RECAP_GROUPS[value].minDays || days > RECAP_MAX_RANGE_DAYS[value]) {
    ;[startDate.value, endDate.value] = defaultRecapRange(value)
  }
}

/** A whole year reads best per month; the shorter presets need a bar per day (v1). */
function groupForPreset(preset: string) {
  if (tab.value === 'period') groupBy.value = preset === 'thisYear' ? 'month' : 'day'
}

function showProductsOf(id: number) {
  machineId.value = id
  tab.value = 'product'
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <DashboardLayout title="Rekap Penjualan">
    <template #header>
      <PageHeader title="Rekap Penjualan">
        <RecapRangePicker v-model:start-date="startDate" v-model:end-date="endDate" @preset="groupForPreset">
          <div ref="downloadSlot" class="shrink-0 max-md:col-span-2" />
        </RecapRangePicker>
      </PageHeader>
    </template>

    <RecapTabs v-model="tab" />

    <div
      v-if="rangeProblem"
      role="status"
      class="flex flex-col gap-3 rounded-2xl border border-warning-accent/50 bg-warning-bg p-4 font-inter text-sm md:flex-row md:items-center md:justify-between md:px-6"
    >
      <div>
        <p class="font-semibold text-warning-text">Rentang tanggal belum sesuai untuk tab {{ tabLabel }}</p>
        <p class="mt-1 text-ink-black">{{ rangeProblem }}</p>
      </div>
      <AppButton class="shrink-0 justify-center max-lg:min-h-11" @click="fixRange">Sesuaikan otomatis</AppButton>
    </div>
    <!-- A tab opened before comes back as it was: same search, sort and data. -->
    <KeepAlive v-else>
      <RecapPeriodTab
        v-if="tab === 'period'"
        :start-date="startDate"
        :end-date="endDate"
        :group-by="groupBy"
        @update:group-by="changeGroup"
      />
      <RecapProductTab
        v-else-if="tab === 'product'"
        v-model:machine-id="machineId"
        :start-date="startDate"
        :end-date="endDate"
      />
      <RecapMachineTab v-else :start-date="startDate" :end-date="endDate" @drill="showProductsOf" />
    </KeepAlive>
  </DashboardLayout>
</template>
