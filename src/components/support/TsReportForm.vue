<script setup lang="ts">
// Technical Support report (v1 pages/technical-support): machine, problem category / sub-category, when,
// what happened, how it was handled and the status. The technician is the logged-in user, as in v1.
import { computed, ref, useId, watch } from 'vue'
import ContactTextarea from '@/components/contact/ContactTextarea.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { ApiError } from '@/services/api'
import { sendTsReport } from '@/services/technicalSupport'
import type { SalesMachine } from '@/types/sales'
import type { TsCategory, TsStatus, TsTimeZone } from '@/types/technicalSupport'

const props = defineProps<{
  machines: SalesMachine[]
  categories: TsCategory[]
  /** Email of the reporting technician. */
  technician: string
}>()

const emit = defineEmits<{
  sent: [message: string]
  failed: [message: string]
}>()

const ZONES: TsTimeZone[] = ['WIB', 'WITA', 'WIT']
const STATUSES: TsStatus[] = ['Selesai', 'Pending']

const machine = ref('')
const category = ref('')
const subCategory = ref('')
/** datetime-local, YYYY-MM-DDTHH:mm */
const time = ref('')
const zone = ref<TsTimeZone>('WIB')
const problem = ref('')
const troubleshoot = ref('')
const status = ref<TsStatus | ''>('')
const sending = ref(false)
const id = useId()

const subCategories = computed(() => props.categories.find((c) => c.name === category.value)?.sub ?? [])
watch(category, () => (subCategory.value = ''))

const complete = computed(
  () =>
    Boolean(machine.value && category.value && subCategory.value && time.value && status.value) &&
    problem.value.trim() !== '' &&
    troubleshoot.value.trim() !== '',
)

function reset() {
  machine.value = ''
  category.value = ''
  time.value = ''
  zone.value = 'WIB'
  problem.value = ''
  troubleshoot.value = ''
  status.value = ''
}

async function submit() {
  if (!complete.value || sending.value || !status.value) return
  sending.value = true
  try {
    const message = await sendTsReport({
      kode_mesin: machine.value,
      category: category.value,
      sub_category: subCategory.value,
      teknisi: props.technician,
      problem: problem.value.trim(),
      troubleshoot: troubleshoot.value.trim(),
      status: status.value,
      time: time.value.replace('T', ' '),
      zona_waktu: zone.value,
    })
    reset()
    emit('sent', message ?? 'Laporan berhasil disimpan.')
  } catch (err) {
    emit('failed', err instanceof ApiError ? err.message : 'Gagal menyimpan laporan.')
  } finally {
    sending.value = false
  }
}

const inputClass = [fieldClass, fieldStateClass(false), 'h-10 text-sm']
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="submit">
    <div class="flex flex-col gap-2">
      <label :for="`${id}-vm`" :class="fieldLabelClass">Mesin <span class="text-danger-strong">*</span></label>
      <AppSelect :id="`${id}-vm`" v-model="machine" required :class="inputClass">
        <option value="" disabled>Pilih mesin</option>
        <option v-for="m in machines" :key="m.id" :value="m.code">{{ m.name ?? m.code }} ({{ m.code }})</option>
      </AppSelect>
    </div>

    <div class="grid gap-5 sm:grid-cols-2">
      <div class="flex flex-col gap-2">
        <label :for="`${id}-cat`" :class="fieldLabelClass">Kategori Masalah <span class="text-danger-strong">*</span></label>
        <AppSelect :id="`${id}-cat`" v-model="category" required :class="inputClass">
          <option value="" disabled>Pilih kategori</option>
          <option v-for="c in categories" :key="c.name" :value="c.name">{{ c.name }}</option>
        </AppSelect>
      </div>
      <div class="flex flex-col gap-2">
        <label :for="`${id}-sub`" :class="fieldLabelClass">Sub-kategori <span class="text-danger-strong">*</span></label>
        <AppSelect :id="`${id}-sub`" v-model="subCategory" required :disabled="!category" :class="inputClass">
          <option value="" disabled>{{ category ? 'Pilih sub-kategori' : 'Pilih kategori dulu' }}</option>
          <option v-for="s in subCategories" :key="s" :value="s">{{ s }}</option>
        </AppSelect>
      </div>
    </div>

    <div class="grid gap-5 sm:grid-cols-[1fr_8rem]">
      <div class="flex flex-col gap-2">
        <label :for="`${id}-time`" :class="fieldLabelClass">Waktu <span class="text-danger-strong">*</span></label>
        <input :id="`${id}-time`" v-model="time" type="datetime-local" required :class="inputClass" />
      </div>
      <div class="flex flex-col gap-2">
        <label :for="`${id}-zone`" :class="fieldLabelClass">Zona Waktu</label>
        <AppSelect :id="`${id}-zone`" v-model="zone" :class="inputClass">
          <option v-for="z in ZONES" :key="z" :value="z">{{ z }}</option>
        </AppSelect>
      </div>
    </div>

    <ContactTextarea v-model="problem" label="Detail Masalah" placeholder="Apa yang terjadi pada mesin?" />
    <ContactTextarea v-model="troubleshoot" label="Penanganan Masalah" placeholder="Apa yang sudah dilakukan?" />

    <fieldset class="flex flex-col gap-2">
      <legend :class="fieldLabelClass">Status <span class="text-danger-strong">*</span></legend>
      <div class="mt-2 flex gap-6">
        <label v-for="s in STATUSES" :key="s" class="flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input v-model="status" type="radio" :value="s" :name="`${id}-status`" required class="size-4 accent-primary" />
          {{ s }}
        </label>
      </div>
    </fieldset>

    <div class="flex justify-end">
      <AppButton variant="primary" type="submit" :disabled="!complete || sending">
        {{ sending ? 'Mengirim…' : 'Kirim' }}
      </AppButton>
    </div>
  </form>
</template>
