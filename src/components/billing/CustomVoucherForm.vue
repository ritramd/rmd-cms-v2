<script setup lang="ts">
// "Tagihan Custom" form (v1 pages/billing-custom): client, machines, months and package give the list price;
// the offer plus PPN and MDR is what the voucher is worth. PPN is 12% of 11/12 of the offer,
// computed as 11/100: the two steps in floating point came out Rp 1 short.
import { computed, ref, useId, watch } from 'vue'
import BillingMachinePicker from '@/components/billing/BillingMachinePicker.vue'
import ClientSearchField from '@/components/billing/ClientSearchField.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { ApiError } from '@/services/api'
import { createSubscriptionVoucher, fetchBillingMachines } from '@/services/billing'
import type { BillingMachine, CreateSubscriptionVoucherPayload, SubscriptionPackage } from '@/types/billing'
import type { MineClient } from '@/types/salesVoucher'
import { formatCurrencyInput, formatRupiah, parseCurrencyInput } from '@/utils/format'
import { DPP_LABEL, dppNilaiLain, PACKAGE_PRICES, PPN_LABEL, PPN_NOTE } from '@/utils/selfBilling'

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
  machinesLoading.value = client !== 0
  if (!client) return
  // An answer for a client that isn't picked any more is ignored: its machines would go under the new one.
  try {
    const list = await fetchBillingMachines(client)
    if (client === clientId.value) machines.value = list
  } catch (err) {
    if (client === clientId.value) emit('failed', err instanceof ApiError ? err.message : 'Gagal memuat mesin client.')
  } finally {
    if (client === clientId.value) machinesLoading.value = false
  }
})

const listPrice = computed(() => months.value * PACKAGE_PRICES[pkg.value] * selected.value.length)
const offer = computed(() => parseCurrencyInput(offerText.value))
const mdr = computed(() => parseCurrencyInput(mdrText.value))
const ppn = computed(() => Math.floor((offer.value * 11) / 100))
const total = computed(() => (offer.value ? offer.value + ppn.value + mdr.value : 0))
/** How the total compares with the list price, in percent; null until both are known. */
const discount = computed(() => {
  if (!listPrice.value || !total.value) return null
  const percent = 100 - (total.value / listPrice.value) * 100
  const text = Math.abs(percent).toLocaleString('id-ID', { maximumFractionDigits: 2 })
  return percent >= 0 ? `Diskon ${text}% dari harga normal` : `${text}% di atas harga normal`
})
/** What still has to be filled in before the voucher can be made. */
const missing = computed(() =>
  [
    !clientId.value && 'client',
    !selected.value.length && 'mesin',
    !(months.value >= 1) && 'durasi',
    !total.value && 'penawaran',
  ].filter((name) => typeof name === 'string'),
)
const valid = computed(() => !missing.value.length)

/** Keeps the digits only and writes them back, so the field can't show anything the total doesn't count. */
function setAmount(field: 'offer' | 'mdr', event: Event) {
  const target = event.target as HTMLInputElement
  const text = formatCurrencyInput(target.value)
  if (field === 'offer') offerText.value = text
  else mdrText.value = text
  target.value = text
}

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

const input = [fieldClass, fieldStateClass(false), 'h-10 text-sm']
const cardClass = 'flex min-w-0 flex-col gap-5 rounded-2xl bg-surface p-4 shadow-card md:p-6'
const rowClass = 'flex items-baseline justify-between gap-4'
</script>

