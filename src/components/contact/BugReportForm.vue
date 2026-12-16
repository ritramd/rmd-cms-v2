<script setup lang="ts">
// Report Bug form (v1 components/kontak/report-bug.vue): problem, steps, when it happened, and the device.
import { computed, ref, useId } from 'vue'
import ContactTextarea from '@/components/contact/ContactTextarea.vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { ApiError } from '@/services/api'
import { sendBugReport } from '@/services/contact'
import type { BugReportDevice } from '@/types/contact'

const emit = defineEmits<{
  sent: [message: string]
  failed: [message: string]
}>()

const DEVICES: BugReportDevice[] = ['Komputer/PC', 'Handphone']

const bug = ref('')
const description = ref('')
/** datetime-local value, YYYY-MM-DDTHH:mm. */
const time = ref('')
const device = ref<BugReportDevice | ''>('')
const sending = ref(false)
const timeId = useId()
const deviceId = useId()

const now = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
/** Moves along while the form stays open: the bug may have happened after it was opened. */
const maxTime = ref(now())

const complete = computed(
  () => bug.value.trim() !== '' && description.value.trim() !== '' && time.value !== '' && device.value !== '',
)

async function submit() {
  if (!complete.value || sending.value || !device.value) return
  sending.value = true
  try {
    const message = await sendBugReport({
      bug: bug.value.trim(),
      description: description.value.trim(),
      time: time.value,
      device: device.value,
    })
    bug.value = ''
    description.value = ''
    time.value = ''
    device.value = ''
    emit('sent', message ?? 'Laporan bug kamu sudah terkirim. Kami akan segera meninjaunya.')
  } catch (err) {
    emit('failed', err instanceof ApiError ? err.message : 'Gagal mengirim laporan bug.')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="submit">
    <ContactTextarea
      v-model="bug"
      label="Masalah yang Ditemukan"
      placeholder="Tuliskan masalah yang kamu temui saat menggunakan CMS."
    />
    <ContactTextarea
      v-model="description"
      label="Reka Ulang Masalah"
      placeholder="Ceritakan langkah-langkah yang kamu lakukan sampai masalah tersebut muncul."
    />
    <div class="grid gap-6 sm:grid-cols-2">
      <div class="flex flex-col gap-2">
        <label :for="timeId" :class="fieldLabelClass">Waktu Kejadian <span class="text-critical-text">*</span></label>
        <input
          :id="timeId"
          v-model="time"
          type="datetime-local"
          :max="maxTime"
          @focus="maxTime = now()"
          required
          :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']"
        />
      </div>
      <div class="flex flex-col gap-2">
        <label :for="deviceId" :class="fieldLabelClass">Perangkat yang Digunakan <span class="text-critical-text">*</span></label>
        <AppSelect :id="deviceId" v-model="device" required :class="[fieldClass, fieldStateClass(false), 'h-10 text-sm']">
          <option value="" disabled>Pilih perangkat</option>
          <option v-for="d in DEVICES" :key="d" :value="d">{{ d }}</option>
        </AppSelect>
      </div>
    </div>
    <div class="flex justify-end">
      <AppButton variant="primary" type="submit" :disabled="!complete || sending">
        {{ sending ? 'Mengirim…' : 'Kirim' }}
      </AppButton>
    </div>
  </form>
</template>
