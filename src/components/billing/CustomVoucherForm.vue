<script setup lang="ts">
// "Tagihan Custom" form (v1 pages/billing-custom): client, machines, months and package give the list price;
// the offer plus PPN and MDR is what the voucher is worth. PPN follows v1: 12% of 11/12 of the offer.
import { computed, ref, useId, watch } from 'vue'
import BillingMachinePicker from '@/components/billing/BillingMachinePicker.vue'
import { fieldHintClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { ApiError } from '@/services/api'
import { createSubscriptionVoucher, fetchBillingMachines } from '@/services/billing'
import type { BillingMachine, CreateSubscriptionVoucherPayload, SubscriptionPackage } from '@/types/billing'
import type { MineClient } from '@/types/salesVoucher'
import { formatCurrencyInput, formatRupiah, parseCurrencyInput } from '@/utils/format'
import { PACKAGE_PRICES } from '@/utils/selfBilling'

defineProps<{
  clients: MineClient[]
}>()

const emit = defineEmits<{
  created: [code: string | null]
  failed: [message: string]
}>()

const PACKAGES: { value: SubscriptionPackage; label: CreateSubscriptionVoucherPayload['subscription_level'] }[] = [
  { value: 'starter', label: 'Starter' },
  { value: 'pro', label: 'Pro' },
  { value: 'priority', label: 'Priority' },
]

const clientId = ref(0)
const machines = ref<BillingMachine[]>([])
const machinesLoading = ref(false)
const selected = ref<number[]>([])
const months = ref(3)
const pkg = ref<SubscriptionPackage>('starter')
const offerText = ref('')
const mdrText = ref('')
const sending = ref(false)
const id = useId()

watch(clientId, async (client) => {
  selected.value = []
  machines.value = []
  if (!client) return
  machinesLoading.value = true
  try {
    machines.value = await fetchBillingMachines(client)
  } catch (err) {
    emit('failed', err instanceof ApiError ? err.message : 'Gagal memuat mesin client.')
  } finally {
    machinesLoading.value = false
  }
})

const listPrice = computed(() => months.value * PACKAGE_PRICES[pkg.value] * selected.value.length)
const offer = computed(() => parseCurrencyInput(offerText.value))
const mdr = computed(() => parseCurrencyInput(mdrText.value))
const ppn = computed(() => Math.floor(((offer.value * 11) / 12) * 0.12))
const total = computed(() => (offer.value ? offer.value + ppn.value + mdr.value : 0))
const discount = computed(() =>
  listPrice.value && total.value ? (100 - (total.value / listPrice.value) * 100).toFixed(2) : '0.00',
)
const valid = computed(() => Boolean(clientId.value && selected.value.length && months.value >= 1 && total.value))

async function submit() {
  if (!valid.value || sending.value) return
  sending.value = true
  try {
    const code = await createSubscriptionVoucher({
      clientId: clientId.value,
      billingAmount: total.value,
      duration: months.value,
      vmId: selected.value.map(String),
      subscription_level: PACKAGES.find((p) => p.value === pkg.value)?.label ?? 'Starter',
    })
    clientId.value = 0
    months.value = 3
    pkg.value = 'starter'
    offerText.value = ''
    mdrText.value = ''
    emit('created', code)
  } catch (err) {
    emit('failed', err instanceof ApiError ? err.message : 'Gagal membuat voucher.')
  } finally {
    sending.value = false
  }
}

const input = [fieldHintClass, fieldStateClass(false), 'h-10 text-sm']
const rowClass = 'flex items-center justify-between gap-4 text-sm'
</script>

<template>
  <form class="flex flex-col gap-5 rounded-2xl bg-surface p-6 shadow-card" @submit.prevent="submit">
    <h2 class="text-lg font-bold text-ink-strong">Buat Voucher Subscription</h2>

    <label class="flex flex-col gap-1">
      <span :class="fieldLabelClass">Client *</span>
      <AppSelect v-model="clientId" :class="input">
        <option :value="0" disabled>Pilih client</option>
        <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }}</option>
      </AppSelect>
    </label>

    <p v-if="machinesLoading" class="text-sm text-ink-muted">Memuat mesin…</p>
    <BillingMachinePicker
      v-else-if="clientId"
      v-model="selected"
      :machines="machines"
      :outstanding="new Map()"
      :required-ids="new Set()"
      :selected-count="selected.length"
    />

    <div class="grid gap-4 sm:grid-cols-2">
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Durasi (Bulan) *</span>
        <input v-model.number="months" type="number" min="1" max="24" :class="input" />
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Paket *</span>
        <AppSelect v-model="pkg" :class="input">
          <option v-for="p in PACKAGES" :key="p.value" :value="p.value">{{ p.label }}</option>
        </AppSelect>
      </label>
    </div>

    <div class="flex flex-col gap-3 rounded-xl bg-surface-muted p-4">
      <div :class="rowClass">
        <span class="text-ink-muted">
          Harga normal: {{ selected.length }} mesin × {{ months }} bulan × {{ formatRupiah(PACKAGE_PRICES[pkg]) }}
        </span>
        <span class="font-semibold text-ink-strong">{{ formatRupiah(listPrice) }}</span>
      </div>
      <label :class="rowClass">
        <span :class="fieldLabelClass" :id="`${id}-offer`">Penawaran *</span>
        <input
          :value="offerText"
          inputmode="numeric"
          placeholder="Rp 0"
          :aria-labelledby="`${id}-offer`"
          :class="[...input, 'max-w-56 text-right']"
          @input="offerText = formatCurrencyInput(($event.target as HTMLInputElement).value)"
        />
      </label>
      <div :class="rowClass">
        <span class="text-ink-muted">PPN 12%</span>
        <span class="font-semibold text-success-strong">{{ formatRupiah(ppn) }}</span>
      </div>
      <label :class="rowClass">
        <span :class="fieldLabelClass" :id="`${id}-mdr`">MDR Fee</span>
        <input
          :value="mdrText"
          inputmode="numeric"
          placeholder="Rp 0"
          :aria-labelledby="`${id}-mdr`"
          :class="[...input, 'max-w-56 text-right']"
          @input="mdrText = formatCurrencyInput(($event.target as HTMLInputElement).value)"
        />
      </label>
      <div :class="rowClass" class="border-t border-line-soft pt-3">
        <span class="font-bold text-ink-strong">Total Voucher</span>
        <span class="text-lg font-bold text-ink-strong">{{ formatRupiah(total) }}</span>
      </div>
      <p class="text-right text-xs text-ink-muted">Diskon dari harga normal: {{ discount }}%</p>
    </div>

    <div class="flex justify-end">
      <AppButton variant="primary" type="submit" :disabled="!valid || sending">
        {{ sending ? 'Membuat…' : 'Buat Voucher' }}
      </AppButton>
    </div>
  </form>
</template>
