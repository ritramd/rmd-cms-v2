<script setup lang="ts">
// Edit a machine's owner and subscription end (v1 pages/subscription-management inline edits, as one dialog).
import { ref, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { SubscriptionMachine } from '@/types/admin'
import type { ListParent } from '@/types/user'

const props = defineProps<{
  machine: SubscriptionMachine | null
  owners: ListParent[]
  submitting?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  /** Only the fields that changed are set. */
  submit: [changes: { ownerId?: number | null; endDate?: string | null }]
}>()

const ownerId = ref(0)
const endDate = ref('')

watch(
  () => props.machine,
  (m) => {
    if (!m) return
    ownerId.value = m.parent_id ?? 0
    endDate.value = m.subscription_end_date?.slice(0, 10) ?? ''
  },
  { immediate: true },
)

function submit() {
  const m = props.machine
  if (!m) return
  const changes: { ownerId?: number | null; endDate?: string | null } = {}
  if ((m.parent_id ?? 0) !== ownerId.value) changes.ownerId = ownerId.value || null
  if ((m.subscription_end_date?.slice(0, 10) ?? '') !== endDate.value) changes.endDate = endDate.value || null
  emit('submit', changes)
}

const input = [fieldClass, fieldStateClass(false), 'h-10 text-sm']
</script>

<template>
  <AppModal
    :open="machine !== null"
    :title="`Ubah ${machine?.code ?? ''}`"
    :busy="submitting"
    width="w-[480px]"
    @close="emit('close')"
  >
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <p class="text-sm text-ink-muted">{{ machine?.name }}</p>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Owner</span>
        <AppSelect v-model="ownerId" :class="input">
          <option :value="0">Tanpa owner</option>
          <option v-for="o in owners" :key="o.id" :value="o.id">{{ o.name }}</option>
        </AppSelect>
      </label>
      <label class="flex flex-col gap-1">
        <span :class="fieldLabelClass">Subscription Berakhir</span>
        <input v-model="endDate" type="date" :class="input" />
        <span class="text-xs text-ink-muted">Kosongkan untuk menghapus tanggal (dihitung berakhir).</span>
      </label>

      <p v-if="error" role="alert" class="text-sm text-danger-strong">{{ error }}</p>

      <div class="flex justify-end gap-3">
        <AppButton :disabled="submitting" @click="emit('close')">Batalkan</AppButton>
        <AppButton type="submit" variant="primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : 'Simpan' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