<template>
  <form class="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" @submit.prevent="submit">
    <section :class="cardClass">
      <h2 class="text-lg font-bold text-ink-black">Client dan mesin</h2>

      <div class="flex flex-col gap-2">
        <span :id="`${id}-client`" :class="fieldLabelClass">Client *</span>
        <ClientSearchField v-model="clientId" :clients="clients" :labelledby="`${id}-client`" />
      </div>

      <p v-if="!clientId" class="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink">
        Pilih client untuk melihat mesinnya.
      </p>
      <div v-else-if="machinesLoading" class="flex flex-col gap-2" aria-busy="true">
        <span class="sr-only">Memuat mesin…</span>
        <div v-for="n in 3" :key="n" class="h-14 animate-pulse rounded-xl bg-surface-muted" />
      </div>
      <p v-else-if="!machines.length" class="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink">
        Client ini belum punya mesin.
      </p>
      <BillingMachinePicker
        v-else
        v-model="selected"
        :machines="machines"
        :selected-count="selected.length"
        :searchable="machines.length > 6"
      />

      <div class="grid gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-2">
          <span :class="fieldLabelClass">Paket *</span>
          <AppSelect v-model="pkg" :class="input">
            <option v-for="p in PACKAGES" :key="p.value" :value="p.value">
              {{ p.label }} ({{ formatRupiah(PACKAGE_PRICES[p.value]) }} per bulan)
            </option>
          </AppSelect>
        </label>
        <label class="flex flex-col gap-2">
          <span :class="fieldLabelClass">Durasi (bulan) *</span>
          <input v-model.number="months" type="number" min="1" max="24" required :class="input" />
        </label>
      </div>
    </section>

    <section :class="cardClass" class="xl:sticky xl:top-6">
      <h2 class="text-lg font-bold text-ink-black">Harga voucher</h2>

      <div class="rounded-xl bg-surface-muted p-4 text-sm">
        <div :class="rowClass">
          <span class="text-ink">Harga normal</span>
          <span class="font-semibold whitespace-nowrap text-ink-black tabular-nums">{{ formatRupiah(listPrice) }}</span>
        </div>
        <p class="mt-1 text-xs text-ink">
          {{ selected.length }} mesin × {{ months || 0 }} bulan × {{ formatRupiah(PACKAGE_PRICES[pkg]) }}
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-2">
          <span :class="fieldLabelClass">Penawaran *</span>
          <span class="relative block">
            <span class="pointer-events-none absolute inset-y-0 left-[13px] flex items-center font-inter text-sm text-ink" aria-hidden="true">Rp</span>
            <input
              :value="offerText"
              inputmode="numeric"
              placeholder="0"
              autocomplete="off"
              :class="[...input, 'pl-10 text-right tabular-nums']"
              @input="setAmount('offer', $event)"
            />
          </span>
        </label>
        <label class="flex flex-col gap-2">
          <span :class="fieldLabelClass">MDR fee</span>
          <span class="relative block">
            <span class="pointer-events-none absolute inset-y-0 left-[13px] flex items-center font-inter text-sm text-ink" aria-hidden="true">Rp</span>
            <input
              :value="mdrText"
              inputmode="numeric"
              placeholder="0"
              autocomplete="off"
              :class="[...input, 'pl-10 text-right tabular-nums']"
              @input="setAmount('mdr', $event)"
            />
          </span>
        </label>
      </div>

      <dl class="flex flex-col gap-3 text-sm tabular-nums">
        <div :class="rowClass">
          <dt class="text-ink">Penawaran (sebelum pajak)</dt>
          <dd class="whitespace-nowrap text-ink-black">{{ formatRupiah(offer) }}</dd>
        </div>
        <div :class="rowClass">
          <dt class="text-ink">{{ DPP_LABEL }}</dt>
          <dd class="whitespace-nowrap text-ink">{{ formatRupiah(dppNilaiLain(offer)) }}</dd>
        </div>
        <div :class="rowClass">
          <dt class="text-ink">{{ PPN_LABEL }}</dt>
          <dd class="whitespace-nowrap text-ink-black">+ {{ formatRupiah(ppn) }}</dd>
        </div>
        <div :class="rowClass">
          <dt class="text-ink">MDR fee</dt>
          <dd class="whitespace-nowrap text-ink-black">+ {{ formatRupiah(mdr) }}</dd>
        </div>
        <div :class="rowClass" class="border-t border-line pt-3">
          <dt class="font-bold text-ink-black">Total voucher</dt>
          <dd class="text-xl font-bold whitespace-nowrap text-action-hover">{{ formatRupiah(total) }}</dd>
        </div>
      </dl>
      <p class="-mt-3 text-xs text-ink">{{ PPN_NOTE }}</p>
      <p v-if="discount" class="-mt-3 text-right text-xs text-ink">{{ discount }}</p>

      <div class="flex flex-col gap-2">
        <AppButton variant="primary" type="submit" class="w-full justify-center" :disabled="!valid || sending">
          {{ sending ? 'Membuat…' : 'Buat Voucher' }}
        </AppButton>
        <p v-if="missing.length" class="text-center text-xs text-ink">Belum diisi: {{ missing.join(', ') }}.</p>
      </div>
    </section>
  </form>
</template>
