<script setup lang="ts">
// Kritik & Saran form (v1 components/kontak/kritik-saran-form.vue).
import { computed, ref } from 'vue'
import ContactTextarea from '@/components/contact/ContactTextarea.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { ApiError } from '@/services/api'
import { sendFeedback } from '@/services/contact'

const emit = defineEmits<{
  sent: [message: string]
  failed: [message: string]
}>()

const feedback = ref('')
const sending = ref(false)
const canSend = computed(() => feedback.value.trim() !== '' && !sending.value)

async function submit() {
  if (!canSend.value) return
  sending.value = true
  try {
    const message = await sendFeedback({ kritik_saran: feedback.value.trim() })
    feedback.value = ''
    emit('sent', message ?? 'Terima kasih, kritik dan saran kamu sudah terkirim.')
  } catch (err) {
    emit('failed', err instanceof ApiError ? err.message : 'Gagal mengirim kritik dan saran.')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="submit">
    <ContactTextarea
      v-model="feedback"
      label="Kritik & Saran"
      placeholder="Tuliskan kritik dan saran kamu terhadap penggunaan CMS di kolom ini."
      :rows="6"
    />
    <div class="flex justify-end">
      <AppButton variant="primary" type="submit" :disabled="!canSend">
        {{ sending ? 'Mengirim…' : 'Kirim' }}
      </AppButton>
    </div>
  </form>
</template>
