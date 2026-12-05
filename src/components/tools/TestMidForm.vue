<script setup lang="ts">
// Gateway, MID, TID and amount for a test QRIS (v1 pages/tools/test-mid form).
import { computed, ref, useId } from 'vue'
import { fieldHintClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { TestMidProvider, TestMidProviderOption, TestMidRequest } from '@/types/testMid'

defineProps<{
  busy?: boolean
  /** A QR is showing, so "Reset" clears it. */
  hasResult?: boolean
}>()

const emit = defineEmits<{
  generate: [request: TestMidRequest]
  reset: []
}>()

const PROVIDERS: TestMidProviderOption[] = [
  { value: 'midtrans', label: 'Midtrans (QRIS)', midPlaceholder: 'Mid-server-xxxx (Server Key / MID)', tidPlaceholder: 'TID (opsional)', hint: 'Gunakan Server Key Midtrans sebagai MID.' },
  { value: 'nobu', label: 'Nobu Bank (SNAP BI)', midPlaceholder: 'Merchant ID Nobu (misal: 93600xxx)', tidPlaceholder: 'Terminal ID Nobu (wajib jika ada)', hint: 'SNAP BI QRIS MPM Nobu Bank.' },
  { value: 'mandiri', label: 'Bank Mandiri (SNAP BI)', midPlaceholder: 'Merchant ID Mandiri', tidPlaceholder: 'Terminal ID Mandiri', hint: 'SNAP BI QRIS MPM Bank Mandiri.' },
  { value: 'cimb_snap', label: 'CIMB SNAP', midPlaceholder: 'Merchant ID CIMB', tidPlaceholder: 'Terminal ID CIMB', hint: 'SNAP BI QRIS Bank CIMB Niaga.' },
  { value: 'pospay', label: 'PosPay', midPlaceholder: 'Terminal / MID PosPay', tidPlaceholder: 'TID PosPay (opsional)', hint: 'QRIS PosPay Payment Gateway.' },
]
const DEFAULT_AMOUNT = 1000

const provider = ref<TestMidProvider>('midtrans')
const mid = ref('')
const tid = ref('')
const amount = ref(DEFAULT_AMOUNT)
const id = useId()

const info = computed(() => PROVIDERS.find((p) => p.value === provider.value) ?? PROVIDERS[0])

function submit() {
  if (!mid.value.trim() || amount.value < 1) return
  emit('generate', { provider: provider.value, mid: mid.value.trim(), tid: tid.value.trim(), amount: amount.value })
}

function reset() {
  mid.value = ''
  tid.value = ''
  amount.value = DEFAULT_AMOUNT
  emit('reset')
}

const input = [fieldHintClass, fieldStateClass(false), 'h-10 text-sm']
</script>

<template>
  <form class="flex flex-col gap-5 rounded-2xl bg-surface p-6 shadow-card" @submit.prevent="submit">
    <h2 class="text-lg font-bold text-ink-strong">Generate Test QR</h2>
    <label class="flex flex-col gap-1">
      <span :class="fieldLabelClass">Payment Gateway</span>
      <AppSelect v-model="provider" :class="input">
        <option v-for="p in PROVIDERS" :key="p.value" :value="p.value">{{ p.label }}</option>
      </AppSelect>
      <span class="text-xs text-ink-muted">{{ info.hint }}</span>
    </label>
    <label class="flex flex-col gap-1">
      <span :class="fieldLabelClass">MID *</span>
      <input v-model="mid" type="text" :placeholder="info.midPlaceholder" required autocomplete="off" :class="input" />
    </label>
    <label class="flex flex-col gap-1">
      <span :class="fieldLabelClass">TID</span>
      <input v-model="tid" type="text" :placeholder="info.tidPlaceholder" autocomplete="off" :class="input" />
    </label>
    <label class="flex flex-col gap-1">
      <span :id="`${id}-amount`" :class="fieldLabelClass">Nominal (Rp)</span>
      <input v-model.number="amount" type="number" min="1" :aria-labelledby="`${id}-amount`" :class="input" />
    </label>
    <div class="flex justify-end gap-3">
      <AppButton v-if="hasResult" icon="line-rotate-ccw" :disabled="busy" @click="reset">Reset</AppButton>
      <AppButton variant="primary" type="submit" :disabled="busy || !mid.trim()">
        {{ busy ? 'Membuat QR…' : 'Generate QR' }}
      </AppButton>
    </div>
  </form>
</template>
