<script setup lang="ts">
// "Buat Voucher" (v1 pages/sales-voucher create tab): fixed or percent discount (percent needs a cap), uses,
// optional validity window and notes. dev picks the owner client; others create for their main client.
import { computed, ref, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { MineClient, NewVoucherPayload, VoucherDiscountType } from '@/types/salesVoucher'
import { fromDateTimeInput } from '@/utils/format'

const props = defineProps<{
  open: boolean
  /** dev: owner picker; empty hides it and `defaultOwner` is used. */
  clients: MineClient[]
  defaultOwner: number
  submitting?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: NewVoucherPayload]
}>()

const ownerId = ref(0)
const code = ref('')
const discountType = ref<VoucherDiscountType>('fixed_amount')
const discountValue = ref<number | null>(null)
const maxDiscount = ref<number | null>(null)
const maxUses = ref(1)
/** datetime-local values */
const validFrom = ref('')
const validUntil = ref('')
const notes = ref('')
const tried = ref(false)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    ownerId.value = props.clients.length ? 0 : props.defaultOwner
    code.value = ''
    discountType.value = 'fixed_amount'
    discountValue.value = null
    maxDiscount.value = null
    maxUses.value = 1
    validFrom.value = ''
    validUntil.value = ''
    notes.value = ''
    tried.value = false
  },
)
// The clients can arrive while the form is open: the owner has to be picked then, not silently the account itself.
watch(
  () => props.clients,
  (clients) => {
    if (props.open && clients.length && !clients.some((c) => c.id === ownerId.value)) ownerId.value = 0
  },
)

const errors = computed(() => ({
  owner: !ownerId.value ? 'Pilih client pemilik voucher.' : '',
  value: !discountValue.value || discountValue.value < 1 ? 'Isi nilai diskon.' : '',
  cap: discountType.value === 'percentage' && !maxDiscount.value ? 'Voucher persen butuh batas potongan.' : '',
  uses: maxUses.value < 1 ? 'Minimal 1 kali pemakaian.' : '',
  range: validFrom.value && validUntil.value && validUntil.value < validFrom.value ? 'Tanggal akhir sebelum tanggal mulai.' : '',
}))
const valid = computed(() => Object.values(errors.value).every((e) => !e))

const positive = (value: string) => {
  const n = Math.floor(Number(value))
  return Number.isNaN(n) || n < 1 ? null : n
}

function submit() {
  tried.value = true
  if (!valid.value || !discountValue.value) return
  emit('submit', {
    ownerUserId: ownerId.value,
    code: code.value.trim().toUpperCase() || undefined,
    discountType: discountType.value,
    discountValue: discountValue.value,
    maxDiscountAmount: discountType.value === 'percentage' ? (maxDiscount.value ?? undefined) : undefined,
    maxUses: maxUses.value,
    validFrom: fromDateTimeInput(validFrom.value) ?? undefined,
    validUntil: fromDateTimeInput(validUntil.value) ?? undefined,
    notes: notes.value.trim() || undefined,
  })
}

const input = (invalid = false) => [fieldClass, fieldStateClass(tried.value && invalid), 'h-10 text-sm']
const errorText = 'text-xs text-critical-text'
</script>

<template>
  <AppModal :open="open" title="Buat Voucher" :busy="submitting" width="w-[600px]" @close="emit('close')">
    <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <label v-if="clients.length" class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Owner / Client *</span>
        <AppSelect v-model="ownerId" :class="input(!!errors.owner)">
          <option :value="0" disabled>Pilih client</option>
          <option v-for="c in clients" :key="c.id" :value="c.id">{{ c.name }}</option>
        </AppSelect>
        <span v-if="tried && errors.owner" :class="errorText">{{ errors.owner }}</span>
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Kode Voucher</span>
        <input v-model="code" type="text" placeholder="Kosongkan untuk dibuat otomatis" data-autofocus :class="input()" />
      </label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Tipe Diskon</span>
          <AppSelect v-model="discountType" :class="input()">
            <option value="fixed_amount">Nominal (Rp)</option>
            <option value="percentage">Persen (%)</option>
          </AppSelect>
        </label>
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Nilai Diskon *</span>
          <input
            :value="discountValue ?? ''"
            type="number"
            min="1"
            :max="discountType === 'percentage' ? 100 : undefined"
            :placeholder="discountType === 'fixed_amount' ? 'Rp' : '%'"
            :class="input(!!errors.value)"
            @input="discountValue = positive(($event.target as HTMLInputElement).value)"
          />
          <span v-if="tried && errors.value" :class="errorText">{{ errors.value }}</span>
        </label>
        <label v-if="discountType === 'percentage'" class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Maks. Potongan (Rp) *</span>
          <input
            :value="maxDiscount ?? ''"
            type="number"
            min="1"
            :class="input(!!errors.cap)"
            @input="maxDiscount = positive(($event.target as HTMLInputElement).value)"
          />
          <span v-if="tried && errors.cap" :class="errorText">{{ errors.cap }}</span>
        </label>
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Maks. Pemakaian *</span>
          <input
            :value="maxUses"
            type="number"
            min="1"
            :class="input(!!errors.uses)"
            @input="maxUses = positive(($event.target as HTMLInputElement).value) ?? 0"
          />
          <span v-if="tried && errors.uses" :class="errorText">{{ errors.uses }}</span>
        </label>
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Berlaku Mulai</span>
          <input v-model="validFrom" type="datetime-local" :class="input()" />
        </label>
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Berlaku Hingga</span>
          <input v-model="validUntil" type="datetime-local" :min="validFrom || undefined" :class="input(!!errors.range)" />
          <span v-if="errors.range" :class="errorText">{{ errors.range }}</span>
        </label>
      </div>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Catatan</span>
        <textarea
          v-model="notes"
          rows="2"
          class="w-full rounded-lg border border-control-border bg-surface-muted px-[13px] py-2 font-inter text-sm text-ink outline-none focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
        />
      </label>

      <p v-if="error" role="alert" class="text-sm text-offline-text">{{ error }}</p>

      <div class="flex justify-end gap-3">
        <AppButton :disabled="submitting" @click="emit('close')">Batalkan</AppButton>
        <AppButton type="submit" variant="primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : 'Buat Voucher' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
