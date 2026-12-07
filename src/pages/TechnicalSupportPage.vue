<script setup lang="ts">
// Operasional › Technical Support (v1 pages/technical-support/index.vue): technicians log a machine problem
// and how it was handled. Not in Figma; one card like the Hubungi Kami page.
import { ref } from 'vue'
import TsReportForm from '@/components/support/TsReportForm.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppToast from '@/components/ui/AppToast.vue'
import { useAsyncData } from '@/composables/useAsyncData'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { getSession } from '@/services/auth'
import { fetchTsCategories } from '@/services/technicalSupport'
import { fetchConfigMachines } from '@/services/vmConfig'

const technician = getSession()?.email ?? ''
const options = useAsyncData(
  async () => {
    const [machines, categories] = await Promise.all([fetchConfigMachines(), fetchTsCategories()])
    return { machines, categories }
  },
  'Gagal memuat daftar mesin dan kategori.',
)

const success = ref<string | null>(null)
const failure = ref<string | null>(null)
</script>

<template>
  <DashboardLayout title="Technical Support" subtitle="Catat masalah mesin dan penanganannya.">
    <section data-tour="page-content" class="max-w-2xl rounded-2xl bg-surface p-6 shadow-card">
      <div v-if="options.loading.value" class="flex flex-col gap-4" aria-busy="true">
        <div v-for="n in 4" :key="n" class="h-11 animate-pulse rounded-xl bg-surface-muted" />
        <div class="h-28 animate-pulse rounded-xl bg-surface-muted" />
      </div>
      <div v-else-if="options.error.value" class="flex flex-col items-center gap-3 py-8">
        <p class="text-sm font-medium text-danger-strong">{{ options.error.value }}</p>
        <AppButton variant="primary" @click="options.reload">Coba Lagi</AppButton>
      </div>
      <TsReportForm
        v-else
        :machines="options.data.value?.machines ?? []"
        :categories="options.data.value?.categories ?? []"
        :technician="technician"
        @sent="success = $event"
        @failed="failure = $event"
      />
    </section>

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
