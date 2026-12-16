<script setup lang="ts">
// Figma: Add New Flashsale Category (1097:39190 / 1097:39795) and Edit Campaign (1097:36127). A campaign's name,
// schedule and discount; "Save & Continue Add Items" saves it and the page opens its items (1097:36852).
// Validation follows v1 (components/flashsale/modal-add.vue) plus the name; the backend checks the same.
import { reactive, ref, useId, watch } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import SheetError from '@/components/ui/SheetError.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'
import type { FlashsaleCampaign, FlashsaleCampaignInput } from '@/types/flashsale'

const props = defineProps<{
  open: boolean
  /** The campaign being edited; none for a new one. */
  campaign?: FlashsaleCampaign | null
  busy?: boolean
  /** Why saving failed (from the server). */
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [input: FlashsaleCampaignInput]
}>()

const DAYS_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
const nameId = useId()
const { isMobile } = useBreakpoint()

const form = reactive({
  name: '',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  days: [] as string[],
  discountValue: null as number | null,
})

const errorMessage = ref<string | null>(null)

function toggleDay(day: string) {
  const idx = form.days.indexOf(day)
  if (idx >= 0) form.days.splice(idx, 1)
  else form.days.push(day)
}

function reset() {
  const c = props.campaign
  form.name = c?.name ?? ''
  form.startDate = c?.start_date ?? ''
  form.endDate = c?.end_date ?? ''
  form.startTime = c?.start_hour ?? ''
  form.endTime = c?.end_hour ?? ''
  form.days = c ? [...c.days] : [...DAYS_LIST]
  form.discountValue = c?.amount ?? null
  errorMessage.value = null
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) reset()
  },
  // Immediate: opened through a link (?action=add) it's mounted already open.
  { immediate: true },
)

function validate(): string | null {
  if (!form.name.trim()) return 'Nama flashsale diperlukan!'
  if (!form.startDate) return 'Tanggal mulai diperlukan!'
  if (!form.endDate) return 'Tanggal berakhir diperlukan!'
  if (form.endDate < form.startDate) return 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
  if (!form.startTime) return 'Jam mulai diperlukan!'
  if (!form.endTime) return 'Jam berakhir diperlukan!'
  if (!form.days.length) return 'Pilih minimal satu hari.'
  const amount = form.discountValue
  if (amount === null || !Number.isInteger(amount) || amount < 1 || amount > 99) return 'Diskon harus antara 1 dan 99 persen.'
  return null
}

function submit() {
  errorMessage.value = validate()
  if (errorMessage.value) return
  emit('submit', {
    name: form.name.trim(),
    start_date: form.startDate,
    end_date: form.endDate,
    start_hour: form.startTime,
    end_hour: form.endTime,
    // In the week's order, as v1 sends them.
    days: DAYS_LIST.filter((day) => form.days.includes(day)),
    amount: form.discountValue!,
  })
}
</script>

