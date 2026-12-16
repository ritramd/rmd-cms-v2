<script setup lang="ts">
// Route orchestrator for /ganti-password (parity with rmd-cms/pages/ganti-password/index.vue)
// Figma: 1097:41893 & 1097:42038
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import ChangePasswordModal from '@/components/profile/ChangePasswordModal.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'

const router = useRouter()
const showModal = ref(true)
const toastMessage = ref<string | null>(null)

// The modal reports success and then closes: stay long enough to read the message before leaving.
let leaving: ReturnType<typeof setTimeout> | undefined
function handleSuccess(message: string) {
  toastMessage.value = message
  leaving = setTimeout(() => void router.push('/'), 2000)
}
onBeforeUnmount(() => clearTimeout(leaving))

function handleClose() {
  showModal.value = false
  if (leaving === undefined) void router.push('/')
}
</script>

<template>
  <DashboardLayout title="Ganti Password" subtitle="Perbarui kata sandi akun Anda secara berkala demi keamanan">
    <div class="flex min-h-[500px] items-center justify-center">
      <div class="flex flex-col items-center gap-4 text-center">
        <p class="text-sm text-ink">Dialog ganti password sedang aktif.</p>
        <AppButton data-tour="page-action" variant="primary" @click="showModal = true">
          Buka Dialog Ganti Password
        </AppButton>
      </div>
    </div>

    <!-- Modal Dialog -->
    <ChangePasswordModal
      data-tour="page-content"
      :open="showModal"
      @close="handleClose"
      @success="handleSuccess"
    />

    <!-- Toast Notification -->
    <AppToast v-model="toastMessage" variant="success" />
  </DashboardLayout>
</template>