<template>
  <AppModal
    :open="open"
    :title="campaign ? 'Edit Campaign' : 'Add New Flashsale Category'"
    width="w-[900px]"
    tall
    :busy="busy"
    @close="emit('close')"
  >

    <form class="flex flex-col gap-6 max-md:min-h-full" novalidate @submit.prevent="submit">
      <!-- Flashsale Name -->
      <div class="flex flex-col gap-1.5">
        <label :for="nameId" class="font-inter text-xs font-bold uppercase tracking-wider text-ink">
          Flashsale Name
        </label>
        <input
          :id="nameId"
          v-model="form.name"
          type="text"
          maxlength="100"
          placeholder="Flashsale 1"
          class="h-11 w-full rounded-xl border border-control-border bg-surface px-3.5 text-sm font-medium text-ink focus:border-action-hover focus:outline-none focus:ring-1 focus:ring-action-hover shadow-sm"
        />
      </div>

      <!-- Date Range -->
      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label class="font-inter text-xs font-medium text-ink">
            Start Date
          </label>
          <div class="relative flex items-center">
            <span class="pointer-events-none absolute left-3.5 text-ink">
              <svg width="15" height="15" viewBox="0 0 13.5 15" fill="none">
                <path d="M1.5 15C1.0875 15 0.734375 14.8531 0.440625 14.5594C0.146875 14.2656 0 13.9125 0 13.5V3C0 2.5875 0.146875 2.23438 0.440625 1.94062C0.734375 1.64687 1.0875 1.5 1.5 1.5H2.25V0H3.75V1.5H9.75V0H11.25V1.5H12C12.4125 1.5 12.7656 1.64687 13.0594 1.94062C13.3531 2.23438 13.5 2.5875 13.5 3V13.5C13.5 13.9125 13.3531 14.2656 13.0594 14.5594C12.7656 14.8531 12.4125 15 12 15H1.5ZM1.5 13.5H12V6H1.5V13.5ZM1.5 4.5H12V3H1.5V4.5Z" fill="#94A3B8" />
              </svg>
            </span>
            <input
              v-model="form.startDate"
              type="date"
              class="h-11 w-full rounded-xl border border-control-border bg-surface pl-10 pr-3 text-sm font-medium text-ink focus:border-action-hover focus:outline-none focus:ring-1 focus:ring-action-hover shadow-sm"
            />
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="font-inter text-xs font-medium text-ink">
            End Date
          </label>
          <div class="relative flex items-center">
            <span class="pointer-events-none absolute left-3.5 text-ink">
              <svg width="15" height="15" viewBox="0 0 13.5 15" fill="none">
                <path d="M1.5 15C1.0875 15 0.734375 14.8531 0.440625 14.5594C0.146875 14.2656 0 13.9125 0 13.5V3C0 2.5875 0.146875 2.23438 0.440625 1.94062C0.734375 1.64687 1.0875 1.5 1.5 1.5H2.25V0H3.75V1.5H9.75V0H11.25V1.5H12C12.4125 1.5 12.7656 1.64687 13.0594 1.94062C13.3531 2.23438 13.5 2.5875 13.5 3V13.5C13.5 13.9125 13.3531 14.2656 13.0594 14.5594C12.7656 14.8531 12.4125 15 12 15H1.5ZM1.5 13.5H12V6H1.5V13.5ZM1.5 4.5H12V3H1.5V4.5Z" fill="#94A3B8" />
              </svg>
            </span>
            <input
              v-model="form.endDate"
              type="date"
              class="h-11 w-full rounded-xl border border-control-border bg-surface pl-10 pr-3 text-sm font-medium text-ink focus:border-action-hover focus:outline-none focus:ring-1 focus:ring-action-hover shadow-sm"
            />
          </div>
        </div>
      </div>

      <!-- Time Range -->
      <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label class="font-inter text-xs font-medium text-ink">
            Start Time
          </label>
          <div class="relative flex items-center">
            <span class="pointer-events-none absolute left-3.5 text-ink">
              <AppIcon name="clock" class="size-4" />
            </span>
            <input
              v-model="form.startTime"
              type="time"
              class="h-11 w-full rounded-xl border border-control-border bg-surface pl-10 pr-3 text-sm font-medium text-ink focus:border-action-hover focus:outline-none focus:ring-1 focus:ring-action-hover shadow-sm"
            />
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="font-inter text-xs font-medium text-ink">
            End Time
          </label>
          <div class="relative flex items-center">
            <span class="pointer-events-none absolute left-3.5 text-ink">
              <AppIcon name="clock" class="size-4" />
            </span>
            <input
              v-model="form.endTime"
              type="time"
              class="h-11 w-full rounded-xl border border-control-border bg-surface pl-10 pr-3 text-sm font-medium text-ink focus:border-action-hover focus:outline-none focus:ring-1 focus:ring-action-hover shadow-sm"
            />
          </div>
        </div>
      </div>

      <!-- Days Applied -->
      <div class="flex flex-col gap-2">
        <label class="font-inter text-xs font-bold uppercase tracking-wider text-ink">
          DAYS APPLIED
        </label>
        <div class="flex flex-wrap items-center gap-6 pt-1 max-md:gap-x-6 max-md:gap-y-0 max-md:pt-0">
          <label
            v-for="day in DAYS_LIST"
            :key="day"
            class="flex cursor-pointer items-center gap-2 font-inter text-sm text-ink max-md:min-h-11"
          >
            <AppCheckbox
              :label="`Pilih hari ${day}`"
              :model-value="form.days.includes(day)"
              @update:model-value="toggleDay(day)"
            />
            <span>{{ day }}</span>
          </label>
        </div>
      </div>

      <!-- Discount Value -->
      <div class="flex flex-col gap-1.5">
        <label class="font-inter text-xs font-bold uppercase tracking-wider text-ink">
          Discount Value
        </label>
        <div class="relative flex w-36 items-center">
          <input
            v-model.number="form.discountValue"
            type="number"
            min="1"
            max="99"
            step="1"
            placeholder="0"
            class="h-11 w-full rounded-xl border border-control-border bg-surface pl-3.5 pr-11 text-sm font-medium text-ink focus:border-action-hover focus:outline-none focus:ring-1 focus:ring-action-hover shadow-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span
            class="pointer-events-none absolute right-0 flex h-full w-10 items-center justify-center rounded-r-xl border-l border-line bg-surface-muted text-xs font-semibold text-ink"
          >
            %
          </span>
        </div>
      </div>

      <p v-if="errorMessage || error" role="alert" class="max-md:hidden text-sm text-offline-text">
        {{ errorMessage || error }}
      </p>

      <!-- Footer Buttons -->
      <div class="sheet-footer sticky -bottom-(--modal-pb) -mx-4 md:-mx-6 -mb-(--modal-pb) flex items-center justify-end gap-3 px-4 md:px-6 py-4 border-t border-line/40 bg-surface z-10 max-md:mt-auto">
        <SheetError :message="errorMessage || error" />
        <AppButton type="button" :disabled="busy" @click="emit('close')">
          {{ isMobile ? 'Batal' : 'Cancel' }}
        </AppButton>
        <AppButton type="submit" variant="primary" :disabled="busy">
          {{ busy ? 'Menyimpan…' : isMobile ? 'Simpan & Lanjut' : 'Save & Continue Add Items' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
